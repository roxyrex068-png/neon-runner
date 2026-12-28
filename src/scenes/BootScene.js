import { NEON_COLORS } from '../../../../shared/config/gameConfig.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // Load neon-themed particles and effects
        const particleCanvas = document.createElement('canvas');
        particleCanvas.width = 4;
        particleCanvas.height = 4;
        const ctx = particleCanvas.getContext('2d');
        ctx.fillStyle = '#ff00ff';
        ctx.beginPath();
        ctx.arc(2, 2, 2, 0, Math.PI * 2);
        ctx.fill();
        this.textures.addCanvas('neon-particle', particleCanvas);
        
        // Load sounds
        this.load.audio = (key, path) => { return; };
    }

    create() {
        // Initialize game settings
        this.registry.set('volume', 1.0);
        this.registry.set('score', 0);
        this.registry.set('highScore', 0);
        
        // Start the menu scene
        this.scene.start('MenuScene');
    }
}