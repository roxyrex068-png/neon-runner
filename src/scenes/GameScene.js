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
        this.gameSpeed = 150;
        this.jumpHeight = -300;
        this.obstacles = null;
        this.player = null;
        this.ground = null;
        this.gameActive = false;
    }

    create() {
        this.soundManager = new SoundManager(this);

        // Create cursor keys reference once
        this.cursors = this.input.keyboard.createCursorKeys();

        // Background
        this.add.rectangle(0, 0, this.cameras.main.width, this.cameras.main.height, NEON_COLORS.NEON_PURPLE)
            .setOrigin(0).setAlpha(0.15);

        // Ground line
        this.ground = this.add.rectangle(0, 440, this.cameras.main.width * 2, 40, NEON_COLORS.NEON_CYAN)
            .setOrigin(0);
        this.physics.add.existing(this.ground, true);

        // Player
        this.player = this.add.rectangle(100, 400, 32, 32, NEON_COLORS.NEON_GREEN);
        this.physics.add.existing(this.player);
        this.player.body.setCollideWorldBounds(true);
        this.player.body.setGravityY(800);
        this.player.body.allowRotation = false;
        this.player.setVisible(false);

        // Obstacles group
        this.obstacles = this.physics.add.group();
        this.physics.add.collider(this.player, this.ground);
        this.physics.add.collider(this.player, this.obstacles, this.gameOver, null, this);

        // Start game signal (once)
        this.input.keyboard.once('keydown-SPACE', this.startGame, this);
        this.input.once('pointerdown', this.startGame, this);

        // UI
        this.createUI();

        const instruction = this.add.text(
            this.cameras.main.centerX, 300,
            'Press SPACE or TAP to start running!',
            { fontSize: '16px', fill: NEON_COLORS.NEON_YELLOW, fontFamily: 'Arial, sans-serif' }
        ).setOrigin(0.5);

        this.time.addEvent({
            delay: 3000,
            callback: () => {
                this.tweens.add({ targets: instruction, alpha: 0, duration: 1000,
                    onComplete: () => instruction.destroy() });
            }
        });
    }

    startGame() {
        if (!this.gameActive) {
            this.gameActive = true;
            this.player.setVisible(true);
            this.soundManager.playMenuSound();

            this.time.addEvent({ delay: 1000, loop: true, callback: this.spawnObstacle, callbackScope: this });

            this.time.addEvent({
                delay: 100, loop: true,
                callback: () => {
                    this.score += Math.floor(this.gameSpeed / 100);
                    this.updateScore();
                    if (this.score > 0 && this.score % 500 === 0 && this.gameSpeed < 400) {
                        this.gameSpeed += 10;
                    }
                },
                callbackScope: this
            });
        }
    }

    spawnObstacle() {
        const h = Phaser.Math.Between(0, 1) ? 40 : 20;
        const obstacle = this.add.rectangle(
            this.cameras.main.width + 50, 440 - h / 2, 32, h,
            Phaser.Math.Between(0, 1) ? NEON_COLORS.NEON_PINK : NEON_COLORS.NEON_BLUE
        );
        this.physics.add.existing(obstacle);
        obstacle.body.setAllowGravity(false);
        obstacle.body.setVelocityX(-this.gameSpeed);
        this.obstacles.add(obstacle);
    }

    gameOver() {
        Utils.flashScreen(this, NEON_COLORS.NEON_RED, 0.5, 200);
        const highScore = this.registry.get('highScore') || 0;
        if (this.score > highScore) {
            this.registry.set('highScore', this.score);
        }
        this.time.addEvent({
            delay: 300,
            callback: () => {
                this.soundManager.playGameOverSound();
                this.scene.start('GameOverScene', { score: this.score });
            }
        });
    }

    createUI() {
        this.scoreText = this.add.text(20, 20, 'Score: 0', {
            fontSize: '20px', fill: NEON_COLORS.NEON_GREEN, fontFamily: 'Arial Black, sans-serif'
        });

        this.bestScoreText = this.add.text(
            this.cameras.main.width - 20, 20,
            `Best: ${Utils.formatScore(this.registry.get('highScore') || 0)}`,
            { fontSize: '20px', fill: NEON_COLORS.NEON_PINK, fontFamily: 'Arial Black, sans-serif', align: 'right' }
        ).setOrigin(1, 0);
    }

    updateScore() {
        this.scoreText.setText(`Score: ${Utils.formatScore(this.score)}`);
    }

    update(time, delta) {
        if (!this.gameActive) return;
        this.updateScore();

        if ((this.cursors.space.isDown || this.cursors.up.isDown) && this.player.body.touching.down) {
            this.player.setVelocityY(this.jumpHeight);
            this.soundManager.playJumpSound();
        }

        // Clean up off-screen obstacles
        this.obstacles.getChildren().forEach(obstacle => {
            if (obstacle.x < -50) obstacle.destroy();
        });
    }
}
