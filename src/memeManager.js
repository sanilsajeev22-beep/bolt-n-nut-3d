/**
 * Bolt N Nut - Meme Manager & Live Reaction Controller
 * Manages meme selection, per-event cooldowns, video/image lifecycle,
 * and renders directly into the persistent live side panel.
 */

import { MEME_COLLECTION } from './memeConfig.js';

export const MEME_TRIGGERS = [
    { id: 'NUT_FELL', name: '🔩 Nut Fell Into Void' },
    { id: 'OIL_APPLIED', name: '🛢️ Oil Applied' },
    { id: 'SPANNER_CLICKED', name: '🔧 Spanner Clicked' },
    { id: 'PULL_ATTEMPT', name: '💪 Pulling Struggle' }
];

export const MEME_COLLECTIONS = ['Classic Malayalam', 'KTU Exam', 'Engineering Workshop'];

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function sanitizeMediaSrc(src) {
    const trimmed = String(src ?? '').trim();
    if (!trimmed || /^\s*(javascript|vbscript):/i.test(trimmed)) return '';
    return trimmed;
}

export class MemeManager {
    constructor() {
        this.memes = [...MEME_COLLECTION];
        this.loadCustomMemes();

        this.lastTriggeredTime = {
            NUT_FELL: 0,
            OIL_APPLIED: 0,
            SPANNER_CLICKED: 0,
            PULL_ATTEMPT: 0
        };
        this.cooldowns = {
            NUT_FELL: 1200,      // ms
            OIL_APPLIED: 1800,   // ms
            SPANNER_CLICKED: 1500,
            PULL_ATTEMPT: 3000   // ms cooldown for pulling struggle
        };

        this.lastMemeIdByEvent = {};
        this.activeVideoEl = null;
        this.isSoundMuted = false;

        this.init();
    }

    loadCustomMemes() {
        try {
            const raw = localStorage.getItem('bolt_n_nut_custom_memes');
            if (raw) {
                const list = JSON.parse(raw);
                if (Array.isArray(list) && list.length > 0) {
                    this.memes = [...list, ...this.memes];
                }
            }
        } catch (e) {
            console.warn('Could not load custom memes:', e);
        }
    }

    saveCustomMemes() {
        try {
            const custom = this.memes.filter((m) => String(m.id).startsWith('meme_'));
            localStorage.setItem('bolt_n_nut_custom_memes', JSON.stringify(custom));
        } catch (e) {
            console.warn('Could not save custom memes:', e);
        }
    }

    init() {
        // Initialize side panel with a subtle welcome/standby state
        this.renderStandbyCard();
    }

    setMuted(muted) {
        this.isSoundMuted = muted;
        if (this.activeVideoEl) {
            this.activeVideoEl.muted = muted;
        }
    }

    // Trigger an event ("NUT_FELL" | "OIL_APPLIED" | "SPANNER_CLICKED" | "PULL_ATTEMPT")
    triggerEvent(eventName) {
        const now = performance.now();
        const lastTime = this.lastTriggeredTime[eventName] || 0;
        const cooldown = this.cooldowns[eventName] || 1500;

        // Check per-event cooldown
        if (now - lastTime < cooldown) {
            return false;
        }

        // Find matching enabled memes
        const candidates = this.memes.filter(
            (m) => m.enabled && m.triggerEvent === eventName
        );

        if (candidates.length === 0) {
            return false;
        }

        this.lastTriggeredTime[eventName] = now;

        // Pick one using weights, avoiding immediate consecutive duplicate if > 1 option
        const lastId = this.lastMemeIdByEvent[eventName];
        let pool = candidates;
        if (candidates.length > 1 && lastId) {
            const filtered = candidates.filter((m) => m.id !== lastId);
            if (filtered.length > 0) pool = filtered;
        }

        // Weighted random selection
        const totalWeight = pool.reduce((acc, m) => acc + (m.weight || 1), 0);
        let randomVal = Math.random() * totalWeight;
        let selected = pool[0];

        for (const meme of pool) {
            const w = meme.weight || 1;
            if (randomVal <= w) {
                selected = meme;
                break;
            }
            randomVal -= w;
        }

        this.lastMemeIdByEvent[eventName] = selected.id;
        this.renderToSidePanel(selected);
        return true;
    }

