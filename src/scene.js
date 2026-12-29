/**
 * Bolt N Nut - Professional 3D Engineering Scene (Head-at-Top, Downward Shaft, Empty Void Below)
 *
 * Production-grade Three.js r128 rendering pipeline:
 * - Procedural Studio HDR-style Environment & IBL Specular Reflections (PMREMGenerator)
 * - Precision DIN 933 / ISO 4017 M16 Vertical Bolt with Chamfered Hex Head, Washer Face & Continuous Helical Thread
 * - 3-Point Studio Lighting with Soft Contact Shadows & Warm Metallic Rim Accent
 * - Authentic Drop-Forged 17mm Chrome-Vanadium Spanner with I-Beam Web & Correctly Scaled Markings
 * - Vintage Industrial Thumb-Pump Oil Can with Matched Ribs & Bolt-Aimed Curved Spout
 * - ACES Filmic Tone Mapping with sRGB Color Encoding
 * - Exact Preservation of All Physics Coordinates, Velocities, Boundaries & Callbacks
 */

import { createNutMesh, createBrushedMetalTexture } from './nutModels.js';

export class WorkshopScene {
    constructor(canvasContainer) {
        this.container = canvasContainer;
        this.width = canvasContainer.clientWidth || window.innerWidth;
        this.height = canvasContainer.clientHeight || window.innerHeight;

        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this._tempTargetPos = new THREE.Vector3();

        // 3D Objects
        this.boltRoot = null;
        this.boltShaft = null;
        this.boltThreads = [];
        this.boltHead = null;
        this.nutRoot = null;
        this.oilBottle = null;
        this.spannerMesh = null;
        this.dropTargetHighlight = null;
        this.dropTargetRingMat = null;
        this.dropTargetInnerMat = null;
        this.studioBackdrop = null;
        this.oilDroplets = [];

        // Shared Procedural Textures & Materials
        this.brushedTex = null;
        this.boltMat = null;
        this.threadMat = null;
        this.envMap = null;

        // Vertical Physical Limits (strictly preserved gameplay dimensions)
        this.shaftRadius = 0.22;
        this.shaftTopY = 1.12;     // Near the top bolt head
        this.shaftBottomY = -1.03; // Lower tip / disengagement point
        this.nutStartY = -0.88;    // Starts near bottom, slightly above falling point
        this.nutY = -0.88;
        this.nutVelocityY = 0;
        this.nutRotationY = 0;
        this.isNutFalling = false;
        this.isFallPaused = false;
        this.fallTime = 0;
        this.postFallTimer = 0;

        // Friction & Lubrication State
        this.isOiled = false;
        this.dryFriction = 0.38;   // Natural friction: resistant climb, gradual unwind
        this.oiledFriction = 0.04; // Extremely slippery when oiled

        // Drag-and-Drop Oil Bottle
        this.oilBottleRestPos = new THREE.Vector3(1.42, 0.1, 0);
        this.isDraggingOil = false;
        this.oilDragStartPos = new THREE.Vector3();
        this.oilDragDistance = 0;
        this.oilReturnAnimId = null;
        this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
        this.planeIntersect = new THREE.Vector3();

        // Callbacks
        this.onOilAppliedCallback = null;
        this.onSpannerClickedCallback = null;
        this.onNutFallCallback = null;
        this.onNutResetCallback = null;

        // Bound listeners (for clean disposal)
        this._boundOnResize = () => this.onResize();
        this._boundPointerDown = (e) => this.handlePointerDown(e);
        this._boundPointerMove = (e) => this.handlePointerMove(e);
        this._boundPointerUp = () => this.handlePointerUp();

        // Camera (framed with generous margins above bolt head and visible empty void below tip)
        this.cameraDefaultPos = new THREE.Vector3(0, -0.10, 5.75);
        this.cameraTarget = new THREE.Vector3(0, -0.14, 0);

        this.init();
    }

    init() {
        // 1. Scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xedf2f7);

        // 2. Camera
        this.camera = new THREE.PerspectiveCamera(40, this.width / this.height, 0.1, 50);
        this.camera.position.copy(this.cameraDefaultPos);
        this.camera.lookAt(this.cameraTarget);

        // 3. Renderer with ACES Filmic Tone Mapping & sRGB Encoding
        this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.06;
        if (THREE.sRGBEncoding) {
            this.renderer.outputEncoding = THREE.sRGBEncoding;
        }
        this.container.appendChild(this.renderer.domElement);

        // 4. Shared Brushed Metal Texture
        this.brushedTex = createBrushedMetalTexture();

        // 5. Procedural Studio Environment Map (PMREM IBL with bright softboxes + dark negative-fill bands)
        this.setupStudioEnvironment();

        // 6. 3-Point Studio Lighting
        this.setupLighting();

        // 7. Subtle Industrial Blueprint Studio Backdrop
        this.buildStudioBackdrop();

        // 8. Precision DIN 933 M16 Vertical Bolt Assembly
        this.buildVerticalBolt();

        // 9. Default Nut (Steel)
        this.setNut('steel');

        // 10. Vintage Industrial Oil Can (spout aimed toward bolt)
        this.buildOilBottle();

        // 11. Drop-Forged 17mm Combination Spanner
        this.buildSpanner();

        // 12. Drop Target Reticle
        this.buildDropTargetIndicator();

        // 13. Event Listeners
        window.addEventListener('resize', this._boundOnResize);
        this.setupInteractiveHandlers();

        // Initial resize sync with flexbox container
        requestAnimationFrame(() => this.onResize());
    }

    /**
     * Generates a high-contrast procedural studio softbox environment map via PMREMGenerator.
     * Deliberate darker studio bands (negative fill) give brushed steel, brass, copper,
     * and mirror chrome rich realistic reflections instead of flat washed-out silver.
     */
    setupStudioEnvironment() {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 1024;
            canvas.height = 512;
            const ctx = canvas.getContext('2d');

            // Studio gradient with crisp dark horizon reflection band for metallic depth
            const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
            bgGrad.addColorStop(0.0, '#ffffff');
            bgGrad.addColorStop(0.22, '#dbe4f0');
            bgGrad.addColorStop(0.46, '#334155');
            bgGrad.addColorStop(0.54, '#1e293b');
            bgGrad.addColorStop(0.68, '#64748b');
            bgGrad.addColorStop(0.88, '#cbd5e1');
            bgGrad.addColorStop(1.0, '#94a3b8');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, 1024, 512);

