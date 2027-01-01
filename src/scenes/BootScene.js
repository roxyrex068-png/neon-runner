import { NEON_COLORS } from '@shared/config/gameConfig.js';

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
        // Hide the loading overlay
        const loadingEl = document.querySelector('.loading');
        if (loadingEl) {
            loadingEl.style.display = 'none';
            loadingEl.style.visibility = 'hidden';
            loadingEl.style.opacity = '0';
        }

        // Initialize game settings
        this.registry.set('volume', 1.0);
        this.registry.set('score', 0);
        this.registry.set('highScore', 0);

        // Focus canvas for keyboard input
        const canvas = this.game.canvas;
        if (canvas) canvas.focus();

        // Start the menu scene
        this.scene.start('MenuScene');
    }
}
