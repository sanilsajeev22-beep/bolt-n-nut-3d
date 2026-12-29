/**
 * Bolt N Nut - Precision 3D Nut Geometries & Authentic Food Models
 *
 * Features 10 distinct, realistically modeled items:
 *
 * 5 Genuine Hexagonal Metal Nuts (DIN 934 / ISO 4032 chamfered bevels & thread bore):
 * 1. Classic Steel Hex Nut - Cold-rolled machined steel with anisotropic brushed PBR finish
 * 2. Golden Brass Hex Nut - Marine-grade polished brass alloy with warm specular sheen
 * 3. Black-Coated Hex Nut - Industrial black oxide matte finish with satin edge highlights
 * 4. Copper Hex Nut - Pure thermal-conductive red copper with warm metallic reflections
 * 5. Mirror Chrome Hex Nut - Triple-plated optical mirror chrome finish
 *
 * 5 Authentic 3D Food Models (Organic shapes with procedural micro-detail bump maps):
 * 6. Peanut: Elongated, two-lobed pod with pinched waist and reticulated shell ribs
 * 7. Cashew: Curved crescent kidney kernel in smooth warm ivory
 * 8. Almond: Flat-convex teardrop profile with tapered tip and fibrous skin grain
 * 9. Pistachio: Split dual-valve pale shell revealing emerald inner kernel and plum blush
 * 10. Walnut: Convoluted cerebral lobes with prominent raised equatorial seam ridge
 */

export const NUT_TYPES = [
    {
        id: 'steel',
        name: 'Classic Steel Hex Nut',
        icon: '🔩',
        category: 'metal',
        subtext: 'Cold-rolled carbon steel. Precision machined factory finish.'
    },
    {
        id: 'brass',
        name: 'Golden Brass Hex Nut',
        icon: '🟡',
        category: 'metal',
        subtext: 'Polished marine brass alloy. High corrosion resistance.'
    },
    {
        id: 'black',
        name: 'Black-Coated Hex Nut',
        icon: '⚫',
        category: 'metal',
        subtext: 'Industrial black-oxide matte coating with satin sheen.'
    },
    {
        id: 'copper',
        name: 'Copper Hex Nut',
        icon: '🟤',
        category: 'metal',
        subtext: 'Pure thermal-conductive red copper with warm reflections.'
    },
    {
        id: 'chrome',
        name: 'Mirror Chrome Hex Nut',
        icon: '⚪',
        category: 'metal',
        subtext: 'Triple-plated optical mirror chrome finish.'
    },
    {
        id: 'peanut',
        name: 'Kappalandi (Peanut)',
        icon: '🥜',
        category: 'food',
        subtext: 'Authentic 2-lobed peanut pod with reticulated shell.'
    },
    {
        id: 'cashew',
        name: 'Kashuvandi (Cashew)',
        icon: '🥐',
        category: 'food',
        subtext: 'Organic curved crescent kidney kernel in ivory satin.'
    },
    {
        id: 'almond',
        name: 'Badam (Almond)',
        icon: '🌰',
        category: 'food',
        subtext: 'Flat-convex teardrop profile with fibrous skin grain.'
    },
    {
        id: 'pistachio',
        name: 'Pista (Pistachio)',
        icon: '🟢',
        category: 'food',
        subtext: 'Parted ivory shell revealing vibrant emerald kernel.'
    },
    {
        id: 'walnut',
        name: 'Walnut (Brain Nut)',
        icon: '🧠',
        category: 'food',
        subtext: 'Convoluted shell with raised equatorial seam ridge.'
    }
];

// Cache immutable procedural textures to keep memory footprint tiny across nut switches
const textureCache = new Map();

/**
 * Procedural anisotropic brushed metal roughness/bump map
 */
export function createBrushedMetalTexture() {
    if (textureCache.has('brushed_metal')) {
        return textureCache.get('brushed_metal');
    }

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 1800; i++) {
        const y = Math.random() * 512;
        const x = Math.random() * 512;
        const len = Math.random() * 54 + 10;
        ctx.globalAlpha = Math.random() * 0.08 + 0.02;
        ctx.fillRect(x, y, len, 1);
    }

    ctx.fillStyle = '#1a1a1a';
    for (let i = 0; i < 1800; i++) {
        const y = Math.random() * 512;
        const x = Math.random() * 512;
        const len = Math.random() * 44 + 8;
        ctx.globalAlpha = Math.random() * 0.08 + 0.02;
        ctx.fillRect(x, y, len, 1);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 1);
    textureCache.set('brushed_metal', texture);
    return texture;
}