            // Overhead softbox strip
            const topBox = ctx.createLinearGradient(160, 0, 860, 0);
            topBox.addColorStop(0.0, 'rgba(255,255,255,0)');
            topBox.addColorStop(0.2, 'rgba(255,255,255,0.95)');
            topBox.addColorStop(0.8, 'rgba(255,255,255,0.95)');
            topBox.addColorStop(1.0, 'rgba(255,255,255,0)');
            ctx.fillStyle = topBox;
            ctx.fillRect(160, 26, 700, 92);

            // Key vertical studio softbox (right-front reflection)
            ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
            ctx.fillRect(210, 130, 110, 230);

            // Cool secondary strip light (left reflection)
            ctx.fillStyle = 'rgba(205, 224, 255, 0.85)';
            ctx.fillRect(720, 150, 90, 210);

            // Warm subtle rim kicker strip
            const rimGrad = ctx.createLinearGradient(460, 0, 520, 0);
            rimGrad.addColorStop(0, 'rgba(254, 240, 138, 0)');
            rimGrad.addColorStop(0.5, 'rgba(254, 235, 160, 0.85)');
            rimGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = rimGrad;
            ctx.fillRect(460, 110, 60, 290);

            // Small specular pin highlight
            const pin = ctx.createRadialGradient(340, 190, 4, 340, 190, 75);
            pin.addColorStop(0, 'rgba(255,255,255,1)');
            pin.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = pin;
            ctx.fillRect(265, 115, 150, 150);

            const envTexture = new THREE.CanvasTexture(canvas);
            envTexture.mapping = THREE.EquirectangularReflectionMapping;
            if (THREE.sRGBEncoding) {
                envTexture.encoding = THREE.sRGBEncoding;
            }

            const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
            pmremGenerator.compileEquirectangularShader();
            const envRT = pmremGenerator.fromEquirectangular(envTexture);
            this.envMap = envRT.texture;
            this.scene.environment = this.envMap;

