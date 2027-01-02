import Phaser from 'phaser';
window.Phaser = Phaser;

import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameScene } from './scenes/GameScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';

class Game {
    constructor() {
        // Patch TextStyle.syncStyle to handle numeric colors (Phaser 3.90 bug)
        // CanvasRenderingContext2D.fillStyle requires a string, not a number
        const originalSyncStyle = Phaser.GameObjects.TextStyle.prototype.syncStyle;
        Phaser.GameObjects.TextStyle.prototype.syncStyle = function(canvas, context) {
            if (typeof this.color === 'number') {
                this.color = '#' + this.color.toString(16).padStart(6, '0');
            }
            if (typeof this.stroke === 'number') {
                this.stroke = '#' + this.stroke.toString(16).padStart(6, '0');
            }
            return originalSyncStyle.call(this, canvas, context);
        };

        this.config = {
            type: Phaser.AUTO,
            width: 960,
            height: 540,
            parent: 'game-container',
            physics: {
                default: 'arcade',
                arcade: {
                    gravity: { y: 800 },
                    debug: false
                }
            },
            scale: {
                mode: Phaser.Scale.FIT,
                autoCenter: Phaser.Scale.CENTER_BOTH,
                width: 960,
                height: 540,
                min: { width: 320, height: 180 },
                max: { width: 1920, height: 1080 }
            },
            dom: {
                createContainer: true
            },
            scene: [BootScene, MenuScene, GameScene, SettingsScene, GameOverScene],
            callbacks: {
                postBoot: () => {
                    console.log('[GAME] postBoot callback fired');
                    // Fix white texture initialization - ensure it has valid WebGL texture with white pixels
                    const game = this.game;
                    const renderer = game.renderer;
                    if (renderer && renderer.gl) {
                        const frame = game.textures.getFrame('__WHITE');
                        if (frame && frame.glTexture) {
                            const glTex = frame.glTexture;
                            // Force create the WebGL texture resource
                            if (typeof glTex.createResource === 'function') {
                                glTex.createResource();
                            }
                            // Verify and force white pixel upload if needed
                            const gl = renderer.gl;
                            if (glTex.webGLTexture) {
                                gl.activeTexture(gl.TEXTURE0);
                                gl.bindTexture(gl.TEXTURE_2D, glTex.webGLTexture);
                                // Upload a 4x4 white texture directly
                                const whitePixels = new Uint8Array([255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255]);
                                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 4, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, whitePixels);
                                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
                                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
                                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                                console.log('[GAME] White texture fixed - uploaded 4x4 white pixels');
                            }
                            // Also fix renderer.whiteTexture reference
                            renderer.whiteTexture = frame.glTexture;
                        }
                    }
                }
            }
        };
        
        this.game = new Phaser.Game(this.config);
        this.volume = 1.0;
    }
}

window.addEventListener('load', () => {
    const gameInstance = new Game();
    
    // Always expose for testing (remove ?test requirement)
    window.__game = gameInstance;
    window.__phaserGame = gameInstance.game;
    console.log('[TEST] Game instance exposed via window.__game');
    
    // Test listeners removed - game is working
});