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
    }

    create() {
        this.soundManager = new SoundManager(this);
        this.soundManager.playGameOverSound();

        // Background matching menu
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x030308).setOrigin(0);
        this.gridGraphics = this.add.graphics();
        this.gridOffset = 0;
        this.time.addEvent({ delay: 50, loop: true, callback: this.drawGrid, callbackScope: this });

        // Death explosion particles
        Utils.createParticles(this, this.cameras.main.centerX, this.cameras.main.centerY, 40, NEON_COLORS.NEON_RED, {
            speed: { min: 100, max: 400 }, lifespan: 1200,
            scale: { start: 0.8, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD'
        });
        Utils.createParticles(this, this.cameras.main.centerX, this.cameras.main.centerY, 25, NEON_COLORS.NEON_PINK, {
            speed: { min: 50, max: 250 }, lifespan: 800,
            scale: { start: 0.5, end: 0 }, alpha: { start: 1, end: 0 }, blendMode: 'ADD'
        });

        // Screen flash
        Utils.flashScreen(this, NEON_COLORS.NEON_RED, 0.4, 300);

        // Game Over text with dramatic styling
        const gameOverText = this.add.text(
            this.cameras.main.centerX, 140, 'RUN ENDED',
            {
                fontSize: '64px',
                fill: '#ffffff',
                fontFamily: 'Orbitron, Arial Black, sans-serif',
                stroke: NEON_COLORS.NEON_RED,
                strokeThickness: 4
            }
        ).setOrigin(0.5);

        // Pulsing red glow
        this.tweens.add({
            targets: gameOverText,
            scale: { from: 1, to: 1.05 },
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        // Score display
        const scoreText = this.add.text(
            this.cameras.main.centerX, 230, `SCORE: ${Utils.formatScore(this.score)}`,
            {
                fontSize: '36px',
                fill: NEON_COLORS.NEON_GREEN,
                fontFamily: 'Orbitron, Arial Black, sans-serif',
                stroke: '#000000',
                strokeThickness: 2
            }
        ).setOrigin(0.5);

        // Score count-up animation
        this.animateScoreCount(0, this.score, 800, scoreText);

        // High score
        const highScore = Utils.getHighScore('neon-runner');
        let newBest = false;
        if (this.score > highScore) {
            Utils.setHighScore('neon-runner', this.score);
            newBest = true;
        }
        const displayBest = Math.max(highScore, this.score);

        const highScoreText = this.add.text(
            this.cameras.main.centerX, 290, `BEST: ${Utils.formatScore(displayBest)}`,
            {
                fontSize: '24px',
                fill: newBest ? NEON_COLORS.NEON_GREEN : NEON_COLORS.NEON_YELLOW,
                fontFamily: 'Orbitron, Arial Black, sans-serif',
                stroke: '#000000',
                strokeThickness: 2
            }
        ).setOrigin(0.5);

        if (newBest) {
            this.add.text(this.cameras.main.centerX, 320, '★ NEW RECORD ★', {
                fontSize: '22px',
                fill: NEON_COLORS.NEON_GREEN,
                fontFamily: 'Orbitron, Arial Black, sans-serif',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0.5);
            this.tweens.add({
                targets: highScoreText,
                alpha: { from: 1, to: 0.4 },
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }

        // Buttons container
        const btnY = newBest ? 380 : 350;

        // Play Again button
        const playBtn = Utils.createButton(this, this.cameras.main.centerX, btnY, 'RUN AGAIN', () => {
            this.soundManager.playMenuSound();
            this.cameras.main.fadeOut(200, 0, 0, 0);
            this.time.addEvent({ delay: 200, callback: () => this.scene.start('GameScene') });
        }, {
            fontSize: '28px',
            backgroundColor: NEON_COLORS.NEON_GREEN,
            fill: '#000000',
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 3,
            hoverColor: NEON_COLORS.NEON_LIME,
            padding: { left: 32, right: 32, top: 12, bottom: 12 }
        });
        playBtn.setOrigin(0.5);
        this.addButtonGlow(playBtn, NEON_COLORS.NEON_GREEN);

        // Menu button
        const menuBtn = Utils.createButton(this, this.cameras.main.centerX, btnY + 90, 'MAIN MENU', () => {
            this.soundManager.playMenuSound();
            this.cameras.main.fadeOut(200, 0, 0, 0);
            this.time.addEvent({ delay: 200, callback: () => this.scene.start('MenuScene') });
        }, {
            fontSize: '24px',
            backgroundColor: NEON_COLORS.NEON_PURPLE,
            fill: '#ffffff',
            stroke: NEON_COLORS.NEON_PINK,
            strokeThickness: 2,
            hoverColor: NEON_COLORS.NEON_PINK,
            padding: { left: 28, right: 28, top: 10, bottom: 10 }
        });
        menuBtn.setOrigin(0.5);
        this.addButtonGlow(menuBtn, NEON_COLORS.NEON_PURPLE);

        // Controls hint
        this.add.text(this.cameras.main.centerX, this.cameras.main.height - 40, 
            'SPACE / TAP / CLICK TO JUMP  •  ESC TO PAUSE', {
            fontSize: '13px',
            fill: NEON_COLORS.NEON_BLUE,
            fontFamily: 'Orbitron, Arial, sans-serif',
            letterSpacing: 1
        }).setOrigin(0.5).setAlpha(0.5);

        // Version
        this.add.text(this.cameras.main.width - 20, this.cameras.main.height - 20, 'v1.0', {
            fontSize: '12px', fill: NEON_COLORS.NEON_CYAN, fontFamily: 'Orbitron, Arial, sans-serif'
        }).setOrigin(1, 1).setAlpha(0.4);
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

    addButtonGlow(button, color) {
        const glow = this.add.graphics();
        glow.fillStyle(color, 0.15);
        glow.fillRoundedRect(button.x - button.width / 2 - 8, button.y - button.height / 2 - 8, button.width + 16, button.height + 16, 12);
        glow.setDepth(button.depth - 1);
        
        this.tweens.add({
            targets: glow,
            alpha: { from: 0.1, to: 0.3 },
            duration: 1200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        button.glow = glow;
    }
}