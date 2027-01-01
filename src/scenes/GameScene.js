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
    }

    create() {
        this.soundManager = new SoundManager(this);

        // --- Layered neon background ---
        this.createBackground();

        // Create cursor keys reference once
        this.cursors = this.input.keyboard.createCursorKeys();

        // Ground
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

        // Obstacles group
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

        // Difficulty indicator
        const diffNames = ['EASY', 'NORMAL', 'HARD'];
        this.add.text(this.cameras.main.width - 24, 24, diffNames[(this.registry.get('difficulty') || 2) - 1], {
            fontSize: '16px',
            fill: NEON_COLORS.NEON_PINK,
            fontFamily: 'Orbitron, Arial Black, sans-serif',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(1, 0).setDepth(10).setScrollFactor(0);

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

        // Game loop
        this.time.addEvent({ delay: 16, loop: true, callback: this.updateGame, callbackScope: this });

        // Handle resize
        this.scale.on('resize', this.onResize, this);
    }

    createBackground() {
        // Deep space base
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, 0x050510).setOrigin(0);

        // Parallax layers - distant city silhouettes
        for (let layer = 0; layer < 3; layer++) {
            const g = this.add.graphics();
            const alpha = 0.15 - layer * 0.04;
            const color = [NEON_COLORS.NEON_PURPLE, NEON_COLORS.NEON_BLUE, NEON_COLORS.NEON_CYAN][layer];
            g.fillStyle(color, alpha);
            for (let i = 0; i < 8; i++) {
                const x = (i * 140) + (layer * 30);
                const h = 200 + Math.sin(i + layer) * 80;
                const y = this.cameras.main.height - 40 - h;
                g.fillRect(x, y, 100, h);
                // Neon windows
                g.fillStyle(NEON_COLORS.NEON_PINK, alpha * 1.5);
                for (let wx = 0; wx < 100; wx += 20) {
                    for (let wy = 0; wy < h; wy += 30) {
                        if (Math.random() > 0.3) g.fillRect(x + wx + 5, y + wy + 5, 10, 15);
                    }
                }
                g.fillStyle(color, alpha);
            }
            this.bgLayers.push({ graphics: g, speed: 0.2 + layer * 0.15, color, alpha });
        }

        // Neon grid floor effect (far background)
        this.gridGraphics = this.add.graphics();
        this.drawFarGrid();

        // Floating particles
        this.bgParticles = this.add.particles(0, 0, {
            x: { min: 0, max: this.cameras.main.width },
            y: { min: 0, max: this.cameras.main.height - 100 },
            lifespan: 8000,
            quantity: 1,
            frequency: 300,
            color: [NEON_COLORS.NEON_CYAN, NEON_COLORS.NEON_PINK, NEON_COLORS.NEON_BLUE],
            alpha: { start: 0.1, end: 0 },
            scale: { start: 0.5, end: 0 },
            speedX: { min: -10, max: 10 },
            speedY: { min: -5, max: 5 },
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
            lifespan: 300,
            quantity: 2,
            frequency: 50,
            color: NEON_COLORS.NEON_CYAN,
            alpha: { start: 0.6, end: 0 },
            scale: { start: 0.4, end: 0 },
            speed: { min: 20, max: 60 },
            angle: { min: 180, max: 360 },
            blendMode: 'ADD',
            emitting: false
        });

        // Jump boost particles
        this.jumpParticles = this.add.particles(0, 0, {
            lifespan: 400,
            quantity: 8,
            color: NEON_COLORS.NEON_PINK,
            alpha: { start: 0.8, end: 0 },
            scale: { start: 0.5, end: 0 },
            speed: { min: 50, max: 150 },
            angle: { min: 200, max: 340 },
            blendMode: 'ADD',
            emitting: false
        });

        container.add([body, head, this.trailParticles, this.jumpParticles]);
        container.body = body;
        container.head = head;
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

        this.time.addEvent({
            delay: 800,
            repeat: 3,
            callback: () => {
                if (count > 0) {
                    this.countdownText.setText(count.toString());
                    this.countdownText.setFill([NEON_COLORS.NEON_YELLOW, NEON_COLORS.NEON_ORANGE, NEON_COLORS.NEON_RED][3 - count]);
                    this.cameras.main.shake(80, 0.01);
                    this.soundManager.playMenuSound();
                    count--;
                } else {
                    this.countdownText.setText('GO!');
                    this.countdownText.setFill(NEON_COLORS.NEON_CYAN);
                    this.cameras.main.shake(150, 0.02);
                    this.soundManager.playJumpSound();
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
        
        // Jump particles
        this.player.jumpParticles.explode(8, this.player.x, this.player.y + 10);
        
        // Screen shake on jump (subtle)
        this.cameras.main.shake(50, 0.005);
        
        // Player squash/stretch animation
        this.tweens.add({
            targets: this.player,
            scaleY: 0.7,
            scaleX: 1.3,
            duration: 80,
            yoyo: true,
            ease: 'Power2',
            onComplete: () => { this.player.scaleY = 1; this.player.scaleX = 1; }
        });

        // Trail burst
        this.time.addEvent({ delay: 100, callback: () => { this.player.trailParticles.stop(); }});
        this.time.addEvent({ delay: 200, callback: () => { if (this.player && this.player.active) this.player.trailParticles.start(); }});
    }

    spawnObstacle() {
        if (!this.gameActive || this.paused) return;
        const type = Phaser.Math.Between(0, 2);
        let obstacle;
        const obstacleY = this.cameras.main.height - 80;

        if (type === 0) {
            // Low barrier - jump over
            obstacle = this.add.graphics();
            obstacle.fillStyle(NEON_COLORS.NEON_RED, 1);
            obstacle.fillRoundedRect(0, 0, 50, 40, 4);
            obstacle.lineStyle(3, NEON_COLORS.NEON_PINK, 1);
            obstacle.strokeRoundedRect(0, 0, 50, 40, 4);
            obstacle.x = this.cameras.main.width + 50;
            obstacle.y = obstacleY - 40;
            obstacle.height = 40;
            obstacle.type = 'barrier';
        } else if (type === 1) {
            // High block - slide under (future: add duck mechanic)
            obstacle = this.add.graphics();
            obstacle.fillStyle(NEON_COLORS.NEON_ORANGE, 1);
            obstacle.fillRoundedRect(0, 0, 40, 60, 4);
            obstacle.lineStyle(3, NEON_COLORS.NEON_YELLOW, 1);
            obstacle.strokeRoundedRect(0, 0, 40, 60, 4);
            obstacle.x = this.cameras.main.width + 40;
            obstacle.y = obstacleY - 60;
            obstacle.height = 60;
            obstacle.type = 'block';
        } else {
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
            // Pulse animation
            this.tweens.add({
                targets: obstacle,
                alpha: { from: 1, to: 0.5 },
                duration: 500,
                yoyo: true,
                repeat: -1
            });
        }

        this.physics.add.existing(obstacle);
        obstacle.body.setAllowGravity(false);
        obstacle.body.setVelocityX(-this.gameSpeed);
        obstacle.body.setImmovable(true);
        obstacle.setDepth(5);
        this.obstacles.add(obstacle);

        // Clean up off-screen obstacles
        this.time.addEvent({
            delay: 5000,
            callback: () => { if (obstacle.active) obstacle.destroy(); }
        });
    }

    updateGame() {
        if (this.paused || !this.gameActive) return;

        // Parallax background
        this.groundOffset += this.gameSpeed * 0.016;
        this.ground.x = -this.groundOffset % this.cameras.main.width;
        this.drawGroundLine();
        this.drawGroundGrid();
        
        for (const layer of this.bgLayers) {
            layer.graphics.x = -(this.groundOffset * layer.speed) % this.cameras.main.width;
        }
        this.drawFarGrid();

        // Player physics
        if (this.player.body) {
            if (this.player.body.velocity.y > 0 && this.player.y >= this.cameras.main.height - 80) {
                this.player.y = this.cameras.main.height - 80;
                this.player.body.setVelocityY(0);
                this.player.jumping = false;
                this.player.trailParticles.start();
            }
        }

        // Update obstacles
        this.obstacles.getChildren().forEach(ob => {
            if (ob.active) {
                ob.body.velocity.x = -this.gameSpeed;
                
                // Collision check
                if (this.checkCollision(ob)) {
                    this.die();
                }

                // Score when passed
                if (!ob.scored && ob.x + ob.width < this.player.x) {
                    ob.scored = true;
                    this.addScore(10);
                }

                // Cleanup
                if (ob.x < -100) {
                    ob.destroy();
                }
            }
        });

        // Difficulty indicator color pulse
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
        } else {
            // AABB collision
            return px + pr > ob.x && px - pr < ob.x + (ob.width || 50) &&
                   py + pr > ob.y && py - pr < ob.y + ob.height;
        }
    }

    addScore(points) {
        this.score += points;
        this.scoreText.setText(`SCORE: ${this.score}`);
        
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
        
        this.soundManager.playScoreSound();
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
        
        // Death effects
        this.cameras.main.shake(400, 0.04);
        this.soundManager.playHitSound();
        
        // Explosion particles
        Utils.createParticles(this, this.player.x, this.player.y, 30, NEON_COLORS.NEON_RED, {
            lifespan: 800, speed: { min: 100, max: 300 }, scale: { start: 0.8, end: 0 }, blendMode: 'ADD'
        });
        Utils.createParticles(this, this.player.x, this.player.y, 20, NEON_COLORS.NEON_PINK, {
            lifespan: 600, speed: { min: 50, max: 200 }, scale: { start: 0.5, end: 0 }, blendMode: 'ADD'
        });
        
        // Screen flash
        Utils.flashScreen(this, NEON_COLORS.NEON_RED, 0.3, 200);
        
        // Player disintegration
        this.tweens.add({
            targets: this.player,
            alpha: 0,
            scale: 2,
            duration: 400,
            ease: 'Power2'
        });

        // Save high score
        const highScore = Utils.getHighScore('neon-runner');
        if (this.score > highScore) {
            Utils.setHighScore('neon-runner', this.score);
        }

        this.time.addEvent({
            delay: 800,
            callback: () => {
                this.soundManager.playGameOverSound();
                this.scene.start('GameOverScene', { score: this.score });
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
            this.scoreText.setPosition(24, 24);
        }
        if (this.scoreGlow) {
            this.scoreGlow.clear();
            this.scoreGlow.fillStyle(NEON_COLORS.NEON_GREEN, 0.1);
            this.scoreGlow.fillRoundedRect(12, 12, 200, 40, 8);
        }
    }

    shutdown() {
        if (this.spawnTimer) this.spawnTimer.remove();
        if (this.rampTimer) this.rampTimer.remove();
        this.scale.off('resize', this.onResize, this);
    }
}