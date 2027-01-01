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
        
        // Create neon explosion effect
        Utils.createParticles(this, this.cameras.main.centerX, this.cameras.main.centerY, 30, NEON_COLORS.NEON_RED, {
            speed: { min: 100, max: 300 },
            lifespan: 1000,
            scale: { start: 0.5, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD'
        });
        
        // Game over text
        const gameOverText = this.add.text(
            this.cameras.main.centerX, 150, 'GAME OVER',
            {
                fontSize: '48px',
                fill: NEON_COLORS.NEON_RED,
                fontFamily: 'Arial Black, sans-serif',
                stroke: NEON_COLORS.NEON_CYAN,
                strokeThickness: 2
            }
        .setOrigin(0.5));
        
        // Add pulsating effect
        this.tweens.add({
            targets: gameOverText,
            scale: 1.2,
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // Score display
        const scoreText = this.add.text(
            this.cameras.main.centerX, 250, `Score: ${Utils.formatScore(this.score)}`,
            {
                fontSize: '24px',
                fill: NEON_COLORS.NEON_GREEN,
                fontFamily: 'Arial Black, sans-serif'
            }
        .setOrigin(0.5));
        
        // High score - save to localStorage
        const highScore = Utils.getHighScore('neon-runner');
        let newHighScore = false;
        if (this.score > highScore) {
            Utils.setHighScore('neon-runner', this.score);
            newHighScore = true;
        }
        const displayBest = Math.max(highScore, this.score);
        const highScoreText = this.add.text(
            this.cameras.main.centerX, 300, `Best: ${Utils.formatScore(displayBest)}`,
            {
                fontSize: '20px',
                fill: NEON_COLORS.NEON_PINK,
                fontFamily: 'Arial, sans-serif'
            }
        .setOrigin(0.5));
        
        // Highlight new high score
        if (newHighScore) {
            highScoreText.setText(`NEW BEST: ${Utils.formatScore(this.score)}`);
            highScoreText.setFill(NEON_COLORS.NEON_YELLOW);
            this.tweens.add({
                targets: highScoreText,
                alpha: 0.3, 
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }
        
        // Play again button
        Utils.createButton(this, this.cameras.main.centerX, 380, 'PLAY AGAIN', () => {
            this.soundManager.playMenuSound();
            this.scene.start('GameScene');
        }, {
            fontSize: '20px',
            backgroundColor: NEON_COLORS.NEON_BLUE,
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 2
        });
        
        // Menu button
        Utils.createButton(this, this.cameras.main.centerX, 440, 'MENU', () => {
            this.soundManager.playMenuSound();
            this.scene.start('MenuScene');
        }, {
            fontSize: '20px',
            backgroundColor: NEON_COLORS.NEON_PURPLE,
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 2
        });
        
        // Add neon glow pulse
        const glow = Utils.createGlowEffect(this, this.cameras.main.centerX, 250, 200, NEON_COLORS.NEON_PINK, 0.1);
        this.tweens.add({
            targets: glow,
            alpha: 0.3,
            duration: 3000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}