/**
 * Procedural multi-frequency organic bump textures for food nuts
 */
function createNoiseTexture(type = 'bump', baseColor = '#d4a373', detailColor = '#8b5a2b') {
    const cacheKey = `${type}_${baseColor}_${detailColor}`;
    if (textureCache.has(cacheKey)) {
        return textureCache.get(cacheKey);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 512, 512);

    if (type === 'peanut') {
        ctx.fillStyle = detailColor;
        for (let i = 0; i < 2400; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const r = Math.random() * 2.2 + 0.6;
            ctx.globalAlpha = Math.random() * 0.28 + 0.05;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.strokeStyle = detailColor;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.14;
        for (let i = 0; i < 30; i++) {
            const y = i * 17;
            ctx.beginPath();
            ctx.moveTo(0, y);
            for (let x = 0; x <= 512; x += 16) {
                ctx.lineTo(x, y + Math.sin(x * 0.08) * 3);
            }
            ctx.stroke();
        }
    } else if (type === 'almond') {
        ctx.fillStyle = detailColor;
        ctx.globalAlpha = 0.18;
        for (let i = 0; i < 90; i++) {
            const x = Math.random() * 512;
            ctx.fillRect(x, 0, Math.random() * 2 + 1, 512);
        }
        for (let i = 0; i < 1500; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.globalAlpha = Math.random() * 0.2 + 0.05;
            ctx.fillRect(x, y, 1.5, 3.5);
        }
    } else if (type === 'walnut') {
        ctx.strokeStyle = detailColor;
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 28; i++) {
            ctx.globalAlpha = Math.random() * 0.35 + 0.15;
            ctx.beginPath();
            ctx.moveTo(Math.random() * 512, 0);
            ctx.bezierCurveTo(
                Math.random() * 512, 140,
                Math.random() * 512, 340,
                Math.random() * 512, 512
            );
            ctx.stroke();
        }
        ctx.fillStyle = '#2d1405';
        for (let i = 0; i < 1800; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            ctx.globalAlpha = Math.random() * 0.3 + 0.1;
            ctx.fillRect(x, y, Math.random() * 2 + 1, Math.random() * 2 + 1);
        }
    } else {
        ctx.fillStyle = detailColor;
        for (let i = 0; i < 1200; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const r = Math.random() * 1.5 + 0.4;
            ctx.globalAlpha = Math.random() * 0.15 + 0.03;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    textureCache.set(cacheKey, texture);
    return texture;
}

/**
 * Helper to create a clean dark bore cylinder passing vertically through a nut
 */
function createInnerBore(holeRadius, boreHeight, color, roughness = 0.85, metalness = 0.0) {
    return new THREE.Mesh(
        new THREE.CylinderGeometry(holeRadius, holeRadius, boreHeight, 32, 1, true),
        new THREE.MeshStandardMaterial({
            color,
            roughness,
            metalness,
            side: THREE.DoubleSide
        })
    );
}

/**
 * Creates an authentic DIN 934 / ISO 4032 Hexagonal Nut with 30° chamfer bevels,
 * washer bearing faces, brushed metal PBR textures, and internal bore threads.
 */
function createHexagonalNutMesh(materialConfig) {
    const group = new THREE.Group();
    group.name = 'NutRoot';

    const holeRadius = 0.24;
    const nutHeight = 0.30;
    const outerRadius = 0.48;
    const flatRadius = outerRadius * Math.cos(Math.PI / 6);

    const brushedTex = createBrushedMetalTexture();
    const isMirror = (materialConfig.roughness || 0.25) <= 0.08;
    const mainMat = new THREE.MeshStandardMaterial({
        ...materialConfig,
        roughnessMap: isMirror ? null : brushedTex,
        bumpMap: isMirror ? null : brushedTex,
        bumpScale: isMirror ? 0 : 0.003
    });

    // 1. Central 6-sided hex body prism
    const bodyHeight = nutHeight * 0.72;
    const hexMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(outerRadius, outerRadius, bodyHeight, 6),
        mainMat
    );
    hexMesh.castShadow = true;
    hexMesh.receiveShadow = true;
    group.add(hexMesh);

    // 2. Authentic 30° Top and Bottom Chamfer Frustums
    const chamferHeight = (nutHeight - bodyHeight) / 2;

    const topChamfer = new THREE.Mesh(
        new THREE.CylinderGeometry(flatRadius + 0.012, outerRadius, chamferHeight, 6),
        mainMat
    );
    topChamfer.position.y = bodyHeight / 2 + chamferHeight / 2;
    topChamfer.castShadow = true;
    topChamfer.receiveShadow = true;
    group.add(topChamfer);

    const bottomChamfer = new THREE.Mesh(
        new THREE.CylinderGeometry(outerRadius, flatRadius + 0.012, chamferHeight, 6),
        mainMat
    );
    bottomChamfer.position.y = -(bodyHeight / 2 + chamferHeight / 2);
    bottomChamfer.castShadow = true;
    bottomChamfer.receiveShadow = true;
    group.add(bottomChamfer);

    // 3. Circular Bearing Face Washer Rims (shared material + geometry)
    const rimMat = new THREE.MeshStandardMaterial({
        ...materialConfig,
        roughness: Math.max(0.04, (materialConfig.roughness || 0.25) * 0.78)
    });
    const rimGeom = new THREE.TorusGeometry(flatRadius - 0.02, 0.018, 12, 36);
    [-nutHeight / 2, nutHeight / 2].forEach((yPos) => {
        const rim = new THREE.Mesh(rimGeom, rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = yPos;
        group.add(rim);
    });

    // 4. Internal Thread Bore with Specular Machine-Cut Flanks
    const boreMetalness = materialConfig.metalness !== undefined ? materialConfig.metalness * 0.92 : 0.85;
    group.add(createInnerBore(holeRadius, nutHeight + 0.01, 0x1e293b, 0.38, boreMetalness));

    // Internal thread crest rings visible when looking through the bore
    const internalThreadCount = 4;
    const internalStep = (nutHeight * 0.8) / internalThreadCount;
    const threadRidgeGeom = new THREE.TorusGeometry(holeRadius - 0.008, 0.012, 8, 28);
    const threadRidgeMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.9,
        roughness: 0.3
    });

    for (let i = 0; i < internalThreadCount; i++) {
        const ridge = new THREE.Mesh(threadRidgeGeom, threadRidgeMat);
        ridge.position.y = -(nutHeight * 0.4) + (i + 0.5) * internalStep;
        ridge.rotation.x = Math.PI / 2 + 0.08;
        group.add(ridge);
    }

    return group;
}

