import { NEON_COLORS } from '@shared/config/gameConfig.js';
import { GAME_SETTINGS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class SettingsScene extends Phaser.Scene {
    constructor() {
        super({ key: 'SettingsScene' });
    }

    create() {
        // Apply safe area handling
        const safeInsets = Utils.getSafeAreaInsets();
        this.safeTop = safeInsets.top;
        this.safeBottom = safeInsets.bottom;
        this.safeLeft = safeInsets.left;
        this.safeRight = safeInsets.right;

        // Background with gradient (matching menu)
        const bg = this.add.graphics();
        bg.fillGradientStyle(0x030308, 0x050510, 0x0a0a1a, 0x050510, 1);
        bg.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
        this.gridGraphics = this.add.graphics();
        this.gridOffset = 0;
        this.time.addEvent({ delay: 50, loop: true, callback: this.drawGrid, callbackScope: this });

        // Back button - using glow button
        const backBtn = Utils.createGlowButton(this, 60 + this.safeLeft, 50 + this.safeTop, '← BACK', () => {
            Utils.hapticFeedback('light');
            this.scene.start('MenuScene');
        }, {
            fontSize: '20px',
            fill: '#000000',
            backgroundColor: NEON_COLORS.NEON_BLUE,
            glowColor: NEON_COLORS.NEON_BLUE,
            strokeColor: NEON_COLORS.NEON_CYAN,
            strokeThickness: 2,
            padding: { left: 16, right: 16, top: 8, bottom: 8 }
        });
        backBtn.setOrigin(0, 0.5);

        // Title with neon glow
        const titleY = 100 + this.safeTop;
        Utils.createNeonText(this, this.cameras.main.centerX, titleY, 'SETTINGS', {
            fontSize: '48px',
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            fillColor: NEON_COLORS.NEON_CYAN,
            glowColor: NEON_COLORS.NEON_CYAN,
            glowSize: 12,
            strokeColor: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        // --- Sound Volume ---
        const volumeLabelY = 190 + this.safeTop;
        Utils.createNeonText(this, this.cameras.main.centerX, volumeLabelY, 'SOUND VOLUME', {
            fontSize: '24px',
            fontFamily: 'Orbitron, Arial, sans-serif',
            fillColor: NEON_COLORS.NEON_YELLOW,
            glowColor: NEON_COLORS.NEON_YELLOW,
            glowSize: 6,
            strokeColor: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);

        const volume = Utils.getSetting('neon-runner', 'volume', GAME_SETTINGS.DEFAULT_VOLUME);
        this.createVolumeSlider(volume);

        // --- Difficulty ---
        const diffLabelY = 300 + this.safeTop;
        Utils.createNeonText(this, this.cameras.main.centerX, diffLabelY, 'DIFFICULTY', {
            fontSize: '24px',
            fontFamily: 'Orbitron, Arial, sans-serif',
            fillColor: NEON_COLORS.NEON_YELLOW,
            glowColor: NEON_COLORS.NEON_YELLOW,
            glowSize: 6,
            strokeColor: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);

        const difficulty = Utils.getSetting('neon-runner', 'difficulty', 2) || 2;
        this.createDifficultyButtons(difficulty);

        // --- Mute Toggle ---
        const muteLabelY = 420 + this.safeTop;
        Utils.createNeonText(this, this.cameras.main.centerX, muteLabelY, 'MUTE ALL SOUNDS', {
            fontSize: '24px',
            fontFamily: 'Orbitron, Arial, sans-serif',
            fillColor: NEON_COLORS.NEON_YELLOW,
            glowColor: NEON_COLORS.NEON_YELLOW,
            glowSize: 6,
            strokeColor: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);

        const muted = Utils.getSetting('neon-runner', 'muted', false);
        this.createMuteToggle(muted);

        // --- Reset High Score ---
        const resetBtnY = 520 + this.safeTop;
        Utils.createGlowButton(this, this.cameras.main.centerX, resetBtnY, 'RESET HIGH SCORE', () => {
            Utils.hapticFeedback('medium');
            Utils.setHighScore('neon-runner', 0);
            this.scene.restart();
        }, {
            fontSize: '20px',
            fill: '#ffffff',
            backgroundColor: NEON_COLORS.NEON_RED,
            glowColor: NEON_COLORS.NEON_RED,
            strokeColor: NEON_COLORS.NEON_PINK,
            strokeThickness: 2,
            padding: { left: 24, right: 24, top: 10, bottom: 10 }
        }).setOrigin(0.5);

        // Version
        this.add.text(this.cameras.main.width - 20 - this.safeRight, this.cameras.main.height - 20 - this.safeBottom, 'v1.0', {
            fontSize: '12px', fill: NEON_COLORS.NEON_CYAN, fontFamily: 'Orbitron, Arial, sans-serif'
        }).setOrigin(1, 1).setAlpha(0.4);

        // Notify parent that Phaser is ready (for loading screen)
        window.parent.postMessage('phaser-ready', '*');
    }

    drawGrid() {
        this.gridOffset += 1;
        this.gridGraphics.clear();
        this.gridGraphics.lineStyle(1, NEON_COLORS.NEON_CYAN, 0.05);
        const spacing = 50;
        for (let x = -this.gridOffset % spacing; x < this.cameras.main.width; x += spacing) {
            this.gridGraphics.lineBetween(x, this.cameras.main.height, x - 300, this.cameras.main.height + 300);
        }
    }

    createVolumeSlider(initialVolume) {
        const sliderX = this.cameras.main.centerX;
        const sliderY = 240;
        const sliderW = 360;
        const sliderH = 24;

        // Track
        const track = this.add.graphics();
        track.fillStyle(0x1a1a3a, 1);
        track.fillRoundedRect(sliderX - sliderW / 2, sliderY - sliderH / 2, sliderW, sliderH, 12);
        track.lineStyle(2, NEON_COLORS.NEON_BLUE, 0.5);
        track.strokeRoundedRect(sliderX - sliderW / 2, sliderY - sliderH / 2, sliderW, sliderH, 12);

        // Fill
        this.volumeFill = this.add.graphics();
        this.updateVolumeFill(initialVolume, sliderX, sliderY, sliderW, sliderH);

        // Handle
        this.volumeHandle = this.add.circle(
            sliderX - sliderW / 2 + initialVolume * sliderW,
            sliderY,
            16,
            NEON_COLORS.NEON_GREEN
        );
        this.volumeHandle.setStrokeStyle(3, NEON_COLORS.NEON_CYAN);
        this.volumeHandle.setDepth(10);

        // Percentage text
        this.volumeText = this.add.text(sliderX, sliderY + 40, `${Math.round(initialVolume * 100)}%`, {
            fontSize: '20px',
            fill: NEON_COLORS.NEON_GREEN,
            fontFamily: 'Orbitron, Arial Black, sans-serif'
        }).setOrigin(0.5);

        // Interaction
        const trackBounds = new Phaser.Geom.Rectangle(sliderX - sliderW / 2, sliderY - sliderH / 2, sliderW, sliderH);
        const hitArea = this.add.zone(sliderX, sliderY, sliderW, sliderH + 40).setOrigin(0.5).setInteractive({ hitArea: trackBounds, hitAreaCallback: Phaser.Geom.Rectangle.Contains });
        
        hitArea.on('pointerdown', (pointer) => this.onVolumeDrag(pointer, sliderX, sliderY, sliderW));
        hitArea.on('pointermove', (pointer) => { if (pointer.isDown) this.onVolumeDrag(pointer, sliderX, sliderY, sliderW); });
        this.input.on('pointerup', () => { this.draggingVolume = false; });

        // Keyboard control
        this.input.keyboard.on('keydown-LEFT', () => this.adjustVolume(-0.1, sliderX, sliderY, sliderW));
        this.input.keyboard.on('keydown-RIGHT', () => this.adjustVolume(0.1, sliderX, sliderY, sliderW));
    }

    onVolumeDrag(pointer, sliderX, sliderY, sliderW) {
        this.draggingVolume = true;
        const pct = Phaser.Math.Clamp((pointer.x - (sliderX - sliderW / 2)) / sliderW, 0, 1);
        this.setVolume(pct, sliderX, sliderY, sliderW);
        // Haptic on volume change (throttled)
        if (!this.lastVolumeHaptic || this.time.now - this.lastVolumeHaptic > 100) {
            Utils.hapticFeedback('light');
            this.lastVolumeHaptic = this.time.now;
        }
    }

    adjustVolume(delta, sliderX, sliderY, sliderW) {
        const current = Utils.getSetting('neon-runner', 'volume', GAME_SETTINGS.DEFAULT_VOLUME);
        this.setVolume(Phaser.Math.Clamp(current + delta, 0, 1), sliderX, sliderY, sliderW);
        Utils.hapticFeedback('light');
    }

    setVolume(volume, sliderX, sliderY, sliderW) {
        Utils.setSetting('neon-runner', 'volume', volume);
        this.registry.set('volume', volume);
        this.updateVolumeFill(volume, sliderX, sliderY, sliderW);
        this.volumeHandle.x = sliderX - sliderW / 2 + volume * sliderW;
        this.volumeText.setText(`${Math.round(volume * 100)}%`);
    }

    updateVolumeFill(volume, sliderX, sliderY, sliderW) {
        this.volumeFill.clear();
        const fillW = volume * sliderW;
        if (fillW > 0) {
            this.volumeFill.fillStyle(NEON_COLORS.NEON_GREEN, 1);
            this.volumeFill.fillRoundedRect(sliderX - sliderW / 2, sliderY - sliderH / 2, fillW, sliderH, 12);
        }
        // Glow
        this.volumeFill.fillStyle(NEON_COLORS.NEON_GREEN, 0.3);
        this.volumeFill.fillRoundedRect(sliderX - sliderW / 2, sliderY - sliderH / 2, fillW + 4, sliderH + 4, 14);
    }

    createDifficultyButtons(currentDifficulty) {
        const difficulties = [
            { key: 1, label: 'EASY', color: NEON_COLORS.NEON_GREEN, desc: 'Slower speed, gentle ramp' },
            { key: 2, label: 'NORMAL', color: NEON_COLORS.NEON_YELLOW, desc: 'Balanced challenge' },
            { key: 3, label: 'HARD', color: NEON_COLORS.NEON_RED, desc: 'Fast speed, aggressive ramp' }
        ];

        const startX = this.cameras.main.centerX - 180;
        difficulties.forEach((diff, i) => {
            const x = startX + i * 180;
            const y = 350;
            const isSelected = diff.key === currentDifficulty;

            const btn = this.add.graphics();
            btn.fillStyle(isSelected ? diff.color : 0x1a1a3a, 1);
            btn.lineStyle(isSelected ? 3 : 2, isSelected ? NEON_COLORS.NEON_CYAN : NEON_COLORS.NEON_BLUE, isSelected ? 1 : 0.5);
            btn.fillRoundedRect(x - 70, y - 40, 140, 80, 12);
            btn.strokeRoundedRect(x - 70, y - 40, 140, 80, 12);

            const label = this.add.text(x, y - 15, diff.label, {
                fontSize: '20px',
                fill: isSelected ? '#000000' : '#ffffff',
                fontFamily: 'Orbitron, Arial Black, sans-serif'
            }).setOrigin(0.5);

            const desc = this.add.text(x, y + 20, diff.desc, {
                fontSize: '11px',
                fill: isSelected ? '#000000' : NEON_COLORS.NEON_BLUE,
                fontFamily: 'Orbitron, Arial, sans-serif',
                alpha: 0.8
            }).setOrigin(0.5);

            const hitZone = this.add.zone(x, y, 140, 80).setOrigin(0.5).setInteractive();
            hitZone.on('pointerdown', () => this.selectDifficulty(diff.key));
            hitZone.on('pointerover', () => {
                if (diff.key !== currentDifficulty) {
                    btn.clear();
                    btn.fillStyle(diff.color, 0.3);
                    btn.lineStyle(2, diff.color, 0.8);
                    btn.fillRoundedRect(x - 70, y - 40, 140, 80, 12);
                    btn.strokeRoundedRect(x - 70, y - 40, 140, 80, 12);
                }
            });
            hitZone.on('pointerout', () => {
                if (diff.key !== currentDifficulty) {
                    btn.clear();
                    btn.fillStyle(0x1a1a3a, 1);
                    btn.lineStyle(2, NEON_COLORS.NEON_BLUE, 0.5);
                    btn.fillRoundedRect(x - 70, y - 40, 140, 80, 12);
                    btn.strokeRoundedRect(x - 70, y - 40, 140, 80, 12);
                }
            });

            diff.btn = btn;
            diff.label = label;
            diff.desc = desc;
            diff.hitZone = hitZone;
        });

        this.difficultyButtons = difficulties;
    }

    selectDifficulty(key) {
        Utils.setSetting('neon-runner', 'difficulty', key);
        this.registry.set('difficulty', key);
        Utils.hapticFeedback('medium');
        
        // Update visual selection
        this.difficultyButtons.forEach(diff => {
            const isSelected = diff.key === key;
            diff.btn.clear();
            diff.btn.fillStyle(isSelected ? diff.color : 0x1a1a3a, 1);
            diff.btn.lineStyle(isSelected ? 3 : 2, isSelected ? NEON_COLORS.NEON_CYAN : NEON_COLORS.NEON_BLUE, isSelected ? 1 : 0.5);
            diff.btn.fillRoundedRect(diff.hitZone.x - 70, diff.hitZone.y - 40, 140, 80, 12);
            diff.btn.strokeRoundedRect(diff.hitZone.x - 70, diff.hitZone.y - 40, 140, 80, 12);
            diff.label.setFill(isSelected ? '#000000' : '#ffffff');
            diff.desc.setFill(isSelected ? '#000000' : NEON_COLORS.NEON_BLUE);
        });
    }

    createMuteToggle(muted) {
        const x = this.cameras.main.centerX;
        const y = 470;
        const w = 120;
        const h = 50;

        this.muteTrack = this.add.graphics();
        this.drawMuteTrack(muted, x, y, w, h);

        this.muteHandle = this.add.circle(
            muted ? x + w / 2 - 20 : x - w / 2 + 20,
            y,
            20,
            muted ? NEON_COLORS.NEON_RED : NEON_COLORS.NEON_GREEN
        );
        this.muteHandle.setStrokeStyle(3, muted ? NEON_COLORS.NEON_PINK : NEON_COLORS.NEON_CYAN);
        this.muteHandle.setDepth(10);

        this.muteLabel = this.add.text(x, y + 45, muted ? 'MUTED' : 'SOUND ON', {
            fontSize: '18px',
            fill: muted ? NEON_COLORS.NEON_RED : NEON_COLORS.NEON_GREEN,
            fontFamily: 'Orbitron, Arial Black, sans-serif'
        }).setOrigin(0.5);

        const hitZone = this.add.zone(x, y, w, h + 50).setOrigin(0.5).setInteractive();
        hitZone.on('pointerdown', () => this.toggleMute(!muted));
    }

    drawMuteTrack(muted, x, y, w, h) {
        this.muteTrack.clear();
        this.muteTrack.fillStyle(muted ? NEON_COLORS.NEON_RED : NEON_COLORS.NEON_GREEN, 0.3);
        this.muteTrack.fillRoundedRect(x - w / 2, y - h / 2, w, h, 25);
        this.muteTrack.lineStyle(2, muted ? NEON_COLORS.NEON_PINK : NEON_COLORS.NEON_CYAN, 0.8);
        this.muteTrack.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 25);
    }

    toggleMute(muted) {
        Utils.setSetting('neon-runner', 'muted', muted);
        this.registry.set('muted', muted);
        Utils.hapticFeedback('medium');
        this.drawMuteTrack(muted, this.cameras.main.centerX, 470 + this.safeTop, 120, 50);
        this.muteHandle.x = muted ? this.cameras.main.centerX + 60 - 20 : this.cameras.main.centerX - 60 + 20;
        this.muteHandle.setFillStyle(muted ? NEON_COLORS.NEON_RED : NEON_COLORS.NEON_GREEN);
        this.muteHandle.setStrokeStyle(3, muted ? NEON_COLORS.NEON_PINK : NEON_COLORS.NEON_CYAN);
        this.muteLabel.setText(muted ? 'MUTED' : 'SOUND ON');
        this.muteLabel.setFill(muted ? NEON_COLORS.NEON_RED : NEON_COLORS.NEON_GREEN);
    }
}