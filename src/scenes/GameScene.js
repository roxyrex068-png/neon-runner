import { NEON_COLORS } from '@shared/config/gameConfig.js';
import { Utils } from '@shared/utils/Utils.js';
import { SoundManager } from '@shared/utils/SoundManager.js';

import Phaser from 'phaser';
window.Phaser = Phaser;
export class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    init() {
        this.score = 0;
        this.combo = 0;
        this.comboTimer = 0;
        this.maxCombo = 0;
        const difficulty = this.registry.get('difficulty') || 2;
        this.gameSpeed = [110, 150, 190][difficulty - 1] || 150;
        this.speedRamp = [5, 10, 20][difficulty - 1] || 10;
        this.jumpHeight = -300;
        this.obstacles = null;
        this.player = null;
        this.ground = null;
        this.gameActive = false;
        this.paused = false;
        this.groundOffset = 0;
        this.bgLayers = [];
        this.deathSlowMo = false;
        this.rippleGraphics = null;
        this.wakeLock = null;
    }

    create() {
        this.soundManager = new SoundManager(this);
        this.soundManager.startMusic();

        // Request wake lock for mobile
        Utils.requestWakeLock().then(sentinel => { this.wakeLock = sentinel; });

        // --- Object Pools ---
        this.obstaclePool = Utils.createPool(this,
            (scene) => {
                const g = scene.add.graphics();
                scene.physics.add.existing(g);
                g.body.setAllowGravity(false);
                g.body.setImmovable(true);
                g.setDepth(5);
                return g;
            },
            (ob, type, x, y, width, height, color, strokeColor) => {
                ob.clear();
                ob.fillStyle(color, 1);
                ob.fillRoundedRect(0, 0, width, height, 4);
                ob.lineStyle(3, strokeColor, 1);
                ob.strokeRoundedRect(0, 0, width, height, 4);
                ob.x = x;
                ob.y = y;
                ob.width = width;
                ob.height = height;
                ob.type = type;
                ob.scored = false;
                ob.setActive(true).setVisible(true);
                ob.body.setVelocityX(-this.gameSpeed);
            },
            20
        );

        this.particlePool = Utils.createPool(this,
            (scene) => scene.add.particles(0, 0, { emitting: false, blendMode: 'ADD' }),
            (emitter, x, y, config) => {
                emitter.setPosition(x, y);
                emitter.setConfig(config);
                emitter.start();
            },
            10
        );

        // --- Layered neon background (enhanced) ---
        this.createBackground();

        // Create cursor keys reference once
        this.cursors = this.input.keyboard.createCursorKeys();

        // Ground with animated neon grid
        this.ground = this.add.rectangle(0, this.cameras.main.height - 40, this.cameras.main.width * 2, 80, 0x0a0a1a).setOrigin(0, 0.5);
        this.ground.setStrokeStyle(3, NEON_COLORS.NEON_CYAN, 0.6);
        this.groundLine = this.add.graphics();
        this.drawGroundLine();

        // Grid lines on ground for speed perception
        this.groundGrid = this.add.graphics();
        this.drawGroundGrid();

        // Player - neon runner character
        this.player = this.createPlayer();
        this.player.x = 150;
        this.player.y = this.cameras.main.height - 80;

        // Obstacles group (using pool)
        this.obstacles = this.add.group();

        // Score UI with glow
        this.scoreText = this.add.text(24, 24, 'SCORE: 0', {
            fontSize: '28px',
            fill: NEON_COLORS.NEON_GREEN,
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: '#000000',
            strokeThickness: 3
        }).setDepth(10).setScrollFactor(0);
        this.addScoreGlow();

        // Combo display
        this.comboText = this.add.text(this.cameras.main.centerX, 60, '', {
            fontSize: '24px',
            fill: NEON_COLORS.NEON_YELLOW,
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(10).setScrollFactor(0).setVisible(false);

        // Difficulty indicator
        const diffNames = ['EASY', 'NORMAL', 'HARD'];
        this.diffText = this.add.text(this.cameras.main.width - 24, 24, diffNames[(this.registry.get('difficulty') || 2) - 1], {
            fontSize: '16px',
            fill: NEON_COLORS.NEON_PINK,
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(1, 0).setDepth(10).setScrollFactor(0);

        // Ripple effect graphics (for death)
        this.rippleGraphics = this.add.graphics().setDepth(50).setScrollFactor(0);

        // Input
        this.input.keyboard.on('keydown-SPACE', this.jump, this);
        this.input.keyboard.on('keydown-UP', this.jump, this);
        this.input.on('pointerdown', this.jump, this);

        // Pause (ESC)
        this.input.keyboard.on('keydown-ESC', this.togglePause, this);

        // Mobile tap zone (lower half)
        this.tapZone = this.add.zone(0, this.cameras.main.height / 2, this.cameras.main.width, this.cameras.main.height / 2)
            .setOrigin(0, 0).setInteractive();
        this.tapZone.on('pointerdown', this.jump, this);

        // Ready/Go countdown
        this.showReadyCountdown();

        // Obstacle spawn timer
        this.spawnTimer = this.time.addEvent({
            delay: 1500,
            loop: true,
            callback: this.spawnObstacle,
            callbackScope: this,
            paused: true
        });

        // Difficulty speed ramp
        this.rampTimer = this.time.addEvent({
            delay: 5000,
            loop: true,
            callback: () => {
                if (!this.paused && this.gameActive) {
                    this.gameSpeed += this.speedRamp;
                }
            },
            callbackScope: this,
            paused: true
        });

        // Combo decay timer
        this.comboDecayTimer = this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: () => this.updateComboDecay(),
            callbackScope: this
        });

        // Game loop
        this.time.addEvent({ delay: 16, loop: true, callback: this.updateGame, callbackScope: this });

        // Handle resize
        this.scale.on('resize', this.onResize, this);
    }

    createBackground() {
        // Deep space base with gradient
        const bg = this.add.graphics();
        bg.fillGradientStyle(0x030308, 0x050510, 0x0a0a1a, 0x050510, 1);
        bg.fillRect(0, 0, this.cameras.main.width, this.cameras.main.height);

        // Layer 0: Starfield (slowest)
        const stars = this.add.graphics();
        stars.fillStyle(0xffffff, 0.6);
        for (let i = 0; i < 100; i++) {
            const x = Math.random() * this.cameras.main.width * 2;
            const y = Math.random() * (this.cameras.main.height - 100);
            const size = Math.random() * 1.5 + 0.5;
            stars.fillCircle(x, y, size);
        }
        this.bgLayers.push({ graphics: stars, speed: 0.05 });

        // Layer 1: Distant mountains/hills
        const mountains = this.add.graphics();
        mountains.fillStyle(NEON_COLORS.NEON_PURPLE, 0.12);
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
        this.bgLayers.push({ graphics: mountains, speed: 0.15 });

        // Layer 2: City silhouettes with neon windows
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
            this.bgLayers.push({ graphics: g, speed: 0.25 + layer * 0.1 });
        }

        // Layer 3: Neon signs/billboards (faster parallax)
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
        this.bgLayers.push({ graphics: signs, speed: 0.4 });

        // Neon grid floor effect (far background)
        this.gridGraphics = this.add.graphics();
        this.drawFarGrid();

        // Floating particles (reduced for performance)
        this.bgParticles = this.add.particles(0, 0, {
            x: { min: 0, max: this.cameras.main.width },
            y: { min: 0, max: this.cameras.main.height - 100 },
            lifespan: 10000,
            quantity: 1,
            frequency: 500,
            color: [NEON_COLORS.NEON_CYAN, NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_BLUE],
            alpha: { start: 0.08, end: 0 },
            scale: { start: 0.4, end: 0 },
            speedX: { min: -8, max: 8 },
            speedY: { min: -3, max: 3 },
            blendMode: 'ADD'
        });
        this.bgParticles.setDepth(1);
    }

    drawFarGrid() {
        this.gridGraphics.clear();
        this.gridGraphics.lineStyle(1, NEON_COLORS.NEON_CYAN, 0.08);
        const spacing = 60;
        for (let x = -this.groundOffset % spacing; x < this.cameras.main.width; x += spacing) {
            this.gridGraphics.lineBetween(x, this.cameras.main.height - 100, x - 200, this.cameras.main.height + 200);
        }
        for (let y = this.cameras.main.height - 100; y < this.cameras.main.height + 200; y += spacing) {
            this.gridGraphics.lineBetween(-200, y, this.cameras.main.width + 200, y - 200);
        }
    }

    drawGroundLine() {
        this.groundLine.clear();
        this.groundLine.lineStyle(4, NEON_COLORS.NEON_CYAN, 0.8);
        this.groundLine.lineBetween(0, this.cameras.main.height - 40, this.cameras.main.width * 2, this.cameras.main.height - 40);
        // Glow line
        this.groundLine.lineStyle(8, NEON_COLORS.NEON_CYAN, 0.15);
        this.groundLine.lineBetween(0, this.cameras.main.height - 40, this.cameras.main.width * 2, this.cameras.main.height - 40);
    }

    drawGroundGrid() {
        this.groundGrid.clear();
        this.groundGrid.lineStyle(2, NEON_COLORS.NEON_CYAN, 0.3);
        const spacing = 40;
        for (let x = -this.groundOffset % spacing; x < this.cameras.main.width * 2; x += spacing) {
            this.groundGrid.lineBetween(x, this.cameras.main.height - 80, x, this.cameras.main.height);
        }
    }

    createPlayer() {
        const container = this.add.container(0, 0);
        
        // Glow aura (behind player)
        this.playerGlow = this.add.graphics();
        this.playerGlow.fillStyle(NEON_COLORS.NEON_CYAN, 0.3);
        this.playerGlow.fillCircle(0, -20, 35);
        this.playerGlow.setDepth(-1);
        
        // Body - sleek neon runner
        const body = this.add.graphics();
        body.fillStyle(NEON_COLORS.NEON_CYAN, 1);
        body.fillRoundedRect(-16, -40, 32, 40, 8);
        body.fillStyle(NEON_COLORS.NEON_BLUE, 1);
        body.fillRoundedRect(-12, -36, 24, 32, 6);
        // Neon accent
        body.lineStyle(3, NEON_COLORS.NEON_PINK, 1);
        body.strokeRoundedRect(-16, -40, 32, 40, 8);
        
        // Head
        const head = this.add.graphics();
        head.fillStyle(NEON_COLORS.NEON_CYAN, 1);
        head.fillCircle(0, -50, 14);
        head.fillStyle(NEON_COLORS.NEON_BLUE, 1);
        head.fillCircle(0, -50, 10);
        // Visor
        head.fillStyle(NEON_COLORS.NEON_PINK, 0.9);
        head.fillEllipse(0, -52, 16, 8);
        
        // Trail effect (initially invisible)
        this.trailParticles = this.add.particles(0, 0, {
            lifespan: 400,
            quantity: 3,
            frequency: 40,
            color: [NEON_COLORS.NEON_CYAN, NEON_COLORS.NEON_BLUE, NEON_COLORS.NEON_PINK],
            alpha: { start: 0.7, end: 0 },
            scale: { start: 0.5, end: 0 },
            speed: { min: 30, max: 80 },
            angle: { min: 170, max: 350 },
            blendMode: 'ADD',
            emitting: false
        });

        // Jump boost particles
        this.jumpParticles = this.add.particles(0, 0, {
            lifespan: 500,
            quantity: 12,
            color: [NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_YELLOW],
            alpha: { start: 0.9, end: 0 },
            scale: { start: 0.6, end: 0 },
            speed: { min: 80, max: 200 },
            angle: { min: 190, max: 350 },
            blendMode: 'ADD',
            emitting: false
        });

        // Land particles
        this.landParticles = this.add.particles(0, 0, {
            lifespan: 300,
            quantity: 8,
            color: NEON_COLORS.NEON_CYAN,
            alpha: { start: 0.8, end: 0 },
            scale: { start: 0.5, end: 0 },
            speed: { min: 50, max: 120 },
            angle: { min: 0, max: 360 },
            blendMode: 'ADD',
            emitting: false
        });

        container.add([this.playerGlow, body, head, this.trailParticles, this.jumpParticles, this.landParticles]);
        container.body = body;
        container.head = head;
        
        // Glow pulse animation
        this.tweens.add({
            targets: this.playerGlow,
            alpha: { from: 0.2, to: 0.4 },
            scale: { from: 1, to: 1.2 },
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        return container;
    }

    addScoreGlow() {
        // Subtle glow behind score
        this.scoreGlow = this.add.graphics();
        this.scoreGlow.fillStyle(NEON_COLORS.NEON_GREEN, 0.1);
        this.scoreGlow.fillRoundedRect(12, 12, 200, 40, 8);
        this.scoreGlow.setDepth(9).setScrollFactor(0);
        this.tweens.add({
            targets: this.scoreGlow,
            alpha: { from: 0.1, to: 0.25 },
            duration: 1500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    showReadyCountdown() {
        this.gameActive = false;
        this.paused = true;
        let count = 3;
        this.countdownText = this.add.text(
            this.cameras.main.centerX,
            this.cameras.main.centerY - 40,
            'READY',
            { fontSize: '64px', fill: NEON_COLORS.NEON_GREEN, fontFamily: 'Orbitron, Arial Black, sans-serif', stroke: '#000000', strokeThickness: 4 }
        ).setOrigin(0.5).setDepth(20).setScrollFactor(0);

        // Pulse animation on countdown
        this.tweens.add({
            targets: this.countdownText,
            scale: { from: 1, to: 1.15 },
            duration: 400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.time.addEvent({
            delay: 800,
            repeat: 3,
            callback: () => {
                if (count > 0) {
                    this.countdownText.setText(count.toString());
                    this.countdownText.setFill([NEON_COLORS.NEON_YELLOW, NEON_COLORS.NEON_ORANGE, NEON_COLORS.NEON_RED][3 - count]);
                    this.cameras.main.shake(80, 0.01);
                    this.soundManager.playCountdownSound();
                    count--;
                } else {
                    this.countdownText.setText('GO!');
                    this.countdownText.setFill(NEON_COLORS.NEON_CYAN);
                    this.cameras.main.shake(150, 0.02);
                    this.soundManager.playGoSound();
                    this.time.addEvent({ delay: 400, callback: () => {
                        this.countdownText.destroy();
                        this.paused = false;
                        this.gameActive = true;
                        this.spawnTimer.paused = false;
                        this.rampTimer.paused = false;
                        this.player.trailParticles.start();
                    }});
                }
            }
        });
    }

    jump() {
        if (!this.gameActive || this.paused || this.player.jumping) return;
        this.player.jumping = true;
        this.player.setVelocityY(this.jumpHeight);
        this.soundManager.playJumpSound();
        
        // Haptic feedback on jump
        Utils.hapticFeedback('light');
        
        // Jump particles
        this.player.jumpParticles.explode(12, this.player.x, this.player.y + 10);
        
        // Screen shake on jump (subtle)
        this.cameras.main.shake(60, 0.006);
        
        // Player squash/stretch animation (pre-jump squash)
        this.tweens.add({
            targets: this.player,
            scaleY: 0.6,
            scaleX: 1.4,
            duration: 60,
            ease: 'Power2',
            onComplete: () => {
                // Stretch in air
                this.tweens.add({
                    targets: this.player,
                    scaleY: 1.2,
                    scaleX: 0.85,
                    duration: 200,
                    ease: 'Power1'
                });
            }
        });

        // Trail burst - stop during jump
        this.player.trailParticles.stop();
        this.time.addEvent({ delay: 300, callback: () => { if (this.player && this.player.active && !this.player.jumping) this.player.trailParticles.start(); }});
    }

    spawnObstacle() {
        if (!this.gameActive || this.paused) return;
        
        // Weighted random: more barriers early, more variety later
        const variety = Math.min(3, 1 + Math.floor(this.score / 500));
        const type = Phaser.Math.Between(0, variety);
        
        // Warning flash before spawn (for harder obstacles)
        const warnTime = type >= 2 ? 400 : 0;
        if (warnTime > 0) {
            // Warning indicator at spawn position
            const warnX = this.cameras.main.width + 20;
            const warnY = this.cameras.main.height - 80;
            const warnGfx = this.add.graphics();
            warnGfx.lineStyle(4, NEON_COLORS.NEON_RED, 1);
            warnGfx.strokeRect(warnX - 30, warnY - 100, 60, 100);
            warnGfx.setDepth(10).setScrollFactor(0);
            
            this.tweens.add({
                targets: warnGfx,
                alpha: { from: 1, to: 0 },
                duration: 100,
                yoyo: true,
                repeat: 3,
                onComplete: () => { warnGfx.destroy(); this.doSpawnObstacle(type); }
            });
            
            // Spawn warning sound
            this.soundManager.playSpawnSound();
        } else {
            this.doSpawnObstacle(type);
        }
    }
    
    doSpawnObstacle(type) {
        if (!this.gameActive || this.paused) return;
        
        // Get from pool
        const obstacleY = this.cameras.main.height - 80;
        let obstacle;
        
        if (type === 0) {
            // Low barrier - jump over
            obstacle = this.obstaclePool.get('barrier', this.cameras.main.width + 50, obstacleY - 40, 50, 40, NEON_COLORS.NEON_RED, NEON_COLORS.NEON_PINK);
        } else if (type === 1) {
            // High block - duck/slide under
            obstacle = this.obstaclePool.get('block', this.cameras.main.width + 40, obstacleY - 60, 40, 60, NEON_COLORS.NEON_ORANGE, NEON_COLORS.NEON_YELLOW);
        } else if (type === 2) {
            // Floating neon ring - jump through center
            obstacle = this.add.graphics();
            obstacle.lineStyle(4, NEON_COLORS.NEON_PURPLE, 1);
            obstacle.strokeCircle(25, 25, 20);
            obstacle.lineStyle(2, NEON_COLORS.NEON_PINK, 0.5);
            obstacle.strokeCircle(25, 25, 22);
            obstacle.x = this.cameras.main.width + 50;
            obstacle.y = obstacleY - 100;
            obstacle.height = 50;
            obstacle.type = 'ring';
            obstacle.gapY = obstacle.y + 25;
            obstacle.width = 50;
            obstacle.scored = false;
            
            // Pulse animation
            this.tweens.add({
                targets: obstacle,
                alpha: { from: 1, to: 0.5 },
                duration: 500,
                yoyo: true,
                repeat: -1
            });
            
            this.physics.add.existing(obstacle);
            obstacle.body.setAllowGravity(false);
            obstacle.body.setVelocityX(-this.gameSpeed);
            obstacle.body.setImmovable(true);
            obstacle.setDepth(5);
            this.obstacles.add(obstacle);
            return;
        } else {
            // Spiked obstacle (type 3) - instant death on any contact
            obstacle = this.obstaclePool.get('spike', this.cameras.main.width + 50, obstacleY - 50, 50, 50, NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_RED);
            // Add spike visual
            const spikeGfx = this.add.graphics();
            spikeGfx.fillStyle(NEON_COLORS.NEON_RED, 1);
            spikeGfx.fillTriangle(25, 0, 50, 50, 0, 50);
            spikeGfx.setPosition(obstacle.x, obstacle.y);
            obstacle.spikeGfx = spikeGfx;
        }
        
        if (obstacle) {
            obstacle.setActive(true).setVisible(true);
            this.obstacles.add(obstacle);
        }
        
        // Clean up off-screen obstacles (handled in updateGame)
    }

    updateGame() {
        if (this.paused || !this.gameActive) return;

        // Death slow-mo effect
        const timeScale = this.deathSlowMo ? 0.15 : 1;
        const dt = 16 * timeScale;

        // Parallax background
        this.groundOffset += this.gameSpeed * 0.016 * timeScale;
        this.ground.x = -this.groundOffset % this.cameras.main.width;
        this.drawGroundLine();
        this.drawGroundGrid();
        
        for (const layer of this.bgLayers) {
            layer.graphics.x = -(this.groundOffset * layer.speed) % this.cameras.main.width;
        }
        this.drawFarGrid();

        // Player physics
        if (this.player.body) {
            const wasJumping = this.player.jumping;
            if (this.player.body.velocity.y > 0 && this.player.y >= this.cameras.main.height - 80) {
                this.player.y = this.cameras.main.height - 80;
                this.player.body.setVelocityY(0);
                this.player.jumping = false;
                this.player.trailParticles.start();
                
                // Land effects only if we were actually jumping
                if (wasJumping) {
                    // Land particles
                    this.player.landParticles.explode(8, this.player.x, this.player.y + 10);
                    
                    // Land haptic + sound
                    this.soundManager.playLandSound();
                    Utils.hapticFeedback('medium');
                    
                    // Land squash
                    this.tweens.add({
                        targets: this.player,
                        scaleY: 0.85,
                        scaleX: 1.15,
                        duration: 60,
                        yoyo: true,
                        ease: 'Power2',
                        onComplete: () => { this.player.scaleY = 1; this.player.scaleX = 1; }
                    });
                }
            }
        }

        // Update obstacles
        this.obstacles.getChildren().forEach(ob => {
            if (ob.active) {
                ob.body.velocity.x = -this.gameSpeed * timeScale;
                
                // Update spike graphic position if exists
                if (ob.spikeGfx) {
                    ob.spikeGfx.x = ob.x;
                    ob.spikeGfx.y = ob.y;
                }
                
                // Collision check
                if (this.checkCollision(ob)) {
                    this.die();
                }

                // Score when passed
                if (!ob.scored && ob.x + (ob.width || 50) < this.player.x) {
                    ob.scored = true;
                    this.addScore(10);
                }

                // Cleanup - return to pool for pooled obstacles
                if (ob.x < -100) {
                    if (ob.type && ob.type !== 'ring') {
                        this.obstaclePool.release(ob);
                        if (ob.spikeGfx) ob.spikeGfx.destroy();
                    } else {
                        ob.destroy();
                    }
                }
            }
        });

        // Death ripple effect update
        if (this.deathSlowMo && this.rippleGraphics) {
            this.updateDeathRipple();
        }

        // Difficulty indicator color pulse
        if (this.diffText) {
            this.diffText.setAlpha(0.7 + Math.sin(this.time.now * 0.003) * 0.3);
        }
    }
    
    updateDeathRipple() {
        this.rippleGraphics.clear();
        const centerX = this.player.x;
        const centerY = this.player.y;
        const time = this.time.now * 0.005;
        
        // Multiple ripple rings
        for (let i = 0; i < 4; i++) {
            const radius = (time * 100 + i * 80) % 400;
            const alpha = 1 - radius / 400;
            this.rippleGraphics.lineStyle(3, NEON_COLORS.NEON_CYAN, alpha * 0.6);
            this.rippleGraphics.strokeCircle(centerX, centerY, radius);
            
            // Inner glow ring
            this.rippleGraphics.lineStyle(6, NEON_COLORS.NEON_PINK, alpha * 0.3);
            this.rippleGraphics.strokeCircle(centerX, centerY, radius * 0.8);
        }
    }

    checkCollision(ob) {
        const px = this.player.x;
        const py = this.player.y;
        const pr = 20; // player radius approx
        
        if (ob.type === 'ring') {
            // Ring - collision if touching the ring outline, safe in center
            const dx = px - (ob.x + 25);
            const dy = py - (ob.y + 25);
            const dist = Math.sqrt(dx * dx + dy * dy);
            return dist > 15 && dist < 25; // Hit the ring
        } else if (ob.type === 'spike') {
            // Spike - precise triangle collision
            const dx = px - (ob.x + 25);
            const dy = py - (ob.y + 25);
            // Triangle pointing up: base at bottom, tip at top
            if (dy < 0) return false; // Above spike (safe)
            const halfWidth = 25 * (1 + dy / 25); // Expands downward
            return Math.abs(dx) < halfWidth;
        } else {
            // AABB collision
            return px + pr > ob.x && px - pr < ob.x + (ob.width || 50) &&
                   py + pr > ob.y && py - pr < ob.y + ob.height;
        }
    }

    addScore(points) {
        // Combo system
        this.combo++;
        this.comboTimer = 2000; // 2 second window
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        
        const multiplier = Math.min(1 + (this.combo - 1) * 0.2, 3); // Max 3x
        const earned = Math.round(points * multiplier);
        this.score += earned;
        this.scoreText.setText(`SCORE: ${this.score}`);
        
        // Show combo UI
        if (this.combo > 1) {
            this.comboText.setText(`COMBO x${this.combo.toFixed(1)}!`);
            this.comboText.setVisible(true);
            this.comboText.setAlpha(1);
            this.comboText.setScale(1);
            this.tweens.add({
                targets: this.comboText,
                scale: { from: 1.5, to: 1 },
                alpha: { from: 1, to: 1 },
                duration: 200,
                ease: 'Back.out'
            });
            // Pulse on high combos
            if (this.combo >= 5) {
                this.tweens.add({
                    targets: this.comboText,
                    scale: { from: 1, to: 1.2 },
                    duration: 200,
                    yoyo: true,
                    repeat: 3,
                    ease: 'Sine.easeInOut'
                });
            }
        }
        
        // Score pop animation
        this.tweens.add({
            targets: this.scoreText,
            scale: { from: 1, to: 1.3 },
            duration: 100,
            yoyo: true,
            ease: 'Power2'
        });
        
        // Score particles
        Utils.createParticles(this, this.scoreText.x + 120, this.scoreText.y + 20, 8, NEON_COLORS.NEON_GREEN, {
            lifespan: 500, speed: { min: 30, max: 100 }, scale: { start: 0.4, end: 0 }, blendMode: 'ADD'
        });
        
        // Haptic feedback on score
        Utils.hapticFeedback('light');
        
        this.soundManager.playScoreSound();
    }
    
    updateComboDecay() {
        if (this.combo > 1) {
            this.comboTimer -= 2000;
            if (this.comboTimer <= 0) {
                // Combo broken
                this.combo = 0;
                this.tweens.add({
                    targets: this.comboText,
                    alpha: 0,
                    scale: 0.5,
                    duration: 300,
                    ease: 'Power2',
                    onComplete: () => this.comboText.setVisible(false)
                });
                this.soundManager.playMenuSound(); // Subtle "combo lost" sound
            }
        }
    }

    togglePause() {
        if (!this.gameActive) return;
        this.paused = !this.paused;

        if (this.paused) {
            this.spawnTimer.paused = true;
            this.rampTimer.paused = true;
            if (this.player.trailParticles) this.player.trailParticles.stop();
            
            this.pauseOverlay = this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x000000, 0.7)
                .setOrigin(0).setDepth(100).setScrollFactor(0);
            this.pauseText = this.add.text(
                this.cameras.main.centerX, this.cameras.main.centerY,
                'PAUSED\nTAP OR PRESS ESC TO RESUME',
                { fontSize: '32px', fill: NEON_COLORS.NEON_YELLOW, fontFamily: 'Orbitron, Arial Black, sans-serif', align: 'center', stroke: '#000000', strokeThickness: 3 }
            ).setOrigin(0.5).setDepth(101).setScrollFactor(0);
            
            this.tweens.add({
                targets: this.pauseText,
                alpha: { from: 1, to: 0.5 },
                duration: 800,
                yoyo: true,
                repeat: -1
            });
        } else {
            this.spawnTimer.paused = false;
            this.rampTimer.paused = false;
            if (this.player.trailParticles) this.player.trailParticles.start();
            if (this.pauseOverlay) this.pauseOverlay.destroy();
            if (this.pauseText) this.pauseText.destroy();
        }
    }

    die() {
        if (!this.gameActive) return;
        this.gameActive = false;
        this.paused = true;
        this.spawnTimer.paused = true;
        this.rampTimer.paused = true;
        
        // Death slow-mo activation
        this.deathSlowMo = true;
        this.time.delayedCall(1200, () => { this.deathSlowMo = false; }, [], this);
        
        // Death effects
        this.cameras.main.shake(500, 0.05);
        this.soundManager.playHitSound();
        
        // Haptic feedback on death
        Utils.hapticFeedback('heavy');
        
        // Explosion particles (enhanced)
        Utils.createParticles(this, this.player.x, this.player.y, 40, NEON_COLORS.NEON_RED, {
            lifespan: 1000, speed: { min: 150, max: 400 }, scale: { start: 1, end: 0 }, blendMode: 'ADD', gravityY: 200
        });
        Utils.createParticles(this, this.player.x, this.player.y, 30, NEON_COLORS.NEON_PINK, {
            lifespan: 800, speed: { min: 80, max: 250 }, scale: { start: 0.6, end: 0 }, blendMode: 'ADD'
        });
        Utils.createParticles(this, this.player.x, this.player.y, 20, NEON_COLORS.NEON_CYAN, {
            lifespan: 600, speed: { min: 50, max: 150 }, scale: { start: 0.4, end: 0 }, blendMode: 'ADD'
        });
        
        // Screen flash (red -> white -> normal)
        Utils.flashScreen(this, NEON_COLORS.NEON_RED, 0.4, 150);
        this.time.delayedCall(150, () => Utils.flashScreen(this, 0xffffff, 0.3, 100));
        
        // Player disintegration with trail
        this.player.trailParticles.stop();
        this.tweens.add({
            targets: this.player,
            alpha: 0,
            scale: 2.5,
            angle: 720,
            duration: 500,
            ease: 'Power3'
        });
        
        // Death ripple effect (handled in updateGame via deathSlowMo)
        
        // Save high score
        const highScore = Utils.getHighScore('neon-runner');
        const isNewHighScore = this.score > highScore;
        if (isNewHighScore) {
            Utils.setHighScore('neon-runner', this.score);
        }

        this.time.addEvent({
            delay: 1000,
            callback: () => {
                this.soundManager.playGameOverSound();
                // Pass maxCombo to GameOverScene
                this.scene.start('GameOverScene', { 
                    score: this.score, 
                    isNewHighScore,
                    maxCombo: this.maxCombo
                });
            }
        });
    }

    onResize(gameSize) {
        if (this.ground) {
            this.ground.width = gameSize.width * 2;
            this.ground.y = gameSize.height - 40;
        }
        if (this.tapZone) {
            this.tapZone.setSize(gameSize.width, gameSize.height / 2);
            this.tapZone.setPosition(0, gameSize.height / 2);
        }
        if (this.scoreText) {
            // Apply safe area inset for notched devices
            const safeTop = Utils.getSafeAreaInsets ? Utils.getSafeAreaInsets().top : 0;
            this.scoreText.setPosition(24 + (Utils.getSafeAreaInsets ? Utils.getSafeAreaInsets().left : 0), 24 + safeTop);
        }
        if (this.scoreGlow) {
            this.scoreGlow.clear();
            this.scoreGlow.fillStyle(NEON_COLORS.NEON_GREEN, 0.1);
            this.scoreGlow.fillRoundedRect(12, 12, 200, 40, 8);
        }
        if (this.comboText) {
            this.comboText.setPosition(this.cameras.main.centerX, 60 + (Utils.getSafeAreaInsets ? Utils.getSafeAreaInsets().top : 0));
        }
        if (this.diffText) {
            const safeRight = Utils.getSafeAreaInsets ? Utils.getSafeAreaInsets().right : 0;
            const safeTop = Utils.getSafeAreaInsets ? Utils.getSafeAreaInsets().top : 0;
            this.diffText.setPosition(gameSize.width - 24 - safeRight, 24 + safeTop);
        }
        // Update background layers width reference
        this.cameras.main.width = gameSize.width;
        this.cameras.main.height = gameSize.height;
    }

    shutdown() {
        if (this.spawnTimer) this.spawnTimer.remove();
        if (this.rampTimer) this.rampTimer.remove();
        if (this.comboDecayTimer) this.comboDecayTimer.remove();
        // Release wake lock
        if (this.wakeLock) {
            Utils.releaseWakeLock(this.wakeLock);
            this.wakeLock = null;
        }
        // Clean up particle pools
        if (this.particlePool) {
            this.particlePool.getAll().forEach(e => e.destroy());
        }
        this.scale.off('resize', this.onResize, this);
    }
}