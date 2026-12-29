/**
 * Bolt N Nut - Master Engineering Game Orchestrator
 * Integrates:
 * - Downward vertical threaded shaft, bolt head at top, empty void below
 * - Resistant upward tightening vs gravitational unwinding downward into void
 * - Drag-and-drop oil bottle with friction drop & exact Malayalam reaction
 * - 17mm Spanner with ₹100 Offer (~~₹50~~ ₹100) checkout modal
 * - Contextual KTU Exam Mode near winning height (90-95%)
 * - 10 accurately modeled nut skins (5 metals, 5 foods)
 */

import { WorkshopScene } from './scene.js';
import { CircularControls } from './controls.js';
import { sound } from './audio.js';
import { NUT_TYPES } from './nutModels.js';
import { ReactionSystem } from './reactions.js';
import { memeMgr, MEME_TRIGGERS, MEME_COLLECTIONS } from './memeManager.js';

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export class Game {
    constructor() {
        this.scene = null;
        this.controls = null;
        this.reactions = null;

        // Game State
        this.currentNutId = 'steel';
        this.tighteningProgress = 0.05; // 0.0 to 1.0
        this.failureCount = 0;
        this.angularSpeed = 0;
        this.ratchetTickCounter = 0;
        this.isPaused = false;
        this._toastTimer = null;
        this._lastHudStateText = '';
        this._lastHudPct = -1;

        // Contextual trigger flags
        this.ktuNearPassTriggered = false;
        this.maxHeightReachedInAttempt = 0;
        this.hasFallMemeTriggeredForAttempt = false;

        this.init();
    }

    async init() {
        // 1. Setup Three.js Scene
        const canvasContainer = document.getElementById('canvasContainer');
        this.scene = new WorkshopScene(canvasContainer);

        // 2. Setup Reactions
        this.reactions = new ReactionSystem();

        // 3. Connect 3D Scene Oil Application directly to MemeManager and Sound
        this.scene.onOilAppliedCallback = () => {
            sound.playOilSquirt();
            memeMgr.triggerEvent('OIL_APPLIED');
        };

        // 4. Connect 3D Spanner click to Premium Spanner Checkout Modal & Meme Event
        this.scene.onSpannerClickedCallback = () => {
            this.openSpannerCheckout();
        };

        // 5. Connect Nut Fall into empty void to Meme Event (Strict single-trigger guard per attempt)
        this.scene.onNutFallCallback = () => {
            this.failureCount++;
            sound.playNutFly();
            if (!this.hasFallMemeTriggeredForAttempt) {
                this.hasFallMemeTriggeredForAttempt = true;
                memeMgr.triggerEvent('NUT_FELL');
            }
        };

        // 5b. Connect Nut Reset to re-arm fall meme and restore pause button
        this.scene.onNutResetCallback = () => {
            this.hasFallMemeTriggeredForAttempt = false;
            this.ktuNearPassTriggered = false;
            this.maxHeightReachedInAttempt = 0;
            const pauseBtn = document.getElementById('hudPauseFallBtn');
            if (pauseBtn) {
                pauseBtn.classList.remove('active');
                pauseBtn.innerHTML = '<span>⏸️</span> PAUSE FALL';
            }
        };

        // 6. Setup Precision Circular Gesture Controls
        this.controls = new CircularControls(canvasContainer, (e) => this.onCircularGesture(e));
        this.controls.setActive(true);

        // 7. Bind UI Controls
        this.bindUiEvents();

        // 8. Start Game Loop
        this.lastFrameTime = performance.now();
        requestAnimationFrame((t) => this.gameLoop(t));

        // 9. Dismiss loading screen
        this.initLoadingScreen();
    }

    initLoadingScreen() {
        const loadingBar = document.getElementById('loadingBarFill');
        const loadingScreen = document.getElementById('loadingScreen');

        let pct = 0;
        const interval = setInterval(() => {
            pct += 25;
            if (loadingBar) loadingBar.style.width = pct + '%';
            if (pct >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    if (loadingScreen) {
                        loadingScreen.style.opacity = '0';
                        setTimeout(() => {
                            loadingScreen.style.display = 'none';
                        }, 300);
                    }
                }, 200);
            }
        }, 70);
    }

    bindUiEvents() {
        // Sound Toggle
        document.getElementById('hudSoundBtn')?.addEventListener('click', () => {
            const isMuted = sound.toggleMute();
            memeMgr.setMuted(isMuted);
            const btn = document.getElementById('hudSoundBtn');
            if (btn) {
                btn.innerHTML = isMuted ? '<span>🔇</span> MUTE' : '<span>🔊</span> SOUND';
                btn.setAttribute('aria-pressed', String(isMuted));
                btn.classList.toggle('muted', isMuted);
            }
        });

        // Reset Button (Complete state reset without fake NUT_FELL)
        document.getElementById('hudRestartBtn')?.addEventListener('click', () => {
            this.resetGame();
        });

        // Pause Fall / Resume Fall in Void Button
        document.getElementById('hudPauseFallBtn')?.addEventListener('click', () => {
            const isPaused = this.scene.togglePauseFall();
            const btn = document.getElementById('hudPauseFallBtn');
            if (btn) {
                if (isPaused) {
                    btn.classList.add('active');
                    btn.innerHTML = '<span>▶️</span> RESUME FALL';
                } else {
                    btn.classList.remove('active');
                    btn.innerHTML = '<span>⏸️</span> PAUSE FALL';
                }
            }
        });

        // Change Nut Selector Modal
        document.getElementById('hudNutBtn')?.addEventListener('click', () => this.openNutModal());

        // Spanner Tool Button -> Opens ₹100 Offer Checkout
        document.getElementById('hudSpannerBtn')?.addEventListener('click', () => this.openSpannerCheckout());

        // Oil HUD Info Hint
        document.getElementById('hudOilHintBtn')?.addEventListener('click', () => {
            this.showInstructionToast('Drag the oil bottle on the right onto the bolt to lubricate.');
        });

        // Meme Manager
        document.getElementById('hudMemeBtn')?.addEventListener('click', () => this.openMemeManagerModal());

        // About / Project Info
        document.getElementById('openAboutBtn')?.addEventListener('click', () => this.openModal('aboutModal'));

        // Checkout Button in Spanner Modal
        document.getElementById('payCheckoutBtn')?.addEventListener('click', () => this.processSpannerPayment());

        // Modal close buttons
        document.querySelectorAll('.modal-close-btn').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal-backdrop');
                if (modal) modal.classList.remove('visible');
            });
        });

        // Close modals on backdrop click or Escape key
        document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) backdrop.classList.remove('visible');
            });
        });
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal-backdrop.visible').forEach((m) => m.classList.remove('visible'));
            }
        });

        // Payment option visual highlight in Spanner Checkout Modal
        document.querySelectorAll('.payment-option input[type="radio"]').forEach((radio) => {
            radio.addEventListener('change', () => {
                document.querySelectorAll('.payment-option').forEach((label) => {
                    label.classList.toggle('selected', label.querySelector('input')?.checked);
                });
            });
        });

        // Build 10 Change Nut Grid
        this.renderNutGrid();

        // Setup Meme Manager UI handlers
        this.setupMemeManagerUi();
    }

    resetGame() {
        this.scene.resetAll();
        this.tighteningProgress = 0.05;
        this.angularSpeed = 0;
        this.ratchetTickCounter = 0;
        this.ktuNearPassTriggered = false;
        this.maxHeightReachedInAttempt = 0;
        this.hasFallMemeTriggeredForAttempt = false;
        const pauseBtn = document.getElementById('hudPauseFallBtn');
        if (pauseBtn) {
            pauseBtn.classList.remove('active');
            pauseBtn.innerHTML = '<span>⏸️</span> PAUSE FALL';
        }
        sound.playSqueak();
        this.updateHud();
    }

    onCircularGesture(e) {
        if (this.isPaused || this.scene.isNutFalling || this.scene.isDraggingOil) return;

        this.angularSpeed = e.angularSpeed;

        if (e.isClockwise) {
            // New tightening action underway: ensure guard allows fall reaction for this attempt
            this.hasFallMemeTriggeredForAttempt = false;

            // Apply upward tightening movement
            this.scene.applyTighteningImpulse(e.deltaAngle, e.angularSpeed);

            // Trigger PULL_ATTEMPT event for genuine tightening struggles
            if (e.angularSpeed > 0.8) {
                memeMgr.triggerEvent('PULL_ATTEMPT');
            }

            // Metallic ratchet click sound
            this.ratchetTickCounter++;
            if (this.ratchetTickCounter % 5 === 0) {
                sound.playRatchet(1.0 + (this.tighteningProgress * 0.45));
            }
        } else {
            // Counter-clockwise manual loosening
            this.scene.applyTighteningImpulse(-Math.abs(e.deltaAngle) * 0.9, e.angularSpeed);
            if (Math.random() < 0.12) sound.playSqueak();
        }
    }

    openSpannerCheckout() {
        sound.playDramaticSting();
        memeMgr.triggerEvent('SPANNER_CLICKED');
        const modal = document.getElementById('spannerCheckoutModal');
        const statusBox = document.getElementById('checkoutStatusBox');
        const payBtn = document.getElementById('payCheckoutBtn');

        if (statusBox) statusBox.innerHTML = '';
        if (payBtn) {
            payBtn.disabled = false;
            payBtn.innerText = 'PAY ₹100.00 (DEMO)';
        }

        if (modal) modal.classList.add('visible');
    }

    processSpannerPayment() {
        const payBtn = document.getElementById('payCheckoutBtn');
        const statusBox = document.getElementById('checkoutStatusBox');
        if (!payBtn || !statusBox) return;

        payBtn.disabled = true;
        payBtn.innerText = 'PROCESSING DEMO PAYMENT...';
        sound.playDramaticSting();

        setTimeout(() => {
            sound.playSadTrombone();
            statusBox.innerHTML = `
                <div class="checkout-punchline-box">
                    <div class="punchline-header">⚠️ DEMO SIMULATION ONLY</div>
                    <div class="punchline-ml">സ്പാനർ കിട്ടിയിട്ടുണ്ട്. പക്ഷെ ടൈറ്റ് ചെയ്യാൻ വേറെ സബ്സ്ക്രിപ്ഷൻ വേണം!</div>
                    <div class="punchline-en">"Special offer payment simulated! Premium spanner added, but thread tightening physics remains strictly disabled in this universe."</div>
                    <div class="punchline-sub">Fictional in-game offer demo complete. No real transaction processed.</div>
                </div>
            `;
            payBtn.innerText = 'SIMULATION COMPLETE';
            memeMgr.triggerEvent('SPANNER_CLICKED');
        }, 1100);
    }

    renderNutGrid() {
        const grid = document.getElementById('nutSelectionGrid');
        if (!grid) return;
        grid.innerHTML = '';

        NUT_TYPES.forEach((nut) => {
            const card = document.createElement('div');
            const categoryLabel = nut.category === 'metal' ? 'METAL' : 'FOOD';
            card.className = `nut-card ${nut.id === this.currentNutId ? 'active' : ''}`;
            card.innerHTML = `
                <span class="nut-cat-badge ${nut.category}">${categoryLabel}</span>
                <div class="nut-card-icon">${nut.icon}</div>
                <div class="nut-card-title">${escapeHtml(nut.name)}</div>
                <div class="nut-card-sub">${escapeHtml(nut.subtext)}</div>
                <button type="button" class="nut-select-btn" data-nut-id="${nut.id}">
                    ${nut.id === this.currentNutId ? 'EQUIPPED' : 'SELECT NUT'}
                </button>
            `;

            card.querySelector('.nut-select-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.selectNut(nut.id);
            });
            card.addEventListener('click', () => {
                this.selectNut(nut.id);
            });

            grid.appendChild(card);
        });
    }

    selectNut(nutId) {
        this.currentNutId = nutId;
        this.scene.setNut(nutId);
        sound.playBoing();
        this.renderNutGrid();
        this.closeModal('nutModal');

        const nutDef = NUT_TYPES.find((n) => n.id === nutId);
        const badge = document.getElementById('hudEquippedNut');
        if (badge && nutDef) badge.innerText = `${nutDef.icon} ${nutDef.name}`;
    }

    openNutModal() {
        this.renderNutGrid();
        this.openModal('nutModal');
    }

    openMemeManagerModal() {
        this.renderMemeList();
        this.openModal('memeManagerModal');
    }

    openModal(id) {
        document.getElementById(id)?.classList.add('visible');
    }

    closeModal(id) {
        document.getElementById(id)?.classList.remove('visible');
    }

    showInstructionToast(text) {
        const toast = document.getElementById('ktuToast');
        if (!toast) return;
        toast.innerHTML = `<div class="ktu-toast-content pass"><span class="ktu-icon">🛢️</span><div><div class="ktu-title">LUBRICANT INSTRUCTION</div><div class="ktu-msg">${escapeHtml(text)}</div></div></div>`;
        toast.classList.add('visible');
        if (this._toastTimer) clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => {
            toast.classList.remove('visible');
            this._toastTimer = null;
        }, 3200);
    }

    setupMemeManagerUi() {
        const triggerSelect = document.getElementById('memeTriggerSelect');
        if (triggerSelect) {
            triggerSelect.innerHTML = MEME_TRIGGERS.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
        }
        const collSelect = document.getElementById('memeCollectionSelect');
        if (collSelect) {
            collSelect.innerHTML = MEME_COLLECTIONS.map((c) => `<option value="${c}">${c}</option>`).join('');
        }

        const uploadForm = document.getElementById('memeUploadForm');
        const fileInput = document.getElementById('memeFileInput');
        const previewEl = document.getElementById('memeUploadPreview');

        fileInput?.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const isVideo = file.type.startsWith('video');
            const isAudio = file.type.startsWith('audio');
            const maxMb = isVideo ? 50 : 15;

            if (file.size > maxMb * 1024 * 1024) {
                alert(`File too large! Max allowed: ${maxMb}MB`);
                fileInput.value = '';
                return;
            }

            const reader = new FileReader();
            reader.onload = (re) => {
                const dataUrl = re.target.result;
                if (previewEl) {
                    if (isVideo) {
                        previewEl.innerHTML = `<video src="${dataUrl}" autoplay loop muted playsinline controls style="max-height:120px; max-width:100%; border-radius:6px; margin: 4px 0;"></video>`;
                    } else if (isAudio) {
                        previewEl.innerHTML = `<audio src="${dataUrl}" controls style="margin: 4px 0;"></audio>`;
                    } else {
                        previewEl.innerHTML = `<img src="${dataUrl}" style="max-height:120px; max-width:100%; border-radius:6px; object-fit:contain; margin: 4px 0;" />`;
                    }
                }
            };
            reader.readAsDataURL(file);
        });

        uploadForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const file = fileInput.files[0];
            const name = document.getElementById('memeNameInput').value || 'Custom Meme';
            const trigger = triggerSelect.value;
            const collection = collSelect.value;
            const captionMl = document.getElementById('memeCaptionMlInput').value || '';
            const captionEn = document.getElementById('memeCaptionEnInput').value || '';
            const duration = parseFloat(document.getElementById('memeDurationInput').value) || 4;
            const srcInput = document.getElementById('memeSrcInput')?.value?.trim() || '';

            let mediaSrc = srcInput;
            let mediaType = 'image';

            if (file) {
                if (file.type.startsWith('video')) mediaType = 'video';
                else if (file.type.startsWith('audio')) mediaType = 'audio';
                else mediaType = 'image';

                mediaSrc = await new Promise((res) => {
                    const reader = new FileReader();
                    reader.onload = () => res(reader.result);
                    reader.readAsDataURL(file);
                });
            } else if (srcInput) {
                if (srcInput.match(/\.(mp4|webm|mov|m4v)($|\?)/i)) {
                    mediaType = 'video';
                }
            }

            if (!mediaSrc) {
                alert('Please select an image/video file or enter an image/video URL or asset path.');
                return;
            }

            const newMeme = {
                id: 'meme_' + Date.now(),
                name: name,
                mediaType: mediaType,
                type: mediaType,
                src: mediaSrc,
                dataUrl: mediaSrc,
                triggerEvent: trigger,
                trigger: trigger,
                collection: collection,
                caption: captionEn || captionMl || name,
                captionEn: captionEn,
                captionMl: captionMl,
                duration: duration,
                enabled: true,
                weight: 2
            };

            const added = memeMgr.addMeme(newMeme);
            uploadForm.reset();
            if (previewEl) previewEl.innerHTML = '';
            this.renderMemeList();
            sound.playBoing();

            // Immediately display the newly added meme in the live side panel!
            memeMgr.renderToSidePanel(added || newMeme);
        });

        document.getElementById('resetMemesBtn')?.addEventListener('click', async () => {
            if (confirm('Reset memes to defaults?')) {
                memeMgr.resetToDefaults();
                this.renderMemeList();
            }
        });
    }

    renderMemeList() {
        const listContainer = document.getElementById('memeCardsContainer');
        if (!listContainer) return;
        listContainer.innerHTML = '';

        memeMgr.memes.forEach((meme) => {
            const ev = meme.triggerEvent || meme.trigger;
            const triggerDef = MEME_TRIGGERS.find((t) => t.id === ev);
            const triggerName = triggerDef ? triggerDef.name : ev;
            const mediaType = meme.mediaType || meme.type || 'image';
            const mediaSrc = meme.src || meme.dataUrl || '';

            let thumbHtml = '<div class="meme-card-thumb">🖼️</div>';
            if (mediaType === 'video') {
                thumbHtml = '<div class="meme-card-thumb">🎬</div>';
            } else if (mediaSrc && !/^\s*javascript:/i.test(mediaSrc)) {
                thumbHtml = `<img src="${escapeHtml(mediaSrc)}" alt="${escapeHtml(meme.name)}" class="meme-card-thumb-img" />`;
            }

            const card = document.createElement('div');
            card.className = `meme-card ${meme.enabled ? '' : 'disabled'}`;
            card.innerHTML = `
                ${thumbHtml}
                <div class="meme-card-info">
                    <div class="meme-card-title">${escapeHtml(meme.name)}</div>
                    <div class="meme-card-meta">${escapeHtml(triggerName)} • ${Number(meme.duration) || 4}s</div>
                    <div class="meme-card-caption">"${escapeHtml(meme.captionMl || meme.caption || meme.captionEn || '')}"</div>
                </div>
                <div class="meme-card-actions">
                    <button type="button" class="meme-test-btn" data-meme-id="${escapeHtml(meme.id)}">PREVIEW</button>
                    <button type="button" class="meme-toggle-btn" data-meme-id="${escapeHtml(meme.id)}">${meme.enabled ? 'ON' : 'OFF'}</button>
                    <button type="button" class="meme-del-btn" data-meme-id="${escapeHtml(meme.id)}">×</button>
                </div>
            `;

            card.querySelector('.meme-test-btn').addEventListener('click', () => {
                memeMgr.playMeme(meme);
            });
            card.querySelector('.meme-toggle-btn').addEventListener('click', () => {
                memeMgr.updateMeme(meme.id, { enabled: !meme.enabled });
                this.renderMemeList();
            });
            card.querySelector('.meme-del-btn').addEventListener('click', () => {
                memeMgr.deleteMeme(meme.id);
                this.renderMemeList();
            });

            listContainer.appendChild(card);
        });
    }

    updateHud() {
        // Calculate tightening progress percentage from physical Y position
        const yRange = this.scene.shaftTopY - this.scene.shaftBottomY;
        const currentProgress = Math.max(0, Math.min(1, (this.scene.nutY - this.scene.shaftBottomY) / yRange));
        this.tighteningProgress = currentProgress;

        const pct = Math.floor(currentProgress * 100);
        const progressBar = document.getElementById('hudProgressBarFill');
        const progressVal = document.getElementById('hudProgressVal');
        const heightVal = document.getElementById('hudHeightVal');
        const speedVal = document.getElementById('hudSpeedVal');
        const stateVal = document.getElementById('hudStateVal');
        const failVal = document.getElementById('hudFailVal');

        if (progressBar && pct !== this._lastHudPct) {
            progressBar.style.width = pct + '%';
            if (progressVal) progressVal.innerText = pct + '%';
            this._lastHudPct = pct;
        }
        if (failVal) failVal.innerText = this.failureCount;

        // Pause Fall button visual readiness
        const pauseBtn = document.getElementById('hudPauseFallBtn');
        if (pauseBtn) {
            pauseBtn.classList.toggle('ready', this.scene.isNutFalling);
        }

        // Physical height representation in mm
        const heightMm = ((this.scene.nutY - this.scene.shaftBottomY) * 12).toFixed(1);
        if (heightVal) heightVal.innerText = `${Math.max(0, heightMm)} mm`;

        // Rotational Speed RPM
        const rpm = Math.floor(this.angularSpeed * 9.5);
        if (speedVal) speedVal.innerText = `${rpm} RPM`;

        // Mechanical State readout (high-contrast accessible colors for light theme)
        if (stateVal) {
            let stateText = 'GRAVITY UNWIND';
            let stateColor = '#475569';

            if (this.scene.isFallPaused) {
                stateText = 'FALL PAUSED';
                stateColor = '#0369a1';
            } else if (this.scene.isNutFalling) {
                stateText = 'FALLING';
                stateColor = '#dc2626';
            } else if (!this.scene.isDraggingOil && this.controls.isActivelyMoving()) {
                stateText = 'TIGHTENING UP';
                stateColor = '#059669';
            } else if (this.scene.isOiled) {
                stateText = 'SLIPPING (OILED)';
                stateColor = '#d97706';
            }

            if (stateText !== this._lastHudStateText) {
                stateVal.innerText = stateText;
                stateVal.style.color = stateColor;
                this._lastHudStateText = stateText;
            }
        }
    }

    gameLoop(timestamp) {
        const delta = Math.min((timestamp - this.lastFrameTime) / 1000, 0.08);
        this.lastFrameTime = timestamp;

        if (!this.isPaused) {
            const isActivelyTightening = !this.scene.isDraggingOil && this.controls.isActivelyMoving();

            // Downward gravitational unwinding when player stops or releases mouse
            this.scene.applyGravityUnwind(delta, isActivelyTightening);

            // Contextual KTU Exam Mode near winning height (90-95%)
            if (this.tighteningProgress >= 0.90 && this.tighteningProgress <= 0.96) {
                if (!this.ktuNearPassTriggered) {
                    this.ktuNearPassTriggered = true;
                    this.reactions.showKtuToast('near_pass');
                }
            }

            if (this.tighteningProgress > this.maxHeightReachedInAttempt) {
                this.maxHeightReachedInAttempt = this.tighteningProgress;
            }

            // If nut falls after reaching near pass, show KTU Supply
            if (this.scene.isNutFalling && this.maxHeightReachedInAttempt >= 0.88 && this.ktuNearPassTriggered) {
                this.reactions.showKtuToast('supply');
                this.ktuNearPassTriggered = false;
                this.maxHeightReachedInAttempt = 0;
            }
        }

        // Decay angular speed
        this.angularSpeed = Math.max(0, this.angularSpeed - delta * 12);

        // Update 3D scene
        if (this.scene) {
            this.scene.update(delta, timestamp * 0.001);
        }

        // Update HUD telemetry
        this.updateHud();

        requestAnimationFrame((t) => this.gameLoop(t));
    }
}
