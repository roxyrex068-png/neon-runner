export class Utils {
    static formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    static formatScore(score) {
        return score.toLocaleString();
    }

    static clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    static randomBetween(min, max) {
        return Math.random() * (max - min) + min;
    }

    static randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    static distance(x1, y1, x2, y2) {
        return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    }

    static normalize(x, y) {
        const length = Math.sqrt(x * x + y * y);
        if (length === 0) return { x: 0, y: 0 };
        return { x: x / length, y: y / length };
    }

    static lerp(start, end, t) {
        return start + (end - start) * t;
    }

    static easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    static easeOutBounce(t) {
        const n1 = 7.5625;
        const d1 = 2.75;

        if (t < 1 / d1) {
            return n1 * t * t;
        } else if (t < 2 / d1) {
            return n1 * (t -= 1.5 / d1) * t + 0.75;
        } else if (t < 2.5 / d1) {
            return n1 * (t -= 2.25 / d1) * t + 0.9375;
        } else {
            return n1 * (t -= 2.625 / d1) * t + 0.984375;
        }
    }

    // ==================== PARTICLE EFFECTS ====================
    
    static createParticles(scene, x, y, count, color, config = {}) {
        const particles = scene.add.particles(0, 0, {
            x: x,
            y: y,
            lifespan: 1000,
            quantity: count,
            color: color,
            alpha: { start: 1, end: 0 },
            scale: { start: 1, end: 0 },
            speed: { min: 50, max: 150 },
            angle: { min: 0, max: 360 },
            ...config
        });
        return particles;
    }

    static createText(scene, x, y, text, config = {}) {
        const defaultConfig = {
            fontSize: '24px',
            fill: '#ffffff',
            fontFamily: 'Arial, sans-serif',
            align: 'center'
        };
        return scene.add.text(x, y, text, { ...defaultConfig, ...config });
    }

    static createButton(scene, x, y, text, callback, config = {}) {
        const bgColor = config.backgroundColor || '#4CAF50';
        const button = scene.add.text(x, y, text, {
            fontSize: '20px',
            fill: '#ffffff',
            padding: { left: 10, right: 10, top: 5, bottom: 5 }
        });
        
        button.setBackgroundColor(bgColor);
        button.setStroke(config.stroke, config.strokeThickness || 0);
        
        button.setInteractive();
        button.on('pointerover', () => {
            button.setBackgroundColor(config.hoverColor || '#45a049');
            if (config.stroke) button.setStroke(config.stroke, config.strokeThickness);
        });
        button.on('pointerout', () => {
            button.setBackgroundColor(bgColor);
            button.setStroke(config.stroke, config.strokeThickness);
        });
        button.on('pointerdown', callback);
        
        return button;
    }

    static createGlowEffect(scene, x, y, radius, color, alpha = 0.3) {
        const graphics = scene.add.graphics();
        graphics.fillStyle(color, alpha);
        graphics.fillCircle(x, y, radius);
        return graphics;
    }

    static flashScreen(scene, color = 0xffffff, alpha = 0.5, duration = 200) {
        const flash = scene.add.graphics();
        flash.fillStyle(color, alpha);
        flash.fillRect(0, 0, scene.cameras.main.width, scene.cameras.main.height);
        
        scene.tweens.add({
            targets: flash,
            alpha: 0,
            duration: duration,
            ease: 'Power2',
            onComplete: () => flash.destroy()
        });
    }

    // ==================== OBJECT POOLING ====================
    
    /**
     * Generic object pool for reusing game objects
     * @param {Phaser.Scene} scene - The scene to create objects in
     * @param {Function} createFn - Function that creates a new object
     * @param {Function} resetFn - Function that resets an object for reuse
     * @param {number} initialSize - Initial pool size
     * @returns {Object} Pool with get/release methods
     */
    static createPool(scene, createFn, resetFn, initialSize = 10) {
        const pool = [];
        const active = new Set();
        
        // Pre-populate
        for (let i = 0; i < initialSize; i++) {
            const obj = createFn(scene);
            obj.setActive(false).setVisible(false);
            pool.push(obj);
        }
        
        return {
            get(...args) {
                let obj = pool.pop();
                if (!obj) {
                    obj = createFn(scene);
                }
                obj.setActive(true).setVisible(true);
                resetFn(obj, ...args);
                active.add(obj);
                return obj;
            },
            
            release(obj) {
                if (active.has(obj)) {
                    obj.setActive(false).setVisible(false);
                    active.delete(obj);
                    pool.push(obj);
                }
            },
            
            releaseAll() {
                active.forEach(obj => {
                    obj.setActive(false).setVisible(false);
                    pool.push(obj);
                });
                active.clear();
            },
            
            getActive() {
                return Array.from(active);
            },
            
            getPoolSize() {
                return pool.length;
            },
            
            destroy() {
                [...pool, ...active].forEach(obj => obj.destroy());
                pool.length = 0;
                active.clear();
            }
        };
    }

    // ==================== HAPTIC FEEDBACK ====================
    
    /**
     * Trigger haptic vibration on supported devices
     * @param {number|number[]} pattern - Vibration pattern in ms (single duration or array)
     */
    static vibrate(pattern = 50) {
        if ('vibrate' in navigator) {
            try {
                navigator.vibrate(pattern);
            } catch (e) {
                // Silently ignore vibration errors
            }
        }
    }
    
    static vibrateLight() { this.vibrate(30); }
    static vibrateMedium() { this.vibrate(60); }
    static vibrateHeavy() { this.vibrate(100); }
    static vibratePattern(pattern) { this.vibrate(pattern); }
    static vibrateSuccess() { this.vibrate([30, 20, 30]); }
    static vibrateError() { this.vibrate([100, 50, 100]); }
    static vibrateWarning() { this.vibrate([50, 30, 50, 30, 50]); }

    // ==================== SAFE AREA / MOBILE ====================
    
    /**
     * Get safe area insets for notched devices
     * @returns {Object} { top, right, bottom, left } in pixels
     */
    static getSafeAreaInsets() {
        const style = getComputedStyle(document.documentElement);
        return {
            top: parseInt(style.getPropertyValue('--sat-top') || 'env(safe-area-inset-top)') || 0,
            right: parseInt(style.getPropertyValue('--sat-right') || 'env(safe-area-inset-right)') || 0,
            bottom: parseInt(style.getPropertyValue('--sat-bottom') || 'env(safe-area-inset-bottom)') || 0,
            left: parseInt(style.getPropertyValue('--sat-left') || 'env(safe-area-inset-left)') || 0
        };
    }
    
    /**
     * Apply safe area padding to a Phaser GameObject
     * @param {Phaser.GameObjects.GameObject} obj - Object to position
     * @param {string} position - 'top', 'bottom', 'left', 'right', 'top-left', etc.
     * @param {number} margin - Additional margin in pixels
     */
    static applySafeArea(obj, position, margin = 0) {
        const insets = this.getSafeAreaInsets();
        const scene = obj.scene;
        const w = scene.cameras.main.width;
        const h = scene.cameras.main.height;
        
        let x = obj.x, y = obj.y;
        
        if (position.includes('left')) x = insets.left + margin;
        if (position.includes('right')) x = w - insets.right - margin;
        if (position.includes('top')) y = insets.top + margin;
        if (position.includes('bottom')) y = h - insets.bottom - margin;
        if (position === 'center') { x = w / 2; y = h / 2; }
        
        obj.setPosition(x, y);
    }
    
    /**
     * Prevent double-tap zoom on mobile
     */
    static preventDoubleTapZoom() {
        let lastTouchEnd = 0;
        document.addEventListener('touchend', (e) => {
            const now = Date.now();
            if (now - lastTouchEnd <= 300) {
                e.preventDefault();
            }
            lastTouchEnd = now;
        }, { passive: false });
    }
    
    /**
     * Request wake lock to prevent screen sleep during gameplay
     * @returns {Promise<WakeLockSentinel|null>}
     */
    static async requestWakeLock() {
        if ('wakeLock' in navigator) {
            try {
                const sentinel = await navigator.wakeLock.request('screen');
                sentinel.addEventListener('release', () => {
                    console.log('[WakeLock] Released');
                });
                return sentinel;
            } catch (e) {
                console.warn('[WakeLock] Failed:', e);
            }
        }
        return null;
    }
    
    /**
     * Register PWA service worker for offline play
     */
    static registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js').catch(() => {
                // SW registration failed, not critical
            });
        }
    }

    // ==================== LOCALSTORAGE PERSISTENCE ====================
    
    static getHighScore(gameKey) {
        try {
            return parseInt(localStorage.getItem(`${gameKey}_highScore`)) || 0;
        } catch (e) {
            return 0;
        }
    }

    static setHighScore(gameKey, score) {
        try {
            localStorage.setItem(`${gameKey}_highScore`, score.toString());
        } catch (e) {
            // Ignore storage errors
        }
    }

    static getSetting(gameKey, settingKey, defaultValue) {
        try {
            const val = localStorage.getItem(`${gameKey}_${settingKey}`);
            return val !== null ? JSON.parse(val) : defaultValue;
        } catch (e) {
            return defaultValue;
        }
    }

    static setSetting(gameKey, settingKey, value) {
        try {
            localStorage.setItem(`${gameKey}_${settingKey}`, JSON.stringify(value));
        } catch (e) {
            // Ignore storage errors
        }
    }
    
    static getAllSettings(gameKey) {
        const prefix = `${gameKey}_`;
        const settings = {};
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(prefix)) {
                    const settingKey = key.slice(prefix.length);
                    settings[settingKey] = JSON.parse(localStorage.getItem(key));
                }
            }
        } catch (e) {}
        return settings;
    }
    
    static clearAllSettings(gameKey) {
        const prefix = `${gameKey}_`;
        const keysToRemove = [];
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(prefix)) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
        } catch (e) {}
    }

    // ==================== VISUAL HELPERS ====================
    
    /**
     * Create a neon glow text with multiple layers
     */
    static createNeonText(scene, x, y, text, config = {}) {
        const {
            fontSize = '48px',
            fontFamily = 'Orbitron, Arial Black, sans-serif',
            baseColor = 0x00ffff,
            glowColor = 0x0066ff,
            glowLayers = 4,
            glowAlpha = 0.15,
            strokeThickness = 3,
            strokeColor = 0x000000
        } = config;
        
        const container = scene.add.container(x, y);
        
        // Glow layers (back to front)
        for (let i = 0; i < glowLayers; i++) {
            const glow = scene.add.text(0, 0, text, {
                fontSize,
                fill: baseColor,
                fontFamily,
                stroke: glowColor,
                strokeThickness: strokeThickness + (glowLayers - i) * 2
            }).setOrigin(0.5).setAlpha(glowAlpha - i * 0.02);
            container.add(glow);
        }
        
        // Main text
        const main = scene.add.text(0, 0, text, {
            fontSize,
            fill: '#ffffff',
            fontFamily,
            stroke: strokeColor,
            strokeThickness
        }).setOrigin(0.5);
        container.add(main);
        
        // Pulse animation on glow layers
        scene.tweens.add({
            targets: container.list.slice(0, glowLayers),
            alpha: { from: glowAlpha * 0.5, to: glowAlpha * 1.5 },
            duration: 2000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        container.mainText = main;
        return container;
    }
    
    /**
     * Create animated button with glow
     */
    static createGlowButton(scene, x, y, text, callback, config = {}) {
        const {
            fontSize = '28px',
            fontFamily = 'Orbitron, Arial Black, sans-serif',
            backgroundColor = 0x00ff88,
            fill = '#000000',
            strokeColor = 0x00ffff,
            strokeThickness = 2,
            hoverColor = 0x88ffaa,
            padding = { left: 30, right: 30, top: 12, bottom: 12 },
            glowColor = 0x00ff88
        } = config;
        
        const btn = scene.add.text(x, y, text, {
            fontSize,
            fill,
            fontFamily,
            padding,
            backgroundColor
        }).setOrigin(0.5).setInteractive();
        
        btn.setStroke(strokeColor, strokeThickness);
        
        // Glow behind button
        const glow = scene.add.graphics();
        glow.fillStyle(glowColor, 0.15);
        glow.fillRoundedRect(
            btn.x - btn.width / 2 - 10, 
            btn.y - btn.height / 2 - 10, 
            btn.width + 20, 
            btn.height + 20, 
            16
        );
        glow.setDepth(btn.depth - 1);
        
        scene.tweens.add({
            targets: glow,
            alpha: { from: 0.1, to: 0.3 },
            duration: 1500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // Hover/tap effects
        btn.on('pointerover', () => {
            btn.setBackgroundColor(hoverColor);
            scene.tweens.add({ targets: btn, scale: 1.05, duration: 100, ease: 'Power2' });
        });
        
        btn.on('pointerout', () => {
            btn.setBackgroundColor(backgroundColor);
            scene.tweens.add({ targets: btn, scale: 1, duration: 100, ease: 'Power2' });
        });
        
        btn.on('pointerdown', () => {
            scene.tweens.add({ targets: btn, scale: 0.95, duration: 50, ease: 'Power2', yoyo: true });
            Utils.vibrateLight();
            callback();
        });
        
        btn.glow = glow;
        return btn;
    }
    
    /**
     * Ease functions for animations
     */
    static easings = {
        linear: t => t,
        easeInQuad: t => t * t,
        easeOutQuad: t => t * (2 - t),
        easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
        easeInCubic: t => t * t * t,
        easeOutCubic: t => (--t) * t * t + 1,
        easeInOutCubic: t => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
        easeInQuart: t => t * t * t * t,
        easeOutQuart: t => 1 - (--t) * t * t * t,
        easeInOutQuart: t => t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t,
        easeInQuint: t => t * t * t * t * t,
        easeOutQuint: t => 1 + (--t) * t * t * t * t,
        easeInOutQuint: t => t < 0.5 ? 16 * t * t * t * t * t : 1 + 16 * (--t) * t * t * t * t,
        easeInSine: t => 1 - Math.cos(t * Math.PI / 2),
        easeOutSine: t => Math.sin(t * Math.PI / 2),
        easeInOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
        easeInExpo: t => t === 0 ? 0 : Math.pow(2, 10 * (t - 1)),
        easeOutExpo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t),
        easeInOutExpo: t => t === 0 ? 0 : t === 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2,
        easeInCirc: t => 1 - Math.sqrt(1 - t * t),
        easeOutCirc: t => Math.sqrt(1 - (t - 1) * (t - 1)),
        easeInOutCirc: t => t < 0.5 ? (1 - Math.sqrt(1 - 4 * t * t)) / 2 : (Math.sqrt(1 - 4 * (t - 1) * (t - 1)) + 1) / 2,
        easeInBack: t => t * t * (2.70158 * t - 1.70158),
        easeOutBack: t => 1 + (--t) * t * (2.70158 * t + 1.70158),
        easeInOutBack: t => t < 0.5 ? (2 * t) * (2 * t) * (3.5949095 * t - 1.29745475) / 2 : 
            (2 * (t - 1)) * (2 * (t - 1)) * (3.5949095 * (t - 1) + 1.29745475) / 2 + 1,
        easeOutBounce: t => {
            const n1 = 7.5625, d1 = 2.75;
            if (t < 1 / d1) return n1 * t * t;
            if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
            if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
            return n1 * (t -= 2.625 / d1) * t + 0.984375;
        }
    };
}