    // Render active meme into persistent side panel
    renderToSidePanel(meme) {
        const panelContainer = document.getElementById('liveMemeFeed');
        if (!panelContainer || !meme) return;

        // Cleanup any currently playing video
        if (this.activeVideoEl) {
            this.activeVideoEl.pause();
            this.activeVideoEl.src = '';
            this.activeVideoEl = null;
        }

        const mediaType = meme.mediaType || meme.type || 'image';
        const mediaSrc = sanitizeMediaSrc(meme.src || meme.dataUrl || meme.url || '');
        const safeId = escapeHtml(String(meme.id || 'meme').replace(/[^a-zA-Z0-9_-]/g, '_'));
        const safeName = escapeHtml(meme.name || 'Reaction');
        const triggerEvent = meme.triggerEvent || meme.trigger || 'NUT_FELL';
        const memeCaption = escapeHtml(meme.caption || meme.captionEn || meme.captionMl || '');
        const captionMl = escapeHtml(meme.captionMl || '');

        const eventBadgeLabels = {
            NUT_FELL: '🔩 NUT FELL INTO VOID',
            OIL_APPLIED: '🛢️ LUBRICANT APPLIED',
            SPANNER_CLICKED: '🔧 SPANNER PAYWALL',
            PULL_ATTEMPT: '💪 TIGHTENING STRUGGLE'
        };
        const badgeLabel = eventBadgeLabels[triggerEvent] || escapeHtml(triggerEvent);

        let mediaHtml = '';
        if (!mediaSrc) {
            mediaHtml = this.generateFallbackIllustration(triggerEvent, safeName);
        } else if (mediaType === 'video') {
            mediaHtml = `
                <video id="panelVideo_${safeId}" src="${escapeHtml(mediaSrc)}" autoplay loop playsinline muted controls class="reaction-video"></video>
            `;
        } else {
            mediaHtml = `
                <img id="panelImg_${safeId}" src="${escapeHtml(mediaSrc)}" alt="${safeName}" class="reaction-image" />
            `;
        }

        // Clean card HTML
        panelContainer.innerHTML = `
            <div class="active-reaction-card animate-feed-entry">
                <div class="reaction-card-header">
                    <span class="event-tag-badge">${badgeLabel}</span>
                    <span class="reaction-time-badge">JUST NOW</span>
                </div>
                
                <div class="reaction-media-container" id="mediaBox_${safeId}">
                    ${mediaHtml}
                </div>

                <div class="reaction-card-body">
                    <div class="reaction-card-title">${safeName}</div>
                    ${captionMl ? `<div class="reaction-card-ml">${captionMl}</div>` : ''}
                    <div class="reaction-card-caption">"${memeCaption}"</div>
                </div>
            </div>
        `;

        if (mediaSrc) {
            if (mediaType === 'image') {
                const img = document.getElementById(`panelImg_${safeId}`);
                if (img) {
                    img.onerror = () => {
                        const box = document.getElementById(`mediaBox_${safeId}`);
                        if (box) {
                            box.innerHTML = this.generateFallbackIllustration(triggerEvent, safeName);
                        }
                    };
                }
            } else if (mediaType === 'video') {
                const vid = document.getElementById(`panelVideo_${safeId}`);
                this.activeVideoEl = vid;
                if (vid) {
                    vid.onerror = () => {
                        const box = document.getElementById(`mediaBox_${safeId}`);
                        if (box) {
                            box.innerHTML = this.generateFallbackIllustration(triggerEvent, safeName);
                        }
                    };
                    vid.play().catch(() => {});
                }
            }
        }
    }

