/**
 * Nut & Bolt - Reaction System & Contextual Comedy Events
 * Features:
 * - Malayalam Oil Reaction: "എന്താ മോനേ, ഇങ്ങനെ നമ്മൾ ലൂസ് ആക്കുവല്ലല്ലോ!"
 * - Contextual KTU Exam Mode near winning position
 * - Chai/Chaya break completely removed
 */

import { sound } from './audio.js';

export class ReactionSystem {
    constructor(overlayElement) {
        this.overlay = overlayElement;
        this.hasOilReactionShown = false;
        this._toastTimer = null;
    }

    // High quality original vector caricature illustration of Malayalam comic reaction
    getReactionIllustrationSvg() {
        return `
        <svg viewBox="0 0 240 240" class="oil-reaction-svg" style="width: 130px; height: 130px;">
            <defs>
                <radialGradient id="faceTone" cx="50%" cy="40%" r="55%">
                    <stop offset="0%" stop-color="#fed7aa"/>
                    <stop offset="100%" stop-color="#ea580c"/>
                </radialGradient>
            </defs>

            <!-- Workshop Collar & Shoulders -->
            <path d="M 30 215 Q 75 180 120 190 Q 165 180 210 215 L 220 240 L 20 240 Z" fill="#1e293b" stroke="#475569" stroke-width="2" />
            <path d="M 105 190 L 120 210 L 135 190" fill="#f97316" />

            <!-- Neck -->
            <rect x="100" y="155" width="40" height="35" fill="#f97316" rx="4" />

            <!-- Head Group with Comedic Inquisitive Tilt -->
            <g transform="rotate(6, 120, 115)">
                <!-- Dark curly hair -->
                <path d="M 65 95 C 45 42 195 42 175 95 C 190 80 180 50 120 45 C 60 50 50 80 65 95 Z" fill="#0f172a" />
                <circle cx="80" cy="65" r="14" fill="#0f172a" />
                <circle cx="100" cy="52" r="15" fill="#0f172a" />
                <circle cx="125" cy="48" r="16" fill="#0f172a" />
                <circle cx="150" cy="52" r="15" fill="#0f172a" />
                <circle cx="170" cy="65" r="14" fill="#0f172a" />

                <!-- Ears -->
                <circle cx="66" cy="120" r="13" fill="#fb923c" />
                <circle cx="174" cy="120" r="13" fill="#fb923c" />

                <!-- Face -->
                <ellipse cx="120" cy="122" rx="54" ry="56" fill="url(#faceTone)" />

                <!-- Eyebrows (One raised in amused confusion) -->
                <path d="M 85 96 Q 98 88 112 94" stroke="#0f172a" stroke-width="4" stroke-linecap="round" fill="none" />
                <path d="M 128 86 Q 142 76 156 86" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round" fill="none" />

                <!-- Big Expressive Eyes -->
                <ellipse cx="98" cy="106" rx="10" ry="8" fill="#ffffff" />
                <ellipse cx="142" cy="104" rx="11" ry="9" fill="#ffffff" />
                <circle cx="99" cy="106" r="4.5" fill="#020617" />
                <circle cx="141" cy="104" r="5" fill="#020617" />
                <circle cx="101" cy="104" r="1.5" fill="#ffffff" />
                <circle cx="143" cy="102" r="1.5" fill="#ffffff" />

                <!-- Nose -->
                <path d="M 118 106 Q 125 122 116 128 Q 121 132 126 128" stroke="#c2410c" stroke-width="2.5" fill="none" stroke-linecap="round" />

                <!-- Characteristic Moustache -->
                <path d="M 86 136 C 106 129 116 138 120 134 C 124 138 134 129 154 136 C 140 148 100 148 86 136 Z" fill="#0f172a" />

                <!-- Wry Comedic Smile -->
                <path d="M 98 149 Q 120 166 142 149" stroke="#7c2d12" stroke-width="3" fill="none" stroke-linecap="round" />
            </g>
        </svg>
        `;
    }

    // Contextual KTU Exam Mode notification
    showKtuToast(status = 'near_pass') {
        const toast = document.getElementById('ktuToast');
        if (!toast) return;

        if (status === 'near_pass') {
            toast.innerHTML = `
                <div class="ktu-toast-content pass">
                    <span class="ktu-icon">📝</span>
                    <div>
                        <div class="ktu-title">KTU SEMESTER EXAM</div>
                        <div class="ktu-msg">“Almost pass aayi… result varatte!”</div>
                    </div>
                </div>
            `;
        } else if (status === 'supply') {
            sound.playSadTrombone();
            toast.innerHTML = `
                <div class="ktu-toast-content supply">
                    <span class="ktu-icon">❌</span>
                    <div>
                        <div class="ktu-title">RESULT: SUPPLEMENTARY</div>
                        <div class="ktu-msg">“KTU SUPPLY! Next attempt.”</div>
                    </div>
                </div>
            `;
        }

        toast.classList.add('visible');
        if (this._toastTimer) clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => {
            toast.classList.remove('visible');
            this._toastTimer = null;
        }, 3200);
    }
}