            envTexture.dispose();
            pmremGenerator.dispose();
        } catch (e) {
            console.warn('Procedural PMREM environment fallback:', e);
        }
    }

    /**
     * 3-Point Studio Lighting + Overhead Accent
     */
    setupLighting() {
        // Balanced studio ambient bounce
        const ambient = new THREE.AmbientLight(0xe8eef6, 0.65);
        this.scene.add(ambient);

        const hemi = new THREE.HemisphereLight(0xf8fafc, 0x94a3b8, 0.45);
        this.scene.add(hemi);

        // 1. Key Light (crisp directional with tight soft PCF shadows)
        const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
        keyLight.position.set(2.5, 5.2, 4.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.width = 2048;
        keyLight.shadow.mapSize.height = 2048;
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 14;
        keyLight.shadow.camera.left = -2.6;
        keyLight.shadow.camera.right = 2.6;
        keyLight.shadow.camera.top = 2.6;
        keyLight.shadow.camera.bottom = -2.6;
        keyLight.shadow.bias = -0.0002;
        keyLight.shadow.radius = 2.5;
        this.scene.add(keyLight);

        // 2. Cool Studio Fill Light (balances dark hex facets)
        const fillLight = new THREE.DirectionalLight(0xbfdbfe, 0.72);
        fillLight.position.set(-3.4, 1.6, 1.5);
        this.scene.add(fillLight);

        // 3. Warm Rim / Kick Light (separates mechanical edges from backdrop)
        const rimLight = new THREE.DirectionalLight(0xfde68a, 1.05);
        rimLight.position.set(-1.9, 2.8, -3.5);
        this.scene.add(rimLight);

        // 4. Overhead Downlight (highlights chamfered bolt head crown & nut shoulder)
        const topLight = new THREE.DirectionalLight(0xffffff, 0.55);
        topLight.position.set(0, 4.5, 0.8);
        this.scene.add(topLight);
    }

    /**
     * Soft studio vignette backdrop with subtle precision engineering blueprint grid
     */
    buildStudioBackdrop() {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');

        // Clean radial studio cyclorama gradient
        const grad = ctx.createRadialGradient(512, 440, 60, 512, 480, 680);
        grad.addColorStop(0.0, '#f8fafc');
        grad.addColorStop(0.55, '#ecf1f7');
        grad.addColorStop(1.0, '#d3dde9');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 1024);

        // Minor technical grid
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.06)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 1024; i += 32) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, 1024);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(1024, i);
            ctx.stroke();
        }

        // Major technical grid
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.10)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i <= 1024; i += 128) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, 1024);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(1024, i);
            ctx.stroke();
        }

        // Subtle vertical center axis line indicating shaft alignment
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.13)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(512, 100);
        ctx.lineTo(512, 924);
        ctx.stroke();
        ctx.setLineDash([]);

        const bgTexture = new THREE.CanvasTexture(canvas);
        if (THREE.sRGBEncoding) {
            bgTexture.encoding = THREE.sRGBEncoding;
        }
        const bgGeom = new THREE.PlaneGeometry(14, 14);
        const bgMat = new THREE.MeshBasicMaterial({ map: bgTexture, depthWrite: false });
        this.studioBackdrop = new THREE.Mesh(bgGeom, bgMat);
        this.studioBackdrop.position.set(0, 0.05, -3.8);
        this.scene.add(this.studioBackdrop);
    }

    /**
     * Generates embossed crown badge texture for bolt head top face
     */
    createBoltHeadCrownTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#9aa8ba';
        ctx.fillRect(0, 0, 512, 512);

        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(256, 256, 224, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#dbe4f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(256, 256, 208, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = 'bold 42px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('M16 • 8.8', 256, 208);

        ctx.font = 'bold 28px monospace';
        ctx.fillText('BOLT N NUT', 256, 260);

        ctx.font = '600 20px monospace';
        ctx.fillStyle = '#475569';
        ctx.fillText('ISO 4017', 256, 306);

        const tex = new THREE.CanvasTexture(canvas);
        if (THREE.sRGBEncoding) {
            tex.encoding = THREE.sRGBEncoding;
        }
        return tex;
    }

    /**
     * Builds the precision DIN 933 / ISO 4017 M16 vertical bolt assembly:
     * - Chamfered hex head at TOP (y ≈ +1.30, radius 0.50, height 0.30)
     * - Underhead washer face bearing flange (y ≈ +1.14)
     * - Continuous helical metric thread around downward shaft (1 single draw call!)
     * - Downward chamfered lead-in tip (y ≈ -1.14) pointing into empty void
     */
    buildVerticalBolt() {
        this.boltRoot = new THREE.Group();
        this.boltRoot.name = 'VerticalBoltRoot';

        this.boltMat = new THREE.MeshStandardMaterial({
            color: 0x9aa8ba, // High-grade machined carbon steel
            metalness: 0.94,
            roughness: 0.25,
            roughnessMap: this.brushedTex,
            bumpMap: this.brushedTex,
            bumpScale: 0.003
        });

        // 1. Bolt Hexagonal Head with Top & Bottom 30° Chamfers (total height = 0.30 centered at y = 1.30)
        const headRadius = 0.50;
        const headFlatRadius = headRadius * Math.cos(Math.PI / 6);
        const headHeight = 0.30;
        const bodyHeight = headHeight * 0.72;
        const chamferHeight = (headHeight - bodyHeight) / 2;

        this.boltHead = new THREE.Group();
        this.boltHead.position.set(0, 1.30, 0);

        const headBody = new THREE.Mesh(
            new THREE.CylinderGeometry(headRadius, headRadius, bodyHeight, 6),
            this.boltMat
        );
        headBody.castShadow = true;
        headBody.receiveShadow = true;
        this.boltHead.add(headBody);

        const topChamfer = new THREE.Mesh(
            new THREE.CylinderGeometry(headFlatRadius + 0.012, headRadius, chamferHeight, 6),
            this.boltMat
        );
        topChamfer.position.y = bodyHeight / 2 + chamferHeight / 2;
        topChamfer.castShadow = true;
        topChamfer.receiveShadow = true;
        this.boltHead.add(topChamfer);

        const bottomChamfer = new THREE.Mesh(
            new THREE.CylinderGeometry(headRadius, headFlatRadius + 0.012, chamferHeight, 6),
            this.boltMat
        );
        bottomChamfer.position.y = -(bodyHeight / 2 + chamferHeight / 2);
        bottomChamfer.castShadow = true;
        bottomChamfer.receiveShadow = true;
        this.boltHead.add(bottomChamfer);

        // Top crown bevel rim
        const headRim = new THREE.Mesh(
            new THREE.TorusGeometry(headFlatRadius - 0.02, 0.018, 12, 36),
            new THREE.MeshStandardMaterial({
                color: 0xd4dde8,
                metalness: 0.96,
                roughness: 0.16
            })
        );
        headRim.rotation.x = Math.PI / 2;
        headRim.position.y = headHeight / 2;
        this.boltHead.add(headRim);

        // Crown face disk with color + embossed bump markings
        const crownTex = this.createBoltHeadCrownTexture();
        const crownDisk = new THREE.Mesh(
            new THREE.CircleGeometry(headFlatRadius - 0.015, 36),
            new THREE.MeshStandardMaterial({
                map: crownTex,
                bumpMap: crownTex,
                bumpScale: 0.016,
                metalness: 0.88,
                roughness: 0.30
            })
        );
        crownDisk.rotation.x = -Math.PI / 2;
        crownDisk.position.y = headHeight / 2 + 0.002;
        this.boltHead.add(crownDisk);

        this.boltRoot.add(this.boltHead);

        // 1b. Circular Washer Face under the hex head
        const washerFace = new THREE.Mesh(
            new THREE.CylinderGeometry(headRadius * 0.86, headRadius * 0.86, 0.032, 36),
            this.boltMat
        );
        washerFace.position.set(0, 1.135, 0);
        washerFace.castShadow = true;
        washerFace.receiveShadow = true;
        this.boltRoot.add(washerFace);

        // Subtle underhead fillet collar transitioning into shaft
        const filletCollar = new THREE.Mesh(
            new THREE.CylinderGeometry(this.shaftRadius + 0.055, this.shaftRadius + 0.012, 0.04, 32),
            this.boltMat
        );
        filletCollar.position.set(0, 1.105, 0);
        this.boltRoot.add(filletCollar);

        // 2. Threaded Shaft extending DOWNWARD from head (y from +1.12 down to -1.03)
        const shaftLength = 2.28;
        this.boltShaft = new THREE.Mesh(
            new THREE.CylinderGeometry(this.shaftRadius - 0.008, this.shaftRadius - 0.008, shaftLength, 36),
            this.boltMat
        );
        this.boltShaft.position.set(0, 0.05, 0);
        this.boltShaft.castShadow = true;
        this.boltShaft.receiveShadow = true;
        this.boltRoot.add(this.boltShaft);

        // 3. Continuous Helical Metric Thread (1 draw call instead of 24 discrete rings!)
        this.boltThreads = [];
        const startY = 1.07;
        const endY = -0.97;
        const turns = 21;
        const pointsPerTurn = 14;
        const totalPoints = turns * pointsPerTurn;
        const helixRadius = this.shaftRadius + 0.008;
        const helixPoints = [];

        for (let i = 0; i <= totalPoints; i++) {
            const t = i / totalPoints;
            const angle = t * turns * Math.PI * 2;
            const y = startY + t * (endY - startY);
            helixPoints.push(new THREE.Vector3(Math.cos(angle) * helixRadius, y, Math.sin(angle) * helixRadius));
        }

        const helixCurve = new THREE.CatmullRomCurve3(helixPoints);
        const helixGeom = new THREE.TubeGeometry(helixCurve, turns * 12, 0.024, 6, false);

        this.threadMat = new THREE.MeshStandardMaterial({
            color: 0x6b7c93,
            metalness: 0.92,
            roughness: 0.28,
            roughnessMap: this.brushedTex
        });

        const helixMesh = new THREE.Mesh(helixGeom, this.threadMat);
        helixMesh.castShadow = true;
        helixMesh.receiveShadow = true;
        this.boltRoot.add(helixMesh);
        this.boltThreads.push(helixMesh);

        // 4. Downward Chamfered Lead-in Tip at bottom of shaft (y = -1.14)
        const tip = new THREE.Mesh(
            new THREE.ConeGeometry(this.shaftRadius - 0.006, 0.16, 36),
            this.boltMat
        );
        tip.position.set(0, -1.14, 0);
        tip.rotation.x = Math.PI; // Pointing downward into empty void
        tip.castShadow = true;
        this.boltRoot.add(tip);

        // Bottom chamfer ring collar marking disengagement threshold
        const tipRing = new THREE.Mesh(
            new THREE.TorusGeometry(this.shaftRadius - 0.004, 0.012, 8, 32),
            this.threadMat
        );
        tipRing.rotation.x = Math.PI / 2;
        tipRing.position.set(0, -1.055, 0);
        this.boltRoot.add(tipRing);

        this.scene.add(this.boltRoot);
    }

    setNut(type) {
        if (this.nutRoot) {
            this.scene.remove(this.nutRoot);
            const disposedGeoms = new Set();
            const disposedMats = new Set();
            this.nutRoot.traverse((c) => {
                if (c.geometry && !disposedGeoms.has(c.geometry)) {
                    c.geometry.dispose();
                    disposedGeoms.add(c.geometry);
                }
                if (c.material) {
                    const mats = Array.isArray(c.material) ? c.material : [c.material];
                    mats.forEach((m) => {
                        if (!disposedMats.has(m)) {
                            m.dispose();
                            disposedMats.add(m);
                        }
                    });
                }
            });
        }

        this.nutRoot = createNutMesh(type);
        // Save base material roughness so resetOilEffects() restores exact dry finish
        this.nutRoot.traverse((child) => {
            if (child.isMesh && child.material && child.userData.baseRoughness === undefined) {
                child.userData.baseRoughness = child.material.roughness;
            }
        });

        this.resetNutPosition();
        this.scene.add(this.nutRoot);

        if (this.isOiled) {
            this.applyOilShader();
        }
    }

    /**
     * Builds an authentic vintage industrial thumb-pump oil can:
     * - Tapered amber enamel reservoir with accurately fitted horizontal ribs
     * - Rolled brass bottom seam collar & knurled filler cap
     * - Curved spout AIMED TOWARD THE BOLT (-x) with tangent-aligned nozzle tip
     * - Thumb-pump lever on the outer right flank (+x)
     */
    buildOilBottle() {
        this.oilBottle = new THREE.Group();
        this.oilBottle.name = 'InteractiveOilBottle';

        const amberEnamelMat = new THREE.MeshStandardMaterial({
            color: 0xc2410c, // Rich warm industrial copper-amber enamel (holds depth under ACES Filmic)
            roughness: 0.30,
            metalness: 0.42
        });

        const polishedBrassMat = new THREE.MeshStandardMaterial({
            color: 0xd9a62e,
            roughness: 0.22,
            metalness: 0.90
        });

        const steelSpoutMat = new THREE.MeshStandardMaterial({
            color: 0xa1b0c2,
            roughness: 0.18,
            metalness: 0.95
        });

        // 1. Reservoir tapered cylinder body (top r=0.20, bottom r=0.23, height=0.50)
        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.20, 0.23, 0.50, 36),
            amberEnamelMat
        );
        body.castShadow = true;
        body.receiveShadow = true;
        this.oilBottle.add(body);

        // Rolled brass bottom rim seam
        const baseRim = new THREE.Mesh(
            new THREE.TorusGeometry(0.228, 0.015, 10, 36),
            polishedBrassMat
        );
        baseRim.rotation.x = Math.PI / 2;
        baseRim.position.y = -0.245;
        this.oilBottle.add(baseRim);

        // Framing strengthening ribs above & below the label band (exact interpolated radius)
        [-0.145, 0.115].forEach((yPos) => {
            const rAtY = 0.215 - (yPos / 0.50) * 0.03;
            const rib = new THREE.Mesh(
                new THREE.TorusGeometry(rAtY + 0.004, 0.010, 10, 36),
                polishedBrassMat
            );
            rib.rotation.x = Math.PI / 2;
            rib.position.y = yPos;
            this.oilBottle.add(rib);
        });

        // 2. Conical shoulder dome
        const dome = new THREE.Mesh(
            new THREE.ConeGeometry(0.20, 0.18, 32),
            amberEnamelMat
        );
        dome.position.set(0, 0.34, 0);
        dome.castShadow = true;
        this.oilBottle.add(dome);

        // 3. Brass knurled filler cap collar
        const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.088, 0.095, 0.075, 24),
            polishedBrassMat
        );
        cap.position.set(0, 0.44, 0);
        cap.castShadow = true;
        this.oilBottle.add(cap);

        // 4. Curved tapered spout aimed TOWARD the central bolt (-X)
        const spoutCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0.47, 0),
            new THREE.Vector3(-0.04, 0.62, 0),
            new THREE.Vector3(-0.16, 0.77, 0),
            new THREE.Vector3(-0.30, 0.86, 0)
        ]);
        const spout = new THREE.Mesh(
            new THREE.TubeGeometry(spoutCurve, 24, 0.022, 12, false),
            steelSpoutMat
        );
        spout.castShadow = true;
        this.oilBottle.add(spout);

        // Brass nozzle tip aligned strictly to the end tangent of the spout curve
        const endPoint = spoutCurve.getPoint(1);
        const endTangent = spoutCurve.getTangent(1).normalize();
        const nozzle = new THREE.Mesh(
            new THREE.CylinderGeometry(0.013, 0.021, 0.065, 16),
            polishedBrassMat
        );
        nozzle.position.copy(endPoint).addScaledVector(endTangent, 0.022);
        nozzle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTangent);
        this.oilBottle.add(nozzle);

        // 5. Ergonomic curved thumb-pump lever anchored neatly into dome shoulder
        const leverPivot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.026, 0.026, 0.044, 14),
            polishedBrassMat
        );
        leverPivot.rotation.x = Math.PI / 2;
        leverPivot.position.set(0.085, 0.405, 0);
        this.oilBottle.add(leverPivot);

        const leverCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0.085, 0.405, 0),
            new THREE.Vector3(0.18, 0.36, 0),
            new THREE.Vector3(0.27, 0.26, 0),
            new THREE.Vector3(0.28, 0.14, 0)
        ]);
        const lever = new THREE.Mesh(
            new THREE.TubeGeometry(leverCurve, 16, 0.016, 8, false),
            polishedBrassMat
        );
        lever.castShadow = true;
        this.oilBottle.add(lever);

        // Crisp front-facing industrial oil label band
        const labelCanvas = document.createElement('canvas');
        labelCanvas.width = 512;
        labelCanvas.height = 160;
        const lctx = labelCanvas.getContext('2d');
        lctx.fillStyle = '#fffbeb';
        lctx.fillRect(0, 0, 512, 160);
        lctx.fillStyle = '#92400e';
        lctx.fillRect(0, 0, 512, 14);
        lctx.fillRect(0, 146, 512, 14);
        lctx.fillStyle = '#78350f';
        lctx.font = 'bold 48px monospace';
        lctx.textAlign = 'center';
        lctx.textBaseline = 'middle';
        lctx.fillText('SLIP OIL', 256, 60);
        lctx.fillStyle = '#b45309';
        lctx.font = 'bold 30px monospace';
        lctx.fillText('10W-40 • EXTRA SLIP', 256, 110);

        const labelTex = new THREE.CanvasTexture(labelCanvas);
        if (THREE.sRGBEncoding) labelTex.encoding = THREE.sRGBEncoding;
        const labelBand = new THREE.Mesh(
            new THREE.CylinderGeometry(0.213, 0.223, 0.19, 36, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
            new THREE.MeshStandardMaterial({
                map: labelTex,
                roughness: 0.45,
                metalness: 0.10
            })
        );
        labelBand.position.y = -0.015;
        this.oilBottle.add(labelBand);

        this.oilBottle.position.copy(this.oilBottleRestPos);
        this.scene.add(this.oilBottle);
    }

    /**
     * Builds an authentic drop-forged 17mm Chrome-Vanadium combination spanner:
     * - Recessed I-beam handle profile with raised polished borders
     * - 15° offset open-ended jaw
     * - 12-point bi-hex box end ring
     * - Crisp, properly proportioned "17mm CR-V" stamped lettering
     */
    buildSpanner() {
        this.spannerMesh = new THREE.Group();
        this.spannerMesh.name = 'WorkshopSpanner';

        const forgedSteelMat = new THREE.MeshStandardMaterial({
            color: 0x9aa8ba,
            metalness: 0.92,
            roughness: 0.26,
            roughnessMap: this.brushedTex
        });

        const polishedFaceMat = new THREE.MeshStandardMaterial({
            color: 0xd8e0eb,
            metalness: 0.96,
            roughness: 0.12
        });

        // 1. Central I-Beam handle (sized so both ends join cleanly into the outer rims of the heads)
        const handleLength = 1.18;
        const handleWidth = 0.19;
        const handleThickness = 0.052;

        const handleBase = new THREE.Mesh(
            new THREE.BoxGeometry(handleWidth, handleLength, handleThickness),
            forgedSteelMat
        );
        handleBase.castShadow = true;
        handleBase.receiveShadow = true;
        this.spannerMesh.add(handleBase);

        // Raised outer beam flanges
        const flangeGeom = new THREE.BoxGeometry(0.026, handleLength * 0.96, handleThickness + 0.014);
        [-handleWidth / 2 + 0.013, handleWidth / 2 - 0.013].forEach((xPos) => {
            const rib = new THREE.Mesh(flangeGeom, polishedFaceMat);
            rib.position.set(xPos, 0, 0);
            rib.castShadow = true;
            this.spannerMesh.add(rib);
        });

        // 2. Authentic extruded C-shaped Open-Ended Jaw Head at Top (15° offset)
        const openJawGroup = new THREE.Group();
        openJawGroup.position.set(0, handleLength / 2 + 0.20, 0);
        openJawGroup.rotation.z = 0.26;

        const jawShape = new THREE.Shape();
        const outerR = 0.285;
        const throatHalf = 0.115;
        const jawAngle = Math.asin(throatHalf / outerR);
        // Outer rounded back curving around the bottom (-PI/2) up to both jaw tips
        jawShape.absarc(0, 0, outerR, Math.PI / 2 + jawAngle, Math.PI * 2.5 - jawAngle, false);
        // Inner right jaw flat down into rounded throat
        jawShape.lineTo(throatHalf, 0.04);
        jawShape.absarc(0, 0.04, throatHalf, 0, Math.PI, true);
        jawShape.lineTo(-throatHalf, outerR * Math.cos(jawAngle));

        const jawGeom = new THREE.ExtrudeGeometry(jawShape, {
            depth: 0.068,
            bevelEnabled: true,
            bevelThickness: 0.014,
            bevelSize: 0.012,
            bevelSegments: 3,
            curveSegments: 24
        });
        jawGeom.center();
        const jawMesh = new THREE.Mesh(jawGeom, polishedFaceMat);
        jawMesh.castShadow = true;
        jawMesh.receiveShadow = true;
        openJawGroup.add(jawMesh);

        // Smooth neck collar joining handle seamlessly to open jaw
        const topNeck = new THREE.Mesh(
            new THREE.CylinderGeometry(0.085, 0.092, 0.14, 16),
            forgedSteelMat
        );
        topNeck.scale.set(1.0, 1.0, 0.45);
        topNeck.position.set(0, -0.23, 0);
        topNeck.castShadow = true;
        openJawGroup.add(topNeck);

        this.spannerMesh.add(openJawGroup);

        // 3. 12-Point Bi-Hex Box End Ring at Bottom (flush outside handle bottom!)
        const ringHeadGroup = new THREE.Group();
        ringHeadGroup.position.set(0, -handleLength / 2 - 0.23, 0);

        const ringBody = new THREE.Mesh(
            new THREE.TorusGeometry(0.21, 0.068, 16, 32),
            polishedFaceMat
        );
        ringBody.castShadow = true;
        ringBody.receiveShadow = true;
        ringHeadGroup.add(ringBody);

        const toothGeom = new THREE.BoxGeometry(0.018, 0.028, handleThickness + 0.008);
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2;
            const tooth = new THREE.Mesh(toothGeom, forgedSteelMat);
            tooth.position.set(Math.cos(angle) * 0.182, Math.sin(angle) * 0.182, 0);
            tooth.rotation.z = angle;
            ringHeadGroup.add(tooth);
        }

        // Short neck bridging handle flush into ring outer rim
        const botNeck = new THREE.Mesh(
            new THREE.BoxGeometry(0.17, 0.10, handleThickness + 0.006),
            forgedSteelMat
        );
        botNeck.position.set(0, 0.24, 0);
        botNeck.castShadow = true;
        ringHeadGroup.add(botNeck);

        this.spannerMesh.add(ringHeadGroup);

        // 4. Correctly proportioned stamped "17mm CR-V" label (4:1 canvas on 4:1 plane!)
        const labelCanvas = document.createElement('canvas');
        labelCanvas.width = 512;
        labelCanvas.height = 128;
        const lctx = labelCanvas.getContext('2d');
        lctx.fillStyle = '#9aa8ba';
        lctx.fillRect(0, 0, 512, 128);
        lctx.strokeStyle = '#64748b';
        lctx.lineWidth = 4;
        lctx.strokeRect(8, 10, 496, 108);
        lctx.fillStyle = '#1e293b';
        lctx.font = 'bold 58px monospace';
        lctx.textAlign = 'center';
        lctx.textBaseline = 'middle';
        lctx.fillText('17mm CR-V', 256, 66);

        const labelTex = new THREE.CanvasTexture(labelCanvas);
        if (THREE.sRGBEncoding) labelTex.encoding = THREE.sRGBEncoding;
        const labelMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(0.56, 0.14), // Matches 512x128 (4:1) exactly!
            new THREE.MeshStandardMaterial({
                map: labelTex,
                roughness: 0.32,
                metalness: 0.78
            })
        );
        labelMesh.position.set(0, 0, handleThickness / 2 + 0.002);
        labelMesh.rotation.z = Math.PI / 2; // Reads cleanly bottom-to-top along handle
        this.spannerMesh.add(labelMesh);

        this.spannerMesh.position.set(-1.65, 0.2, 0);
        this.scene.add(this.spannerMesh);
    }

    /**
     * Precision glowing reticle for oil drop zone
     */
    buildDropTargetIndicator() {
        const group = new THREE.Group();
        group.name = 'DropTargetIndicator';

        const ringGeom = new THREE.RingGeometry(0.70, 0.77, 40);
        const ringMat = new THREE.MeshBasicMaterial({
            color: 0xd97706,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0
        });
        const mainRing = new THREE.Mesh(ringGeom, ringMat);
        mainRing.rotation.x = Math.PI / 2;
        group.add(mainRing);

        const innerGeom = new THREE.RingGeometry(0.48, 0.52, 40);
        const innerMat = new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0
        });
        const innerRing = new THREE.Mesh(innerGeom, innerMat);
        innerRing.rotation.x = Math.PI / 2;
        group.add(innerRing);

        this.dropTargetHighlight = group;
        this.dropTargetRingMat = ringMat;
        this.dropTargetInnerMat = innerMat;
        this.scene.add(this.dropTargetHighlight);
    }

    /**
     * Spawns a subtle burst of glossy amber oil droplets when lubricating the bolt
     */
    spawnOilDroplets() {
        const dropGeom = new THREE.SphereGeometry(0.026, 8, 8);
        const dropMat = new THREE.MeshStandardMaterial({
            color: 0xd97706,
            roughness: 0.08,
            metalness: 0.25,
            transparent: true,
            opacity: 0.92
        });

        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
            const radius = 0.24 + Math.random() * 0.14;
            const mesh = new THREE.Mesh(dropGeom, dropMat.clone());
            mesh.position.set(
                Math.cos(angle) * radius,
                this.nutY + 0.22 + Math.random() * 0.12,
                Math.sin(angle) * radius
            );
            this.scene.add(mesh);
            this.oilDroplets.push({
                mesh,
                vy: -0.25 - Math.random() * 0.35,
                vx: Math.cos(angle) * 0.12,
                vz: Math.sin(angle) * 0.12,
                life: 1.0
            });
        }
    }

    getRayIntersects(clientX, clientY, targets) {
        const dom = this.renderer.domElement;
        const rect = dom.getBoundingClientRect();
        this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.mouse, this.camera);
        return this.raycaster.intersectObjects(targets, true);
    }

    handlePointerDown(e) {
        const dom = this.renderer.domElement;

        // Check spanner click
        if (this.spannerMesh) {
            const hits = this.getRayIntersects(e.clientX, e.clientY, [this.spannerMesh]);
            if (hits.length > 0) {
                e.stopPropagation(); // Don't spin nut when clicking spanner
                if (this.onSpannerClickedCallback) {
                    this.onSpannerClickedCallback();
                }
                return;
            }
        }

        // Check oil bottle drag initiation
        if (this.oilBottle) {
            const hits = this.getRayIntersects(e.clientX, e.clientY, [this.oilBottle]);
            if (hits.length > 0) {
                e.stopPropagation(); // Don't spin nut while dragging oil bottle
                if (this.oilReturnAnimId !== null) {
                    cancelAnimationFrame(this.oilReturnAnimId);
                    this.oilReturnAnimId = null;
                }
                this.isDraggingOil = true;
                this.oilDragDistance = 0;
                this.oilDragStartPos.copy(this.oilBottle.position);
                dom.style.cursor = 'grabbing';
            }
        }
    }

    handlePointerMove(e) {
        const dom = this.renderer.domElement;

        if (this.isDraggingOil && this.oilBottle) {
            const rect = dom.getBoundingClientRect();
            this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
            this.raycaster.setFromCamera(this.mouse, this.camera);

            if (this.raycaster.ray.intersectPlane(this.dragPlane, this.planeIntersect)) {
                this.oilBottle.position.copy(this.planeIntersect);
                this.oilBottle.rotation.z = 0.36; // Tilts spout (-X) down toward the nut!
                this.oilDragDistance = Math.max(
                    this.oilDragDistance,
                    this.oilBottle.position.distanceTo(this.oilDragStartPos)
                );

                this._tempTargetPos.set(0, this.nutY, 0);
                const distToNut = this.oilBottle.position.distanceTo(this._tempTargetPos);
                const distToShaft = Math.abs(this.oilBottle.position.x);

                if ((distToNut < 1.2 || (distToShaft < 0.8 && this.oilBottle.position.y > -1.5 && this.oilBottle.position.y < 1.8)) && this.dropTargetHighlight) {
                    this.dropTargetHighlight.position.set(0, this.nutY, 0);
                    if (this.dropTargetRingMat) this.dropTargetRingMat.opacity = 0.88;
                    if (this.dropTargetInnerMat) this.dropTargetInnerMat.opacity = 0.65;
                } else if (this.dropTargetHighlight) {
                    if (this.dropTargetRingMat) this.dropTargetRingMat.opacity = 0;
                    if (this.dropTargetInnerMat) this.dropTargetInnerMat.opacity = 0;
                }
            }
        } else if (this.oilBottle && this.spannerMesh) {
            const hits = this.getRayIntersects(e.clientX, e.clientY, [this.oilBottle, this.spannerMesh]);
            dom.style.cursor = hits.length > 0 ? 'pointer' : 'default';
        }
    }

    handlePointerUp() {
        const dom = this.renderer.domElement;

        if (this.isDraggingOil) {
            this.isDraggingOil = false;
            dom.style.cursor = 'default';

            if (this.dropTargetRingMat) this.dropTargetRingMat.opacity = 0;
            if (this.dropTargetInnerMat) this.dropTargetInnerMat.opacity = 0;

            // Applying oil requires genuine dragging, not merely clicking
            this._tempTargetPos.set(0, this.nutY, 0);
            const distToNut = this.oilBottle.position.distanceTo(this._tempTargetPos);
            const distToShaft = Math.abs(this.oilBottle.position.x);

            if (this.oilDragDistance > 0.35 && (distToNut < 1.2 || (distToShaft < 0.8 && this.oilBottle.position.y > -1.5 && this.oilBottle.position.y < 1.8))) {
                this.applyLubrication();
            }

            this.returnOilBottle();
        }
    }

    setupInteractiveHandlers() {
        const dom = this.renderer.domElement;
        dom.addEventListener('pointerdown', this._boundPointerDown);
        window.addEventListener('pointermove', this._boundPointerMove);
        window.addEventListener('pointerup', this._boundPointerUp);
        window.addEventListener('pointercancel', this._boundPointerUp);
    }

    applyLubrication() {
        this.isOiled = true;
        this.applyOilShader();
        this.spawnOilDroplets();

        if (this.onOilAppliedCallback) {
            this.onOilAppliedCallback();
        }
    }

    applyOilShader() {
        if (this.boltMat) {
            this.boltMat.roughness = 0.10;
            this.boltMat.metalness = 0.96;
        }
        if (this.threadMat) {
            this.threadMat.roughness = 0.08;
            this.threadMat.color.setHex(0xb45309); // Wet amber lubricating film
        }

        if (this.nutRoot) {
            this.nutRoot.traverse((child) => {
                if (child.isMesh && child.material) {
                    if (child.userData.baseRoughness === undefined) {
                        child.userData.baseRoughness = child.material.roughness;
                    }
                    child.material.roughness = Math.max(0.06, child.userData.baseRoughness * 0.35);
                }
            });
        }
    }

    resetOilEffects() {
        this.isOiled = false;
        if (this.oilReturnAnimId !== null) {
            cancelAnimationFrame(this.oilReturnAnimId);
            this.oilReturnAnimId = null;
        }
        if (this.boltMat) {
            this.boltMat.roughness = 0.25;
            this.boltMat.metalness = 0.94;
        }
        if (this.threadMat) {
            this.threadMat.roughness = 0.28;
            this.threadMat.color.setHex(0x6b7c93);
        }
        if (this.nutRoot) {
            this.nutRoot.traverse((child) => {
                if (child.isMesh && child.material && child.userData.baseRoughness !== undefined) {
                    child.material.roughness = child.userData.baseRoughness;
                }
            });
        }
        if (this.oilBottle) {
            this.oilBottle.position.copy(this.oilBottleRestPos);
            this.oilBottle.rotation.set(0, 0, 0);
        }
    }

    returnOilBottle() {
        if (!this.oilBottle) return;
        if (this.oilReturnAnimId !== null) {
            cancelAnimationFrame(this.oilReturnAnimId);
            this.oilReturnAnimId = null;
        }

        const start = this.oilBottle.position.clone();
        const startRot = this.oilBottle.rotation.z;
        let t = 0;

        const anim = () => {
            if (this.isDraggingOil) {
                this.oilReturnAnimId = null;
                return;
            }
            t += 0.08;
            const eased = 1 - Math.pow(1 - Math.min(1, t), 3);
            this.oilBottle.position.lerpVectors(start, this.oilBottleRestPos, eased);
            this.oilBottle.rotation.z = THREE.MathUtils.lerp(startRot, 0, eased);
            if (t < 1) {
                this.oilReturnAnimId = requestAnimationFrame(anim);
            } else {
                this.oilReturnAnimId = null;
            }
        };
        this.oilReturnAnimId = requestAnimationFrame(anim);
    }

    // Upward tightening from circular motion (slow, resistant progress)
    applyTighteningImpulse(deltaAngle, speed) {
        if (this.isNutFalling) return;

        const frictionDampening = this.isOiled ? 0.0022 : 0.0012;
        const upwardDelta = deltaAngle * frictionDampening;

        this.nutY += upwardDelta;
        this.nutRotationY += deltaAngle;

        if (this.nutY >= this.shaftTopY) {
            this.nutY = this.shaftTopY;
        }
    }

    // Gravitational unwinding when player stops or releases mouse
    applyGravityUnwind(delta, isActivelyTightening) {
        if (this.isNutFalling) return;

        if (!isActivelyTightening) {
            const slideVelocity = this.isOiled ? 1.45 : 0.22;
            const downwardDelta = slideVelocity * delta;

            this.nutY -= downwardDelta;
            this.nutRotationY -= downwardDelta * 18.0;

            // When slipping past shaft bottom, fall into empty void
            if (this.nutY <= this.shaftBottomY) {
                this.triggerNutFall();
            }
        }
    }

    triggerNutFall() {
        if (this.isNutFalling) return;
        this.isNutFalling = true;
        this.isFallPaused = false;
        this.fallTime = 0;
        this.postFallTimer = 0;
        this.nutVelocityY = -0.4;

        if (this.onNutFallCallback) {
            this.onNutFallCallback();
        }
    }

    togglePauseFall() {
        if (!this.isNutFalling) return false;
        this.isFallPaused = !this.isFallPaused;
        return this.isFallPaused;
    }

    resetNutPosition() {
        this.isNutFalling = false;
        this.isFallPaused = false;
        this.fallTime = 0;
        this.postFallTimer = 0;
        this.nutVelocityY = 0;
        this.nutY = this.nutStartY;
        this.nutRotationY = 0;
        if (this.nutRoot) {
            this.nutRoot.position.set(0, this.nutY, 0);
            this.nutRoot.rotation.set(0, 0, 0);
        }
        if (this.onNutResetCallback) {
            this.onNutResetCallback();
        }
    }

    // Comprehensive reset of scene state
    resetAll() {
        this.resetNutPosition();
        this.resetOilEffects();
        this.isDraggingOil = false;
        if (this.dropTargetRingMat) this.dropTargetRingMat.opacity = 0;
        if (this.dropTargetInnerMat) this.dropTargetInnerMat.opacity = 0;
    }

    update(delta, time) {
        if (this.nutRoot) {
            if (this.isNutFalling) {
                if (!this.isFallPaused) {
                    // Free fall into empty void below under gravity with natural tumbling
                    this.fallTime += delta;
                    this.nutVelocityY -= 9.8 * delta;
                    this.nutRoot.position.y += this.nutVelocityY * delta;
                    this.nutRoot.rotation.z += 2.8 * delta;
                    this.nutRoot.rotation.x += 3.4 * delta;
                    this.nutRoot.rotation.y += 1.8 * delta;

                    if (this.nutRoot.position.y < -3.8) {
                        this.postFallTimer += delta;
                        if (this.postFallTimer > 0.6) {
                            this.resetNutPosition();
                        }
                    }
                }
            } else {
                this.nutRoot.position.set(0, this.nutY, 0);
                this.nutRoot.rotation.y = this.nutRotationY;
            }
        }

        // Update transient oil droplets
        for (let i = this.oilDroplets.length - 1; i >= 0; i--) {
            const d = this.oilDroplets[i];
            d.vy -= 4.2 * delta;
            d.mesh.position.x += d.vx * delta;
            d.mesh.position.y += d.vy * delta;
            d.mesh.position.z += d.vz * delta;
            d.life -= delta * 1.1;
            d.mesh.material.opacity = Math.max(0, d.life * 0.92);
            if (d.life <= 0) {
                this.scene.remove(d.mesh);
                d.mesh.material.dispose();
                if (this.oilDroplets.length === 1) {
                    d.mesh.geometry.dispose();
                }
                this.oilDroplets.splice(i, 1);
            }
        }

        // Subtle idle floating on workshop spanner
        if (this.spannerMesh) {
            this.spannerMesh.position.y = 0.2 + Math.sin(time * 1.5) * 0.015;
        }

        // Subtle reticle pulse when dragging oil over bolt
        if (this.dropTargetHighlight && this.dropTargetRingMat && this.dropTargetRingMat.opacity > 0.1) {
            const pulse = 1.0 + Math.sin(time * 8.0) * 0.04;
            this.dropTargetHighlight.scale.set(pulse, pulse, pulse);
        }

        this.renderer.render(this.scene, this.camera);
    }

    onResize() {
        this.width = this.container.clientWidth || window.innerWidth;
        this.height = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.setSize(this.width, this.height);
    }

    dispose() {
        window.removeEventListener('resize', this._boundOnResize);
        window.removeEventListener('pointermove', this._boundPointerMove);
        window.removeEventListener('pointerup', this._boundPointerUp);
        window.removeEventListener('pointercancel', this._boundPointerUp);
        if (this.renderer && this.renderer.domElement) {
            this.renderer.domElement.removeEventListener('pointerdown', this._boundPointerDown);
        }
        if (this.oilReturnAnimId !== null) {
            cancelAnimationFrame(this.oilReturnAnimId);
        }
        if (this.envMap) this.envMap.dispose();
        if (this.renderer) this.renderer.dispose();
    }
}
