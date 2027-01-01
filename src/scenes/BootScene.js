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

        // Create square particle for blockier effects
        const squareCanvas = document.createElement('canvas');
        squareCanvas.width = 8;
        squareCanvas.height = 8;
        const sqCtx = squareCanvas.getContext('2d');
        sqCtx.fillStyle = '#ffffff';
        sqCtx.fillRect(0, 0, 8, 8);
        this.textures.addCanvas('square-particle', squareCanvas);

        // Font is preloaded in index.html via <link rel="preload">
        // No need to wait here - fallback fonts will work
    }

    create() {
        console.log('[BootScene] create() called');
        // Hide the loading overlay
        const loadingEl = document.querySelector('.loading');
        if (loadingEl) {
            loadingEl.style.display = 'none';
            loadingEl.style.visibility = 'hidden';
        }

        // Initialize global settings
        this.registry.set('volume', 1.0);
        this.registry.set('muted', false);
        this.registry.set('difficulty', 2);

        // Start MenuScene with callback
        console.log('[BootScene] Starting MenuScene...');
        this.scene.start('MenuScene', {}, (err) => {
            if (err) console.error('[BootScene] MenuScene start error:', err);
            else console.log('[BootScene] MenuScene started successfully');
        });
    }
}