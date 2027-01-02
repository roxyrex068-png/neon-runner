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
            this.soundManager.startMusic();
            console.log('[MenuScene] SoundManager created');
        } catch (e) {
            console.error('[MenuScene] SoundManager error:', e);
            throw e;
        }
        console.log('[MenuScene] After SoundManager');
        
        // Request wake lock for mobile
        Utils.requestWakeLock().then(sentinel => { this.wakeLock = sentinel; });
        
        // Apply safe area handling
        const safeInsets = Utils.getSafeAreaInsets();
        this.safeTop = safeInsets.top;
        this.safeBottom = safeInsets.bottom;
        this.safeLeft = safeInsets.left;
        this.safeRight = safeInsets.right;

        // Deep background with gradient
        try {
            const bg = this.add.graphics();
            bg.fillGradientStyle(0x030308, 0x050510, 0x0a0a1a, 0x050510, 1);
            bg.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);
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
        
        // Enhanced parallax city silhouettes (matching GameScene)
        try {
            this.cityLayers = [];
            console.log('[MenuScene] City layers init');
            
            // Layer 0: Distant mountains
            const mountains = this.add.graphics();
            mountains.fillStyle(NEON_COLORS.NEON_PURPLE, 0.1);
            for (let i = 0; i < 6; i++) {
                const x = i * 200;
                const h = 150 + Math.sin(i) * 50;
                const y = this.cameras.main.height - 40 - h;
                mountains.fillTriangle(
                    x, this.cameras.main.height - 40,
                    x + 100, y,
                    x + 200, this.cameras.main.height - 40
                );
            }
            this.cityLayers.push({ graphics: mountains, speed: 0.05 });
            
            // Layer 1-2: City buildings with windows
            for (let layer = 0; layer < 2; layer++) {
                const g = this.add.graphics();
                const alpha = 0.18 - layer * 0.05;
                const color = [NEON_COLORS.NEON_BLUE, NEON_COLORS.NEON_CYAN][layer];
                g.fillStyle(color, alpha);
                for (let i = 0; i < 10; i++) {
                    const x = (i * 160) + (layer * 40);
                    const h = 220 + Math.sin(i + layer) * 60;
                    const y = this.cameras.main.height - 40 - h;
                    g.fillRect(x, y, 120, h);
                    // Neon windows
                    g.fillStyle(NEON_COLORS.NEON_PINK, alpha * 2);
                    for (let wx = 0; wx < 120; wx += 24) {
                        for (let wy = 0; wy < h; wy += 28) {
                            if (Math.random() > 0.25) g.fillRect(x + wx + 6, y + wy + 6, 12, 16);
                        }
                    }
                    g.fillStyle(color, alpha);
                }
                this.cityLayers.push({ graphics: g, speed: 0.15 + layer * 0.1 });
            }
            
            // Layer 3: Neon signs
            const signs = this.add.graphics();
            const signColors = [NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_CYAN, NEON_COLORS.NEON_YELLOW, NEON_COLORS.NEON_GREEN];
            for (let i = 0; i < 8; i++) {
                const x = i * 180 + 50;
                const y = 100 + Math.sin(i) * 80;
                const w = 60 + Math.random() * 40;
                const h = 30 + Math.random() * 20;
                const color = signColors[Math.floor(Math.random() * signColors.length)];
                signs.fillStyle(color, 0.15);
                signs.fillRoundedRect(x, y, w, h, 4);
                signs.lineStyle(2, color, 0.8);
                signs.strokeRoundedRect(x, y, w, h, 4);
                // Pulse animation
                this.tweens.add({
                    targets: { alpha: 0.15 },
                    alpha: 0.4,
                    duration: 1000 + Math.random() * 1000,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut',
                    onUpdate: (tween) => {
                        signs.fillStyle(color, tween.getValue());
                        signs.fillRoundedRect(x, y, w, h, 4);
                    }
                });
            }
            this.cityLayers.push({ graphics: signs, speed: 0.3 });
            
            console.log('[MenuScene] City layers done');
        } catch (e) {
            console.error('[MenuScene] City layers error:', e);
            throw e;
        }
        
        // Floating neon particles (reduced for performance)
        try {
            this.bgParticles = this.add.particles(0, 0, {
                x: { min: 0, max: this.cameras.main.width },
                y: { min: 0, max: this.cameras.main.height },
                lifespan: 12000,
                quantity: 1,
                frequency: 600,
                color: [NEON_COLORS.NEON_CYAN, NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_BLUE, NEON_COLORS.NEON_PURPLE],
                alpha: { start: 0.1, end: 0 },
                scale: { start: 0.25, end: 0 },
                speedX: { min: -10, max: 10 },
                speedY: { min: -5, max: 5 },
                blendMode: 'ADD'
            });
            this.bgParticles.setDepth(1);
            console.log('[MenuScene] Particles done');
        } catch (e) {
            console.error('[MenuScene] Particles error:', e);
            throw e;
        }

        // Title with enhanced neon glow using Utils.createNeonText
        const titleY = 140 + this.safeTop;
        const titleContainer = this.add.container(this.cameras.main.centerX, titleY);
        
        // Use Utils.createNeonText for main title
        const title = Utils.createNeonText(this, 0, 0, 'NEON RUNNER', {
            fontSize: '72px',
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            fillColor: '#ffffff',
            glowColor: NEON_COLORS.NEON_CYAN,
            glowSize: 16,
            strokeColor: NEON_COLORS.NEON_BLUE,
            strokeThickness: 3
        }).setOrigin(0.5);
        titleContainer.add(title);
        
        // Subtitle
        this.add.text(this.cameras.main.centerX, titleY + 70, 'ENDLESS NEON ARCADE', {
            fontSize: '18px',
            fill: NEON_COLORS.NEON_PINK,
            fontFamily: 'Orbitron, Arial, sans-serif',
            letterSpacing: 4
        }).setOrigin(0.5).setAlpha(0.8);

        // High score display with glow
        const highScore = Utils.getHighScore('neon-runner');
        const scoreY = titleY + 110;
        this.highScoreText = Utils.createNeonText(this, this.cameras.main.centerX, scoreY, `BEST: ${Utils.formatScore(highScore)}`, {
            fontSize: '24px',
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            fillColor: NEON_COLORS.NEON_YELLOW,
            glowColor: NEON_COLORS.NEON_YELLOW,
            glowSize: 10,
            strokeColor: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);
        
        // New best indicator (hidden initially)
        this.newBestText = this.add.text(this.cameras.main.centerX, scoreY, '', {
            fontSize: '24px',
            fill: NEON_COLORS.NEON_GREEN,
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5).setVisible(false);

        // Start button - using Utils.createGlowButton
        const startBtn = Utils.createGlowButton(this, this.cameras.main.centerX, 350 + this.safeTop, 'START RUN', () => {
            Utils.hapticFeedback('light');
            this.soundManager.playMenuSound();
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.time.addEvent({ delay: 300, callback: () => this.scene.start('GameScene') });
        }, {
            fontSize: '32px',
            fill: '#000000',
            backgroundColor: NEON_COLORS.NEON_GREEN,
            glowColor: NEON_COLORS.NEON_GREEN,
            strokeColor: NEON_COLORS.NEON_CYAN,
            strokeThickness: 3,
            padding: { left: 40, right: 40, top: 12, bottom: 12 }
        });
        startBtn.setOrigin(0.5);

        // Settings button - using Utils.createGlowButton
        const settingsBtn = Utils.createGlowButton(this, this.cameras.main.centerX, 440 + this.safeTop, 'SETTINGS', () => {
            Utils.hapticFeedback('light');
            this.soundManager.playMenuSound();
            this.scene.start('SettingsScene');
        }, {
            fontSize: '24px',
            fill: '#ffffff',
            backgroundColor: NEON_COLORS.NEON_PURPLE,
            glowColor: NEON_COLORS.NEON_PURPLE,
            strokeColor: NEON_COLORS.NEON_PINK,
            strokeThickness: 2,
            padding: { left: 30, right: 30, top: 10, bottom: 10 }
        });
        settingsBtn.setOrigin(0.5);

        // Controls hint with safe area
        const controlsY = this.cameras.main.height - 60 - this.safeBottom;
        const controlsText = this.add.text(this.cameras.main.centerX, controlsY, 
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
        this.add.text(this.cameras.main.width - 20 - this.safeRight, this.cameras.main.height - 20 - this.safeBottom, 'v1.0', {
            fontSize: '12px',
            fill: NEON_COLORS.NEON_CYAN,
            fontFamily: 'Orbitron, Arial, sans-serif'
        }).setOrigin(1, 1).setAlpha(0.4);

        // Notify parent that Phaser is ready (for loading screen)
        window.parent.postMessage('phaser-ready', '*');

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
        // Update safe insets
        const safeInsets = Utils.getSafeAreaInsets();
        this.safeTop = safeInsets.top;
        this.safeBottom = safeInsets.bottom;
        this.safeLeft = safeInsets.left;
        this.safeRight = safeInsets.right;
        
        if (this.highScoreText) this.highScoreText.setPosition(gameSize.width / 2, 250 + this.safeTop);
        if (this.newBestText) this.newBestText.setPosition(gameSize.width / 2, 250 + this.safeTop);
    }

    shutdown() {
        if (this.wakeLock) {
            Utils.releaseWakeLock(this.wakeLock);
            this.wakeLock = null;
        }
        this.scale.off('resize', this.onResize, this);
    }
}