    renderStandbyCard() {
        const panelContainer = document.getElementById('liveMemeFeed');
        if (!panelContainer) return;

        panelContainer.innerHTML = `
            <div class="standby-reaction-card">
                <div class="standby-icon">🔩</div>
                <div class="standby-title">Live Reaction Feed</div>
                <div class="standby-desc">Context-aware Malayalam memes will trigger here as you tighten, loosen, or apply lubricant to the bolt.</div>
            </div>
        `;
    }

    // Professional SVG illustration fallback if media file has not been added yet
    generateFallbackIllustration(triggerEvent, title) {
        let accentColor = '#2563eb';
        let icon = '🔩';

        if (triggerEvent === 'OIL_APPLIED') {
            accentColor = '#d97706';
            icon = '🛢️';
        } else if (triggerEvent === 'SPANNER_CLICKED') {
            accentColor = '#7c3aed';
            icon = '🔧';
        } else if (triggerEvent === 'PULL_ATTEMPT') {
            accentColor = '#059669';
            icon = '💪';
        }

        return `
        <div class="svg-fallback-card" style="background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);">
            <div style="font-size: 38px; margin-bottom: 6px;">${icon}</div>
            <div style="font-size: 11px; font-weight: 800; color: ${accentColor}; text-transform: uppercase; letter-spacing: 0.8px;">${triggerEvent}</div>
            <div style="font-size: 12px; font-weight: 700; color: #1e293b; margin-top: 2px;">${title}</div>
        </div>
        `;
    }

    // Alias for triggerEvent
    triggerMeme(eventName) {
        const aliasMap = {
            fall: 'NUT_FELL',
            nut_fell: 'NUT_FELL',
            oil: 'OIL_APPLIED',
            oil_applied: 'OIL_APPLIED',
            click_spanner: 'SPANNER_CLICKED',
            spanner_clicked: 'SPANNER_CLICKED',
            pull_struggle: 'PULL_ATTEMPT',
            pull_attempt: 'PULL_ATTEMPT'
        };
        const mapped = aliasMap[eventName] || eventName;
        return this.triggerEvent(mapped);
    }

    // Play/display specific meme directly in side panel (e.g. from manager preview)
    playMeme(meme) {
        if (!meme) return;
        this.renderToSidePanel(meme);
    }

    // Update meme entry
    updateMeme(id, updates) {
        const item = this.memes.find((m) => m.id === id);
        if (item) {
            Object.assign(item, updates);
            this.saveCustomMemes();
        }
    }

    // Delete meme entry
    deleteMeme(id) {
        this.memes = this.memes.filter((m) => m.id !== id);
        this.saveCustomMemes();
    }

    // Reset memes to defaults from configuration
    resetToDefaults() {
        localStorage.removeItem('bolt_n_nut_custom_memes');
        this.memes = [...MEME_COLLECTION];
        this.renderStandbyCard();
    }

    // Method to add new meme dynamically
    addMeme(entry) {
        const normalized = {
            id: entry.id || ('meme_' + Date.now()),
            name: entry.name || 'Custom Reaction',
            mediaType: entry.mediaType || entry.type || 'image',
            type: entry.mediaType || entry.type || 'image',
            src: entry.src || entry.dataUrl || '',
            dataUrl: entry.src || entry.dataUrl || '',
            triggerEvent: entry.triggerEvent || entry.trigger || 'NUT_FELL',
            trigger: entry.triggerEvent || entry.trigger || 'NUT_FELL',
            collection: entry.collection || 'Custom Reactions',
            caption: entry.caption || entry.captionEn || entry.captionMl || '',
            captionEn: entry.caption || entry.captionEn || '',
            captionMl: entry.captionMl || '',
            duration: entry.duration || 4,
            enabled: entry.enabled !== false,
            weight: entry.weight || 2
        };
        this.memes.unshift(normalized);
        this.saveCustomMemes();
        return normalized;
    }
}

export const memeMgr = new MemeManager();

