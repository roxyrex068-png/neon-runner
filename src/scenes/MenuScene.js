import { NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    init() {
        console.log('[MenuScene] init() called');
    }

    create() {
        console.log('[MenuScene] create() called');
        this.createCalled = true;
        console.log('[MenuScene] cameras.main:', this.cameras.main);
        console.log('[MenuScene] cameras.main.width/height:', this.cameras.main.width, this.cameras.main.height);
        // Force camera to update worldView before creating objects (FIT scale mode issue)
        this.cameras.main.preRender();
        try {
            this.soundManager = new SoundManager(this);
            console.log('[MenuScene] SoundManager created');
        } catch (e) {
            console.error('[MenuScene] SoundManager error:', e);
            throw e;
        }
        console.log('[MenuScene] After SoundManager');
        
        // Deep background
        try {
            this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x030308).setOrigin(0);
            console.log('[MenuScene] Background rect added');
        } catch (e) {
            console.error('[MenuScene] Background error:', e);
            throw e;
        }
        
        // Animated neon grid background
        try {
            this.gridGraphics = this.add.graphics();
            this.gridOffset = 0;
            this.time.addEvent({ delay: 50, loop: true, callback: this.drawAnimatedGrid, callbackScope: this });
            console.log('[MenuScene] Grid setup done');
        } catch (e) {
            console.error('[MenuScene] Grid error:', e);
            throw e;
        }
        
        // Parallax city silhouettes
        try {
            this.cityLayers = [];
            console.log('[MenuScene] City layers init');
            for (let i = 0; i < 3; i++) {
                const g = this.add.graphics();
                const color = [NEON_COLORS.NEON_PURPLE, NEON_COLORS.NEON_BLUE, NEON_COLORS.NEON_CYAN][i];
                const alpha = 0.2 - i * 0.05;
                g.fillStyle(color, alpha);
                for (let b = 0; b < 10; b++) {
                    const x = b * 120 + i * 20;
                    const h = 180 + Math.sin(b + i) * 60;
                    g.fillRect(x, this.cameras.main.height - 40 - h, 90, h);
                    // Windows
                    g.fillStyle(NEON_COLORS.NEON_PINK, alpha * 2);
                    for (let wx = 0; wx < 90; wx += 18) {
                        for (let wy = 0; wy < h; wy += 25) {
                            if (Math.random() > 0.4) g.fillRect(x + wx + 4, this.cameras.main.height - 40 - h + wy + 4, 10, 12);
                        }
                    }
                    g.fillStyle(color, alpha);
                }
                this.cityLayers.push({ graphics: g, speed: 0.1 + i * 0.1 });
            }
            console.log('[MenuScene] City layers done');
        } catch (e) {
            console.error('[MenuScene] City layers error:', e);
            throw e;
        }
        
        // Floating neon particles
        try {
            this.bgParticles = this.add.particles(0, 0, {
                x: { min: 0, max: this.cameras.main.width },
                y: { min: 0, max: this.cameras.main.height },
                lifespan: 10000,
                quantity: 1,
                frequency: 400,
                color: [NEON_COLORS.NEON_CYAN, NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_BLUE, NEON_COLORS.NEON_PURPLE],
                alpha: { start: 0.15, end: 0 },
                scale: { start: 0.3, end: 0 },
                speedX: { min: -15, max: 15 },
                speedY: { min: -10, max: 10 },
                blendMode: 'ADD'
            });
            this.bgParticles.setDepth(1);
            console.log('[MenuScene] Particles done');
        } catch (e) {
            console.error('[MenuScene] Particles error:', e);
            throw e;
        }

        // Title with neon glow effect
        const titleContainer = this.add.container(this.cameras.main.centerX, 140);
        
        // Glow layers
        for (let i = 0; i < 4; i++) {
            const glow = this.add.text(0, 0, 'NEON RUNNER', {
                fontSize: '72px',
                fill: NEON_COLORS.NEON_CYAN,
                fontFamily: 'Orbitron, Arial Black, sans-serif',
                stroke: NEON_COLORS.NEON_BLUE,
                strokeThickness: 8 - i * 2
            }).setOrigin(0.5).setAlpha(0.15 - i * 0.03);
            titleContainer.add(glow);
        }
        
        // Main title
        const title = this.add.text(0, 0, 'NEON RUNNER', {
            fontSize: '72px',
            fill: '#ffffff',
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 3
        }).setOrigin(0.5);
        titleContainer.add(title);
        
        // Pulsing glow animation
        this.tweens.add({
            targets: titleContainer.list.slice(0, 4),
            alpha: { from: 0.1, to: 0.4 },
            duration: 1500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // Subtitle
        this.add.text(this.cameras.main.centerX, 210, 'ENDLESS NEON ARCADE', {
            fontSize: '18px',
            fill: NEON_COLORS.NEON_PINK,
            fontFamily: 'Orbitron, Arial, sans-serif',
            letterSpacing: 4
        }).setOrigin(0.5).setAlpha(0.8);

        // High score display
        const highScore = Utils.getHighScore('neon-runner');
        this.highScoreText = this.add.text(this.cameras.main.centerX, 250, `BEST: ${Utils.formatScore(highScore)}`, {
            fontSize: '22px',
            fill: NEON_COLORS.NEON_YELLOW,
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);
        
        // New best indicator (hidden initially)
        this.newBestText = this.add.text(this.cameras.main.centerX, 250, '', {
            fontSize: '22px',
            fill: NEON_COLORS.NEON_GREEN,
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setVisible(false);

        // Start button - prominent
        const startBtn = Utils.createButton(this, this.cameras.main.centerX, 330, 'START RUN', () => {
            this.soundManager.playMenuSound();
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.time.addEvent({ delay: 300, callback: () => this.scene.start('GameScene') });
        }, {
            fontSize: '32px',
            backgroundColor: NEON_COLORS.NEON_GREEN,
            fill: '#000000',
            stroke: NEON_COLORS.NEON_CYAN,
            strokeThickness: 3,
            hoverColor: NEON_COLORS.NEON_LIME,
            padding: { left: 40, right: 40, top: 12, bottom: 12 }
        });
        startBtn.setOrigin(0.5);
        this.addButtonGlow(startBtn, NEON_COLORS.NEON_GREEN);

        // Settings button
        const settingsBtn = Utils.createButton(this, this.cameras.main.centerX, 420, 'SETTINGS', () => {
            this.soundManager.playMenuSound();
            this.scene.start('SettingsScene');
        }, {
            fontSize: '24px',
            backgroundColor: NEON_COLORS.NEON_PURPLE,
            fill: '#ffffff',
            stroke: NEON_COLORS.NEON_PINK,
            strokeThickness: 2,
            hoverColor: NEON_COLORS.NEON_PINK,
            padding: { left: 30, right: 30, top: 10, bottom: 10 }
        });
        settingsBtn.setOrigin(0.5);
        this.addButtonGlow(settingsBtn, NEON_COLORS.NEON_PURPLE);

        // Controls hint
        const controlsText = this.add.text(this.cameras.main.centerX, this.cameras.main.height - 60, 
            'SPACE / TAP / CLICK TO JUMP  •  ESC TO PAUSE', {
            fontSize: '14px',
            fill: NEON_COLORS.NEON_BLUE,
            fontFamily: 'Orbitron, Arial, sans-serif',
            letterSpacing: 1
        }).setOrigin(0.5).setAlpha(0.6);
        
        this.tweens.add({
            targets: controlsText,
            alpha: { from: 0.4, to: 0.8 },
            duration: 2000,
            yoyo: true,
            repeat: -1
        });

        // Version info
        this.add.text(this.cameras.main.width - 20, this.cameras.main.height - 20, 'v1.0', {
            fontSize: '12px',
            fill: NEON_COLORS.NEON_CYAN,
            fontFamily: 'Orbitron, Arial, sans-serif'
        }).setOrigin(1, 1).setAlpha(0.4);

        // Handle resize
        this.scale.on('resize', this.onResize, this);
    }

    drawAnimatedGrid() {
        this.gridOffset += 2;
        this.gridGraphics.clear();
        this.gridGraphics.lineStyle(1, NEON_COLORS.NEON_CYAN, 0.06);
        const spacing = 50;
        for (let x = -this.gridOffset % spacing; x < this.cameras.main.width; x += spacing) {
            this.gridGraphics.lineBetween(x, this.cameras.main.height, x - 300, this.cameras.main.height + 300);
        }
        for (let y = this.cameras.main.height; y < this.cameras.main.height + 300; y += spacing) {
            this.gridGraphics.lineBetween(-300, y, this.cameras.main.width + 300, y - 300);
        }
        
        // Move city layers
        for (const layer of this.cityLayers) {
            layer.graphics.x = -(this.gridOffset * layer.speed) % this.cameras.main.width;
        }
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
        
        // Update glow position on resize
        button.glow = glow;
    }

    onResize(gameSize) {
        if (this.highScoreText) this.highScoreText.setPosition(gameSize.width / 2, 250);
        if (this.newBestText) this.newBestText.setPosition(gameSize.width / 2, 250);
    }

    shutdown() {
        this.scale.off('resize', this.onResize, this);
    }
}