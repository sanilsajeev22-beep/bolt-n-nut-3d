/**
 * Nut & Bolt - Web Audio API Sound Synthesizer
 * Zero external audio dependencies needed - 100% procedural, high quality cartoon & mechanical sounds.
 */

class SoundEngine {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.masterGain = null;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported', e);
        }
    }

    ensureContext() {
        if (!this.initialized) this.init();
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.45, this.ctx.currentTime);
        }
        return this.muted;
    }

    // Metallic ratchet click when spinning the nut
    playRatchet(pitchMultiplier = 1.0) {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800 * pitchMultiplier, t);
        osc.frequency.exponentialRampToValueAtTime(1600 * pitchMultiplier, t + 0.03);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1400 * pitchMultiplier, t);
        filter.Q.setValueAtTime(8, t);

        gain.gain.setValueAtTime(0.3, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t);
        osc.stop(t + 0.05);
    }

    // High friction squeak / slip
    playSqueak() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1800, t);
        osc.frequency.linearRampToValueAtTime(2400, t + 0.08);
        osc.frequency.linearRampToValueAtTime(900, t + 0.18);

        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t);
        osc.stop(t + 0.22);
    }

    // Cartoon nut fly-off / whoosh
    playNutFly() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        // Pitch drop
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.45);

        gain.gain.setValueAtTime(0.4, t);
        gain.gain.linearRampToValueAtTime(0.001, t + 0.45);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t);
        osc.stop(t + 0.5);

        // Clatter bounce
        setTimeout(() => this.playBounce(), 450);
    }

    // Metallic clatter / bounce
    playBounce() {
        if (this.muted || !this.ctx) return;
        const t = this.ctx.currentTime;
        [0, 0.08, 0.15, 0.21].forEach((delay, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(650 - idx * 80, t + delay);
            gain.gain.setValueAtTime(0.25 / (idx + 1), t + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.06);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t + delay);
            osc.stop(t + delay + 0.07);
        });
    }

    // Oil squirt & pour sound
    playOilSquirt() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        // Squish noise
        const bufferSize = this.ctx.sampleRate * 0.15;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.linearRampToValueAtTime(1400, t + 0.15);
        filter.Q.setValueAtTime(5, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        noise.start(t);

        // Glisten chime
        setTimeout(() => {
            if (!this.ctx || this.muted) return;
            const t2 = this.ctx.currentTime;
            [1200, 1500, 1800, 2200].forEach((freq, i) => {
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, t2 + i * 0.04);
                g.gain.setValueAtTime(0.12, t2 + i * 0.04);
                g.gain.exponentialRampToValueAtTime(0.001, t2 + i * 0.04 + 0.12);
                osc.connect(g);
                g.connect(this.masterGain);
                osc.start(t2 + i * 0.04);
                osc.stop(t2 + i * 0.04 + 0.15);
            });
        }, 120);
    }

    // Comical sad trombone (4-note failure: D, C#, C, B-flat with comical wah-wah vibrato)
    playSadTrombone() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        const notes = [
            { freq: 293.66, dur: 0.28 }, // D4
            { freq: 277.18, dur: 0.28 }, // C#4
            { freq: 261.63, dur: 0.28 }, // C4
            { freq: 233.08, dur: 0.75, vibrato: true } // Bb3 wah-wah
        ];

        let offset = 0;
        notes.forEach((n) => {
            const startT = t + offset;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(n.freq, startT);

            if (n.vibrato) {
                // Pitch bend downwards + wah vibrato
                osc.frequency.linearRampToValueAtTime(n.freq - 15, startT + n.dur);
                const lfo = this.ctx.createOscillator();
                const lfoGain = this.ctx.createGain();
                lfo.frequency.setValueAtTime(6.5, startT);
                lfoGain.gain.setValueAtTime(8, startT);
                lfo.connect(osc.frequency);
                lfo.start(startT);
                lfo.stop(startT + n.dur);
            }

            // Lowpass to give warm brass mute sound
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(800, startT);

            gain.gain.setValueAtTime(0.25, startT);
            gain.gain.exponentialRampToValueAtTime(0.001, startT + n.dur);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain);

            osc.start(startT);
            osc.stop(startT + n.dur);

            offset += n.dur * 0.95;
        });
    }

    // Dramatic cinematic brass sting (used for fake triumph or Spanner preview)
    playDramaticSting() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        const chords = [220, 277.18, 329.63, 440]; // A major triumphant chord
        chords.forEach((freq) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, t);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1200, t);
            filter.frequency.exponentialRampToValueAtTime(400, t + 0.6);

            gain.gain.setValueAtTime(0.18, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain);

            osc.start(t);
            osc.stop(t + 0.85);
        });
    }

    // Cartoon boing
    playBoing() {
        if (this.muted) return;
        this.ensureContext();
        if (!this.ctx) return;

        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, t);
        osc.frequency.exponentialRampToValueAtTime(750, t + 0.25);
        osc.frequency.exponentialRampToValueAtTime(320, t + 0.4);

        gain.gain.setValueAtTime(0.35, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(t);
        osc.stop(t + 0.5);
    }
}

export const sound = new SoundEngine();
