import { NEON_COLORS } from '../../../../shared/config/gameConfig.js';
import { GAME_SETTINGS } from '../../../../shared/config/gameConfig.js';
import { Utils } from '../../../../shared/utils/Utils.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class SettingsScene extends Phaser.Scene {
    constructor() {
        super({ key: 'SettingsScene' });
    }

    create() {
        // Create neon background
        const graphics = this.add.graphics();
        graphics.fillStyle(NEON_COLORS.NEON_PURPLE, 1);
        graphics.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
        
        // Back button
        const backButton = Utils.createButton(this, 50, 50, '← Back', () => {
            this.scene.start('MenuScene');
        }, {
            fontSize: '20px',
            backgroundColor: NEON_COLORS.NEON_BLUE,
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 2
        });
        
        // Volume control
        const volume = this.registry.get('volume') || GAME_SETTINGS.DEFAULT_VOLUME;
        const volumeSlider = this.add.dom(this.cameras.main.centerX, 200).createFromCache('slider');
        volumeSlider.setValue(volume);
        
        const volumeText = this.add.text(
            this.cameras.main.centerX, 250, `Volume: ${Math.round(volume * 100)}%`,
            {
                fontSize: '20px',
                fill: NEON_COLORS.NEON_GREEN,
                fontFamily: 'Arial, sans-serif'
            }
        ).setOrigin(0.5);
        
        volumeSlider.on('input', () => {
            const value = volumeSlider.value / 100;
            this.registry.set('volume', value);
            volumeText.setText(`Volume: ${Math.round(value * 100)}%`);
            this.sound.setVolume(value);
        });
        
        // Difficulty settings
        const difficulty = this.registry.get('difficulty') || GAME_SETTINGS.DEFAULT_DIFFICULTY;
        const difficultyOptions = {'Easy': 1, 'Normal': 2, 'Hard': 3}; // Dynamic difficulty adjustments
        
        this.add.text(
            this.cameras.main.centerX, 300, 'Difficulty:',
            {
                fontSize: '20px',
                fill: NEON_COLORS.NEON_YELLOW,
                fontFamily: 'Arial, sans-serif'
            }
        ).setOrigin(0.5);
        
        let currentDifficulty = difficulty;
        Object.keys(difficultyOptions).forEach((key, index) => {
            const button = Utils.createButton(this, this.cameras.main.centerX, 350 + (index * 60), key, () => {
                currentDifficulty = difficultyOptions[key];
                this.registry.set('difficulty', currentDifficulty);
                difficultyText.setText(`Difficulty: ${key}`);
            }, {
                fontSize: '16px',
                backgroundColor: currentDifficulty === difficultyOptions[key] ? NEON_COLORS.NEON_BLUE : NEON_COLORS.NEON_PURPLE,
                stroke: NEON_COLORS.NEON_CYAN,
                strokeThickness: 2
            });
            if (currentDifficulty === difficultyOptions[key]) {
                button.setStyle({ backgroundColor: NEON_COLORS.NEON_BLUE });
            }
        });
        
        const difficultyText = this.add.text(
            this.cameras.main.centerX, 450, `Difficulty: ${difficulty === 1 ? 'Easy' : difficulty === 2 ? 'Normal' : 'Hard'}`,
            {
                fontSize: '16px',
                fill: NEON_COLORS.NEON_PINK,
                fontFamily: 'Arial, sans-serif'
            }
        ).setOrigin(0.5);
        
        // Neon glow effect
        const glow = Utils.createGlowEffect(this, this.cameras.main.centerX, 300, 100, NEON_COLORS.NEON_PINK, 0.1);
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