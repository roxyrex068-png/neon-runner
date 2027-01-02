import { NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    init(data) {
        this.score = data.score || 0;
        this.isNewHighScore = data.isNewHighScore || false;
        this.maxCombo = data.maxCombo || 0;
    }

    create() {
        this.soundManager = new SoundManager(this);
        this.soundManager.playGameOverSound();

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

        // Death explosion particles (enhanced)
        Utils.createParticles(this, this.cameras.main.centerX, this.cameras.main.centerY, 50, NEON_COLORS.NEON_RED, {
            speed: { min: 150, max: 500 }, lifespan: 1500, gravityY: 200,
            scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD'
        });
        Utils.createParticles(this, this.cameras.main.centerX, this.cameras.main.centerY, 30, NEON_COLORS.NEON_PINK, {
            speed: { min: 80, max: 300 }, lifespan: 1000,
            scale: { start: 0.6, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD'
        });
        Utils.createParticles(this, this.cameras.main.centerX, this.cameras.main.centerY, 20, NEON_COLORS.NEON_CYAN, {
            speed: { min: 50, max: 200 }, lifespan: 800,
            scale: { start: 0.4, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD'
        });

        // Screen flash
        Utils.flashScreen(this, NEON_COLORS.NEON_RED, 0.5, 300);

        // Game Over text with enhanced neon styling
        const titleY = 130 + this.safeTop;
        const gameOverText = Utils.createNeonText(this, this.cameras.main.centerX, titleY, 'RUN ENDED', {
            fontSize: '64px',
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            fillColor: '#ffffff',
            glowColor: NEON_COLORS.NEON_RED,
            glowSize: 20,
            strokeColor: NEON_COLORS.NEON_PINK,
            strokeThickness: 4
        }).setOrigin(0.5);

        // Score display with glow
        const scoreY = titleY + 90;
        const scoreText = Utils.createNeonText(this, this.cameras.main.centerX, scoreY, `SCORE: ${Utils.formatScore(this.score)}`, {
            fontSize: '38px',
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            fillColor: NEON_COLORS.NEON_GREEN,
            glowColor: NEON_COLORS.NEON_GREEN,
            glowSize: 12,
            strokeColor: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);

        // Score count-up animation
        this.animateScoreCount(0, this.score, 1000, scoreText);

        // High score
        const highScore = Utils.getHighScore('neon-runner');
        let newBest = this.isNewHighScore;
        if (newBest) {
            Utils.setHighScore('neon-runner', this.score);
        }
        const displayBest = Math.max(highScore, this.score);

        const highScoreY = scoreY + 60;
        const highScoreText = Utils.createNeonText(this, this.cameras.main.centerX, highScoreY, `BEST: ${Utils.formatScore(displayBest)}`, {
            fontSize: '26px',
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            fillColor: newBest ? NEON_COLORS.NEON_GREEN : NEON_COLORS.NEON_YELLOW,
            glowColor: newBest ? NEON_COLORS.NEON_GREEN : NEON_COLORS.NEON_YELLOW,
            glowSize: 8,
            strokeColor: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);

        // Max combo display
        if (this.maxCombo > 1) {
            const comboY = highScoreY + 40;
            Utils.createNeonText(this, this.cameras.main.centerX, comboY, `MAX COMBO: x${this.maxCombo.toFixed(1)}`, {
                fontSize: '20px',
                fontFamily: 'Orbitron, Arial Black, sans-serif',
                fillColor: NEON_COLORS.NEON_CYAN,
                glowColor: NEON_COLORS.NEON_CYAN,
                glowSize: 6,
                strokeColor: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5);
        }

        if (newBest) {
            const recordY = highScoreY + (this.maxCombo > 1 ? 60 : 40);
            const recordText = this.add.text(this.cameras.main.centerX, recordY, '★ NEW RECORD ★', {
                fontSize: '24px',
                fill: NEON_COLORS.NEON_GREEN,
                fontFamily: 'Orbitron, Arial Black, sans-serif',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5);
            this.tweens.add({
                targets: recordText,
                alpha: { from: 1, to: 0.3 },
                scale: { from: 1, to: 1.1 },
                duration: 600,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
            this.tweens.add({
                targets: highScoreText,
                alpha: { from: 1, to: 0.4 },
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }

        // Buttons container
        const btnY = (newBest ? 420 : 380) + this.safeTop + (this.maxCombo > 1 ? 20 : 0);

        // Play Again button - using glow button
        const playBtn = Utils.createGlowButton(this, this.cameras.main.centerX, btnY, 'RUN AGAIN', () => {
            Utils.hapticFeedback('light');
            this.soundManager.playMenuSound();
            this.cameras.main.fadeOut(200, 0, 0, 0);
            this.time.addEvent({ delay: 200, callback: () => this.scene.start('GameScene') });
        }, {
            fontSize: '28px',
            fill: '#000000',
            backgroundColor: NEON_COLORS.NEON_GREEN,
            glowColor: NEON_COLORS.NEON_GREEN,
            strokeColor: NEON_COLORS.NEON_CYAN,
            strokeThickness: 3,
            padding: { left: 32, right: 32, top: 12, bottom: 12 }
        });
        playBtn.setOrigin(0.5);

        // Menu button - using glow button
        const menuBtn = Utils.createGlowButton(this, this.cameras.main.centerX, btnY + 90, 'MAIN MENU', () => {
            Utils.hapticFeedback('light');
            this.soundManager.playMenuSound();
            this.cameras.main.fadeOut(200, 0, 0, 0);
            this.time.addEvent({ delay: 200, callback: () => this.scene.start('MenuScene') });
        }, {
            fontSize: '24px',
            fill: '#ffffff',
            backgroundColor: NEON_COLORS.NEON_PURPLE,
            glowColor: NEON_COLORS.NEON_PURPLE,
            strokeColor: NEON_COLORS.NEON_PINK,
            strokeThickness: 2,
            padding: { left: 28, right: 28, top: 10, bottom: 10 }
        });
        menuBtn.setOrigin(0.5);

        // Controls hint with safe area
        this.add.text(this.cameras.main.centerX, this.cameras.main.height - 40 - this.safeBottom, 
            'SPACE / TAP / CLICK TO JUMP  •  ESC TO PAUSE', {
            fontSize: '13px',
            fill: NEON_COLORS.NEON_BLUE,
            fontFamily: 'Orbitron, Arial, sans-serif',
            letterSpacing: 1
        }).setOrigin(0.5).setAlpha(0.5);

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

    animateScoreCount(from, to, duration, textObj) {
        const startTime = this.time.now;
        const animate = () => {
            const elapsed = this.time.now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            const current = Math.floor(from + (to - from) * eased);
            textObj.setText(`SCORE: ${Utils.formatScore(current)}`);
            if (progress < 1) {
                this.time.addEvent({ delay: 16, callback: animate });
            }
        };
        animate();
    }

    shutdown() {
        // Clean up if needed
    }
}