/**
 * Creates 3D Nut mesh by ID (10 distinct models: 5 precision metals + 5 organic foods)
 */
export function createNutMesh(type = 'steel') {
    const holeRadius = 0.24;
    const nutHeight = 0.30;

    switch (type) {
        // 1. GENUINE HEXAGONAL METALS (ISO/DIN Specification)
        case 'steel':
        default:
            return createHexagonalNutMesh({
                color: 0xd4dae3,
                metalness: 0.94,
                roughness: 0.24
            });

        case 'brass':
            return createHexagonalNutMesh({
                color: 0xe0b341,
                metalness: 0.92,
                roughness: 0.18
            });

        case 'black':
            return createHexagonalNutMesh({
                color: 0x262c36,
                metalness: 0.72,
                roughness: 0.36
            });

        case 'copper':
            return createHexagonalNutMesh({
                color: 0xd97343,
                metalness: 0.93,
                roughness: 0.22
            });

        case 'chrome':
            return createHexagonalNutMesh({
                color: 0xf8fbff,
                metalness: 1.0,
                roughness: 0.04
            });

        // 2. AUTHENTIC 3D ORGANIC FOOD MODELS

        // PEANUT (Kappalandi)
        case 'peanut': {
            const group = new THREE.Group();
            group.name = 'NutRoot';

            const peanutTex = createNoiseTexture('peanut', '#d9a05f', '#9a6125');
            const peanutMat = new THREE.MeshStandardMaterial({
                color: 0xd9a05f,
                roughness: 0.85,
                metalness: 0.02,
                bumpMap: peanutTex,
                bumpScale: 0.075
            });

            const lobe1Geom = new THREE.SphereGeometry(0.35, 32, 28);
            lobe1Geom.scale(0.88, 1.08, 0.88);
            const lobe1 = new THREE.Mesh(lobe1Geom, peanutMat);
            lobe1.position.set(0, 0.20, 0);
            lobe1.castShadow = true;
            lobe1.receiveShadow = true;
            group.add(lobe1);

            const lobe2Geom = new THREE.SphereGeometry(0.32, 32, 28);
            lobe2Geom.scale(0.84, 1.00, 0.84);
            const lobe2 = new THREE.Mesh(lobe2Geom, peanutMat);
            lobe2.position.set(0, -0.20, 0);
            lobe2.castShadow = true;
            lobe2.receiveShadow = true;
            group.add(lobe2);

            const waist = new THREE.Mesh(
                new THREE.CylinderGeometry(0.26, 0.26, 0.16, 32),
                peanutMat
            );
            waist.castShadow = true;
            group.add(waist);

            const ribCount = 8;
            for (let i = 0; i < ribCount; i++) {
                const angle = (i / ribCount) * Math.PI * 2;
                const cosA = Math.cos(angle);
                const sinA = Math.sin(angle);
                const ribCurve = new THREE.QuadraticBezierCurve3(
                    new THREE.Vector3(cosA * 0.28, 0.38, sinA * 0.28),
                    new THREE.Vector3(cosA * 0.38, 0.0, sinA * 0.38),
                    new THREE.Vector3(cosA * 0.26, -0.38, sinA * 0.26)
                );
                const rib = new THREE.Mesh(
                    new THREE.TubeGeometry(ribCurve, 18, 0.015, 7, false),
                    peanutMat
                );
                rib.castShadow = true;
                group.add(rib);
            }

            group.add(createInnerBore(holeRadius, 0.92, 0x3d2010, 0.9));
            return group;
        }

        // CASHEW (Kashuvandi)
        case 'cashew': {
            const group = new THREE.Group();
            group.name = 'NutRoot';

            const cashewTex = createNoiseTexture('cashew', '#fcf6e4', '#e2d5b6');
            const cashewMat = new THREE.MeshStandardMaterial({
                color: 0xfcf5e2,
                roughness: 0.40,
                metalness: 0.02,
                bumpMap: cashewTex,
                bumpScale: 0.018
            });

            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.18, 0.30, -0.05),
                new THREE.Vector3(0.44, 0.18, 0.08),
                new THREE.Vector3(0.50, -0.04, 0.10),
                new THREE.Vector3(0.36, -0.22, 0.03),
                new THREE.Vector3(0.14, -0.28, -0.08)
            ]);

            const cashewMesh = new THREE.Mesh(
                new THREE.TubeGeometry(curve, 36, 0.165, 20, false),
                cashewMat
            );
            cashewMesh.castShadow = true;
            cashewMesh.receiveShadow = true;
            group.add(cashewMesh);

            const headCap = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 20), cashewMat);
            headCap.position.set(0.18, 0.30, -0.05);
            headCap.castShadow = true;
            group.add(headCap);

            const tailCap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), cashewMat);
            tailCap.position.set(0.14, -0.28, -0.08);
            tailCap.castShadow = true;
            group.add(tailCap);

            const hubMat = new THREE.MeshStandardMaterial({
                color: 0xf1e5c8,
                roughness: 0.52
            });
            const hub = new THREE.Mesh(
                new THREE.CylinderGeometry(holeRadius + 0.06, holeRadius + 0.06, nutHeight, 32),
                hubMat
            );
            hub.castShadow = true;
            group.add(hub);

            group.add(createInnerBore(holeRadius, nutHeight + 0.02, 0x4a3a22, 0.85));
            return group;
        }

        // ALMOND (Badam)
        case 'almond': {
            const group = new THREE.Group();
            group.name = 'NutRoot';

            const almondTex = createNoiseTexture('almond', '#8a431c', '#4d1e08');
            const almondMat = new THREE.MeshStandardMaterial({
                color: 0x8a431c,
                roughness: 0.74,
                metalness: 0.04,
                bumpMap: almondTex,
                bumpScale: 0.06
            });

            const almondGeom = new THREE.SphereGeometry(0.44, 36, 36);
            const pos = almondGeom.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                let x = pos.getX(i);
                let y = pos.getY(i);
                let z = pos.getZ(i);

                z *= 0.56;
                if (y > 0) {
                    const taperFactor = 1.0 - (y / 0.44) * 0.54;
                    x *= taperFactor;
                    z *= taperFactor;
                    y *= 1.16;
                } else {
                    x *= 1.06;
                }
                pos.setXYZ(i, x, y, z);
            }
            almondGeom.computeVertexNormals();

            const almondMesh = new THREE.Mesh(almondGeom, almondMat);
            almondMesh.castShadow = true;
            almondMesh.receiveShadow = true;
            group.add(almondMesh);

            group.add(createInnerBore(holeRadius, 0.62, 0x2e1205, 0.9));
            return group;
        }

        // PISTACHIO (Pista)
        case 'pistachio': {
            const group = new THREE.Group();
            group.name = 'NutRoot';

            const shellMat = new THREE.MeshStandardMaterial({
                color: 0xeee6d9,
                roughness: 0.65,
                metalness: 0.03,
                side: THREE.DoubleSide
            });

            const kernelMat = new THREE.MeshStandardMaterial({
                color: 0x5ea813,
                roughness: 0.42,
                metalness: 0.05
            });

            const kernelSkinMat = new THREE.MeshStandardMaterial({
                color: 0x881337,
                roughness: 0.58
            });

            const kernelGeom = new THREE.SphereGeometry(0.33, 28, 28);
            kernelGeom.scale(0.80, 0.96, 0.74);
            const kernel = new THREE.Mesh(kernelGeom, kernelMat);
            kernel.castShadow = true;
            kernel.receiveShadow = true;
            group.add(kernel);

            const blushGeom = new THREE.SphereGeometry(0.17, 20, 20);
            blushGeom.scale(0.8, 0.82, 0.72);
            const blush = new THREE.Mesh(blushGeom, kernelSkinMat);
            blush.position.set(0, 0.22, 0);
            group.add(blush);

            const leftShellGeom = new THREE.SphereGeometry(0.39, 28, 28, 0, Math.PI * 0.85);
            leftShellGeom.scale(0.95, 1.05, 0.82);
            const leftShell = new THREE.Mesh(leftShellGeom, shellMat);
            leftShell.rotation.y = 0.28;
            leftShell.rotation.z = -0.08;
            leftShell.castShadow = true;
            leftShell.receiveShadow = true;
            group.add(leftShell);

            const rightShellGeom = new THREE.SphereGeometry(0.39, 28, 28, 0, Math.PI * 0.85);
            rightShellGeom.scale(0.95, 1.05, 0.82);
            const rightShell = new THREE.Mesh(rightShellGeom, shellMat);
            rightShell.rotation.y = Math.PI + 0.32;
            rightShell.rotation.z = 0.08;
            rightShell.castShadow = true;
            rightShell.receiveShadow = true;
            group.add(rightShell);

            group.add(createInnerBore(holeRadius, 0.68, 0x22380d, 0.82));
            return group;
        }

        // WALNUT
        case 'walnut': {
            const group = new THREE.Group();
            group.name = 'NutRoot';

            const walnutTex = createNoiseTexture('walnut', '#8a4e1d', '#3d1e07');
            const walnutMat = new THREE.MeshStandardMaterial({
                color: 0x8a4e1d,
                roughness: 0.85,
                metalness: 0.03,
                bumpMap: walnutTex,
                bumpScale: 0.11
            });

            const lobeLeftGeom = new THREE.SphereGeometry(0.38, 36, 36);
            const posL = lobeLeftGeom.attributes.position;
            for (let i = 0; i < posL.count; i++) {
                const x = posL.getX(i);
                const y = posL.getY(i);
                const z = posL.getZ(i);
                const r = Math.sqrt(x * x + y * y + z * z);
                const theta = Math.atan2(y, x);
                const phi = Math.acos(z / (r || 1));
                const ridge = Math.sin(theta * 5.5) * Math.cos(phi * 4.5) * 0.038;
                posL.setXYZ(i, x * (1 + ridge), y * (1 + ridge), z * (1 + ridge));
            }
            lobeLeftGeom.computeVertexNormals();
            lobeLeftGeom.scale(0.72, 0.90, 0.78);

            const lobeLeft = new THREE.Mesh(lobeLeftGeom, walnutMat);
            lobeLeft.position.set(0.14, 0, 0);
            lobeLeft.castShadow = true;
            lobeLeft.receiveShadow = true;
            group.add(lobeLeft);

            const lobeRight = new THREE.Mesh(lobeLeftGeom.clone(), walnutMat);
            lobeRight.position.set(-0.14, 0, 0);
            lobeRight.rotation.y = Math.PI;
            lobeRight.castShadow = true;
            lobeRight.receiveShadow = true;
            group.add(lobeRight);

            const seamGeom = new THREE.TorusGeometry(0.39, 0.036, 16, 36);
            seamGeom.scale(0.74, 0.92, 0.80);
            const seam = new THREE.Mesh(seamGeom, walnutMat);
            seam.rotation.y = Math.PI / 2;
            seam.castShadow = true;
            group.add(seam);

            group.add(createInnerBore(holeRadius, 0.72, 0x301a08, 0.9));
            return group;
        }
    }
}
