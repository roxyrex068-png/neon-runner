/**
 * Neon Runner Sound Manager - Synthwave Audio Identity
 * Procedural Web Audio API sounds with distinctive synthwave character.
 * No external audio files - all generated at runtime.
 */
export class SoundManager {
    constructor(scene) {
        this.scene = scene;
        this.audioContext = null;
        this.masterVolume = scene.game.volume || 1.0;
        this.sfxVolume = 1.0;
        this.musicVolume = 0.3;
        this.musicOscillators = [];
        this.musicGainNode = null;
        this.musicPlaying = false;
        this.arpeggioIndex = 0;
        this.arpeggioInterval = null;
        
        // Synthwave note frequencies (C minor pentatonic + blue notes)
        this.notes = {
            C3: 130.81, D3: 146.83, Eb3: 155.56, F3: 174.61, G3: 196.00, Ab3: 207.65, Bb3: 233.08,
            C4: 261.63, D4: 293.66, Eb4: 311.13, F4: 349.23, G4: 392.00, Ab4: 415.30, Bb4: 466.16,
            C5: 523.25, D5: 587.33, Eb5: 622.25, F5: 698.46, G5: 783.99, Ab5: 830.61, Bb5: 932.33,
        };
        
        // Arpeggio patterns for background music
        this.arpeggios = [
            [this.notes.C3, this.notes.Eb3, this.notes.G3, this.notes.Bb3, this.notes.C4, this.notes.Bb3, this.notes.G3, this.notes.Eb3],
            [this.notes.Ab2, this.notes.C3, this.notes.Eb3, this.notes.G3, this.notes.Ab3, this.notes.G3, this.notes.Eb3, this.notes.C3],
            [this.notes.F2, this.notes.Ab2, this.notes.C3, this.notes.Eb3, this.notes.F3, this.notes.Eb3, this.notes.C3, this.notes.Ab2],
            [this.notes.Bb2, this.notes.D3, this.notes.F3, this.notes.Ab3, this.notes.Bb3, this.notes.Ab3, this.notes.F3, this.notes.D3],
        ];
    }

    _ensureAudioContext() {
        if (!this.audioContext) {
            try {
                this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                // Resume on first user interaction (mobile requirement)
                if (this.audioContext.state === 'suspended') {
                    const resume = () => {
                        this.audioContext.resume();
                        document.removeEventListener('pointerdown', resume);
                        document.removeEventListener('keydown', resume);
                    };
                    document.addEventListener('pointerdown', resume, { once: true });
                    document.addEventListener('keydown', resume, { once: true });
                }
            } catch (e) {
                return false;
            }
        }
        return true;
    }

    _createOscillator(frequency, type = 'sawtooth', detune = 0) {
        const osc = this.audioContext.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        osc.detune.setValueAtTime(detune, this.audioContext.currentTime);
        return osc;
    }

    _createGainNode(volume = 1.0) {
        const gain = this.audioContext.createGain();
        gain.gain.setValueAtTime(volume * this.masterVolume, this.audioContext.currentTime);
        return gain;
    }

    // ==================== BACKGROUND MUSIC ====================
    
    startMusic() {
        if (this.musicPlaying || !this._ensureAudioContext()) return;
        
        this.musicGainNode = this.audioContext.createGain();
        this.musicGainNode.gain.setValueAtTime(this.musicVolume * this.masterVolume, this.audioContext.currentTime);
        this.musicGainNode.connect(this.audioContext.destination);
        
        // Bass drone
        const bassOsc = this._createOscillator(this.notes.C2, 'sawtooth');
        const bassGain = this._createGainNode(0.15);
        bassOsc.connect(bassGain);
        bassGain.connect(this.musicGainNode);
        bassOsc.start();
        this.musicOscillators.push(bassOsc, bassGain);
        
        // Sub-bass
        const subOsc = this._createOscillator(this.notes.C1, 'sine');
        const subGain = this._createGainNode(0.08);
        subOsc.connect(subGain);
        subGain.connect(this.musicGainNode);
        subOsc.start();
        this.musicOscillators.push(subOsc, subGain);
        
        // Pad chord (slow attack)
        const padNotes = [this.notes.C3, this.notes.Eb3, this.notes.G3, this.notes.Bb3];
        padNotes.forEach((freq, i) => {
            const osc = this._createOscillator(freq, 'sine', i * 2 - 3);
            const gain = this._createGainNode(0.04);
            osc.connect(gain);
            gain.connect(this.musicGainNode);
            
            const now = this.audioContext.currentTime;
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.04 * this.masterVolume, now + 2 + i * 0.5);
            osc.start();
            this.musicOscillators.push(osc, gain);
        });
        
