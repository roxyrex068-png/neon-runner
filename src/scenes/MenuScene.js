import { NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    create() {
        this.soundManager = new SoundManager(this);
        
        // Create neon background
        const graphics = this.add.graphics();
        graphics.fillStyle(NEON_COLORS.NEON_PURPLE, 1);
        graphics.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
        
        // Create neon grid effect
        for (let x = 0; x < this.cameras.main.width; x += 50) {
            for (let y = 0; y < this.cameras.main.height; y += 50) {
                graphics.lineStyle(1, NEON_COLORS.NEON_CYAN, 0.3);
                graphics.strokeRect(x, y, 50, 50);
            }
        }
        
        // Title
        const title = this.add.text(
            this.cameras.main.centerX,
            100,
            'NEON RUNNER',
            {
                fontSize: '48px',
                fill: NEON_COLORS.NEON_PINK,
                fontFamily: 'Arial Black, sans-serif',
                stroke: NEON_COLORS.NEON_CYAN,
                strokeThickness: 2
            }
        ).setOrigin(0.5);
        
        // Add pulsing animation to title
        this.tweens.add({
            targets: title,
            scale: 1.1,
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // Start button
        const startButton = Utils.createButton(this, this.cameras.main.centerX, 250, 'START GAME', () => {
            this.soundManager.playMenuSound();
            this.scene.start('GameScene');
        }, {
            fontSize: '24px',
            backgroundColor: NEON_COLORS.NEON_BLUE,
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 2
        });
        
        // Settings button
        const settingsButton = Utils.createButton(this, this.cameras.main.centerX, 320, 'SETTINGS', () => {
            this.soundManager.playMenuSound();
            this.scene.start('SettingsScene');
        }, {
            fontSize: '20px',
            backgroundColor: NEON_COLORS.NEON_PURPLE,
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 2
        });
        
        // High score - load from localStorage
        const highScore = Utils.getHighScore('neon-runner');
        this.registry.set('highScore', highScore);
        this.add.text(
            this.cameras.main.centerX,
            400,
            `High Score: ${Utils.formatScore(highScore)}`,
            {
                fontSize: '20px',
                fill: NEON_COLORS.NEON_GREEN,
                fontFamily: 'Arial, sans-serif'
            }
        ).setOrigin(0.5);
        
        // Instructions
        this.add.text(
            this.cameras.main.centerX,
            450,
            'Press SPACE or TAP to jump',
            {
                fontSize: '16px',
                fill: NEON_COLORS.NEON_YELLOW,
                fontFamily: 'Arial, sans-serif'
            }
        ).setOrigin(0.5);
        
        // Add neon glow effect
        const glow = Utils.createGlowEffect(this, this.cameras.main.centerX, 250, 100, NEON_COLORS.NEON_PINK, 0.1);
        this.tweens.add({
            targets: glow,
            alpha: 0.2,
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }
}