        // Arpeggio sequence
        this._startArpeggio();
        this.musicPlaying = true;
    }

    _startArpeggio() {
        if (!this._ensureAudioContext()) return;
        
        const playArpNote = (freq, time, duration = 0.15) => {
            const osc = this._createOscillator(freq, 'square');
            const gain = this._createGainNode(0.06);
            osc.connect(gain);
            gain.connect(this.musicGainNode);
            
            gain.gain.setValueAtTime(0, time);
            gain.gain.linearRampToValueAtTime(0.06 * this.masterVolume, time + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
            
            osc.start(time);
            osc.stop(time + duration);
            this.musicOscillators.push(osc, gain);
        };
        
        const scheduleNext = () => {
            if (!this.musicPlaying) return;
            
            const arp = this.arpeggios[this.arpeggioIndex % this.arpeggios.length];
            const note = arp[this.arpeggioIndex % arp.length];
            const now = this.audioContext.currentTime;
            
            // 8th notes at 120 BPM = 250ms per note
            playArpNote(note, now);
            
            this.arpeggioIndex++;
            this.arpeggioInterval = setTimeout(scheduleNext, 250);
        };
        
        scheduleNext();
    }

    stopMusic() {
        this.musicPlaying = false;
        if (this.arpeggioInterval) {
            clearTimeout(this.arpeggioInterval);
            this.arpeggioInterval = null;
        }
        
        const fadeTime = 0.5;
        const now = this.audioContext?.currentTime || 0;
        
        this.musicOscillators.forEach((node, i) => {
            if (i % 2 === 1 && node.gain) { // Gain nodes
                node.gain.cancelScheduledValues(now);
                node.gain.setValueAtTime(node.gain.value, now);
                node.gain.exponentialRampToValueAtTime(0.001, now + fadeTime);
            }
        });
        
        setTimeout(() => {
            this.musicOscillators.forEach(node => {
                try { 
                    if (node.stop) node.stop(); 
                    if (node.disconnect) node.disconnect();
                } catch (e) {}
            });
            this.musicOscillators = [];
            if (this.musicGainNode) {
                this.musicGainNode.disconnect();
                this.musicGainNode = null;
            }
        }, fadeTime * 1000);
    }

    setMusicVolume(volume) {
        this.musicVolume = Math.max(0, Math.min(1, volume));
        if (this.musicGainNode) {
            this.musicGainNode.gain.setValueAtTime(this.musicVolume * this.masterVolume, this.audioContext.currentTime);
        }
    }

    setSfxVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
    }

    setMasterVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
        if (this.musicGainNode) {
            this.musicGainNode.gain.setValueAtTime(this.musicVolume * this.masterVolume, this.audioContext.currentTime);
        }
    }

    // ==================== SFX - SYNTHWAVE IDENTITY ====================
    
    // Jump: Sharp FM-style pluck with pitch bend
    playJumpSound() {
        if (!this._ensureAudioContext()) return;
        
        const osc = this._createOscillator(this.notes.G4, 'square');
        const gain = this._createGainNode(0.25 * this.sfxVolume);
        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2000, this.audioContext.currentTime);
        filter.Q.setValueAtTime(2, this.audioContext.currentTime);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.audioContext.destination);
        
        const now = this.audioContext.currentTime;
        // Pitch bend up
        osc.frequency.setValueAtTime(this.notes.G4, now);
        osc.frequency.exponentialRampToValueAtTime(this.notes.C5, now + 0.08);
        // Quick decay
        gain.gain.setValueAtTime(0.25 * this.sfxVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        
        osc.start(now);
        osc.stop(now + 0.15);
    }

    // Land: Thud with sub-bass impact
    playLandSound() {
        if (!this._ensureAudioContext()) return;
        
        // Main thud
        const osc = this._createOscillator(this.notes.C3, 'sine');
        const gain = this._createGainNode(0.3 * this.sfxVolume);
        osc.connect(gain);
        gain.connect(this.audioContext.destination);
        
        const now = this.audioContext.currentTime;
        osc.frequency.setValueAtTime(this.notes.G3, now);
        osc.frequency.exponentialRampToValueAtTime(this.notes.C2, now + 0.1);
        gain.gain.setValueAtTime(0.3 * this.sfxVolume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        
        osc.start(now);
        osc.stop(now + 0.2);
        
        // Sub impact
        setTimeout(() => {
            if (!this._ensureAudioContext()) return;
            const subOsc = this._createOscillator(this.notes.C1, 'sine');
            const subGain = this._createGainNode(0.2 * this.sfxVolume);
            subOsc.connect(subGain);
            subGain.connect(this.audioContext.destination);
            const t = this.audioContext.currentTime;
            subGain.gain.setValueAtTime(0.2 * this.sfxVolume, t);
            subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            subOsc.start(t);
            subOsc.stop(t + 0.3);
        }, 50);
    }

    // Score: Rising arpeggio chord (major, bright)
    playScoreSound() {
        if (!this._ensureAudioContext()) return;
        
        const chord = [this.notes.Eb4, this.notes.G4, this.notes.Bb4, this.notes.D5];
        const now = this.audioContext.currentTime;
        
        chord.forEach((freq, i) => {
            const osc = this._createOscillator(freq, 'sine');
            const gain = this._createGainNode(0.12 * this.sfxVolume);
            osc.connect(gain);
            gain.connect(this.audioContext.destination);
            
            const delay = i * 0.03;
            gain.gain.setValueAtTime(0, now + delay);
            gain.gain.linearRampToValueAtTime(0.12 * this.sfxVolume, now + delay + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.3);
            
            osc.start(now + delay);
            osc.stop(now + delay + 0.3);
        });
    }

    // Combo: Brighter, more complex chord with delay
    playComboSound(comboLevel = 1) {
        if (!this._ensureAudioContext()) return;
        
        // Higher combos = higher, brighter chords
        const baseNote = this.notes.C4 + comboLevel * 2;
        const chord = [
            baseNote, 
            baseNote * 1.25,  // major 3rd
            baseNote * 1.5,   // perfect 5th
            baseNote * 1.875  // major 7th
        ];
        
        const now = this.audioContext.currentTime;
        chord.forEach((freq, i) => {
            const osc = this._createOscillator(freq, i === 3 ? 'triangle' : 'sine');
            const gain = this._createGainNode(0.1 * this.sfxVolume);
            osc.connect(gain);
            gain.connect(this.audioContext.destination);
            
            const delay = i * 0.02;
            gain.gain.setValueAtTime(0, now + delay);
            gain.gain.linearRampToValueAtTime(0.1 * this.sfxVolume, now + delay + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.4);
            
            osc.start(now + delay);
            osc.stop(now + delay + 0.4);
        });
    }

    // Death: Dissonant cluster descending
    playHitSound() {
        if (!this._ensureAudioContext()) return;
        
        const cluster = [this.notes.F2, this.notes.Gb2, this.notes.G2, this.notes.Ab2];
        const now = this.audioContext.currentTime;
        
        cluster.forEach((freq, i) => {
            const osc = this._createOscillator(freq, 'sawtooth');
            const gain = this._createGainNode(0.15 * this.sfxVolume);
            const filter = this.audioContext.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(800, this.audioContext.currentTime);
            
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.audioContext.destination);
            
            const delay = i * 0.02;
            gain.gain.setValueAtTime(0, now + delay);
            gain.gain.linearRampToValueAtTime(0.15 * this.sfxVolume, now + delay + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.4);
            
            osc.start(now + delay);
            osc.stop(now + delay + 0.4);
        });
        
        // Sub boom
        const subOsc = this._createOscillator(this.notes.C1, 'sine');
        const subGain = this._createGainNode(0.25 * this.sfxVolume);
        subOsc.connect(subGain);
        subGain.connect(this.audioContext.destination);
        subGain.gain.setValueAtTime(0.25 * this.sfxVolume, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        subOsc.start(now);
        subOsc.stop(now + 0.5);
    }

    // Game Over: Dramatic descending sequence
    playGameOverSound() {
        if (!this._ensureAudioContext()) return;
        
        const melody = [
            { note: this.notes.C5, time: 0, dur: 0.3 },
            { note: this.notes.Bb4, time: 0.2, dur: 0.3 },
            { note: this.notes.Ab4, time: 0.4, dur: 0.3 },
            { note: this.notes.G4, time: 0.6, dur: 0.3 },
            { note: this.notes.F4, time: 0.8, dur: 0.3 },
            { note: this.notes.Eb4, time: 1.0, dur: 0.5 },
            { note: this.notes.C3, time: 1.3, dur: 0.8 },
        ];
        
        const now = this.audioContext.currentTime;
        
        melody.forEach(({ note, time, dur }) => {
            const osc = this._createOscillator(note, 'sawtooth');
            const gain = this._createGainNode(0.2 * this.sfxVolume);
            const filter = this.audioContext.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1500, this.audioContext.currentTime);
            
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.audioContext.destination);
            
            gain.gain.setValueAtTime(0, now + time);
            gain.gain.linearRampToValueAtTime(0.2 * this.sfxVolume, now + time + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + time + dur);
            
            osc.start(now + time);
            osc.stop(now + time + dur);
        });
    }

    // Menu navigation: Quick click
    playMenuSound() {
        this._playTone(this.notes.C5, 0.05, 'sine', 0.15 * this.sfxVolume);
    }

    // Obstacle spawn warning: Subtle radar ping
    playSpawnWarning() {
        if (!this._ensureAudioContext()) return;
        
        const osc = this._createOscillator(this.notes.C6, 'sine');
        const gain = this._createGainNode(0.08 * this.sfxVolume);
        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(3000, this.audioContext.currentTime);
        filter.Q.setValueAtTime(10, this.audioContext.currentTime);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.audioContext.destination);
        
        const now = this.audioContext.currentTime;
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.08 * this.sfxVolume, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        
        osc.start(now);
        osc.stop(now + 0.3);
    }

    // Power up / speed boost
    playPowerUpSound() {
        if (!this._ensureAudioContext()) return;
        
        const notes = [this.notes.C4, this.notes.E4, this.notes.G4, this.notes.C5, this.notes.E5];
        const now = this.audioContext.currentTime;
        
        notes.forEach((freq, i) => {
            const osc = this._createOscillator(freq, i < 3 ? 'square' : 'sine');
            const gain = this._createGainNode(0.1 * this.sfxVolume);
            osc.connect(gain);
            gain.connect(this.audioContext.destination);
            
            const delay = i * 0.04;
            gain.gain.setValueAtTime(0, now + delay);
            gain.gain.linearRampToValueAtTime(0.1 * this.sfxVolume, now + delay + 0.01);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.25);
            
            osc.start(now + delay);
            osc.stop(now + delay + 0.25);
        });
    }

    // Legacy simple tone
    _playTone(frequency, duration, type = 'sine', volume = 0.3) {
        if (!this._ensureAudioContext()) return;
        
        try {
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
            
            gainNode.gain.setValueAtTime(volume * this.masterVolume, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
            
            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + duration);
        } catch (e) {}
    }

    destroy() {
        this.stopMusic();
        if (this.audioContext) {
            this.audioContext.close();
            this.audioContext = null;
        }
    }
}