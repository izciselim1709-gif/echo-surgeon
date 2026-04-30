class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // UI Elements
        this.timerBar = document.getElementById('timer-bar');
        this.timerText = document.getElementById('timer-text');
        this.pulseCountDisplay = document.getElementById('pulse-count');
        this.echoCountDisplay = document.getElementById('echo-count');
        this.blinkStatusDisplay = document.getElementById('blink-status');
        this.rewindOverlay = document.getElementById('rewind-overlay');
        this.successOverlay = document.getElementById('success-overlay');
        this.finalEchoCount = document.getElementById('final-echo-count');
        this.nextLevelBtn = document.getElementById('next-level-btn');
        this.restartBtn = document.getElementById('restart-btn');
        
        this.lastTime = 0;
        this.pulseCount = 1;
        this.isRewinding = false;
        this.isLevelComplete = false;
        
        // Entities
        this.player = null;
        this.echoes = [];
        this.switches = [];
        this.doors = [];
        this.lightBarriers = [];
        this.core = null;
        
        // Level Data
        this.level = 1;
        this.startX = 0;
        this.startY = 0;

        this.init();
    }

    init() {
        this.resize();
        window.addEventListener('resize', () => this.resize());
        
        this.nextLevelBtn.addEventListener('click', () => {
            this.level++;
            if (this.level > 2) this.level = 1;
            this.resetLevel();
        });
        
        this.restartBtn.addEventListener('click', () => {
            // Restart the exact same level and wipe echoes
            this.resetLevel();
        });

        Engine.onPulseEnd = () => this.handlePulseEnd();
        
        this.loadLevel(this.level);
        
        // Start loop
        requestAnimationFrame((t) => this.loop(t));
    }

    resize() {
        this.canvas.width = this.canvas.parentElement.clientWidth;
        this.canvas.height = this.canvas.parentElement.clientHeight;
    }

    loadLevel(levelNumber) {
        // Clear everything
        this.switches = [];
        this.doors = [];
        this.lightBarriers = [];
        this.echoes = [];
        Engine.reset();
        
        const cx = this.canvas.width / 2;
        const cy = this.canvas.height / 2;
        
        // Setup start position (bottom center)
        this.startX = cx;
        this.startY = this.canvas.height - 100;
        
        this.player = new Player(this.startX, this.startY);
        
        if (levelNumber === 1) {
            // Level 1: 1 Switch, 1 Door, 1 Core
            const doorWidth = 150;
            const doorHeight = 20;
            const door = new Door(cx - doorWidth/2, cy, doorWidth, doorHeight);
            this.doors.push(door);
            
            const sw = new Switch(50, cy + 50, (state) => {
                door.setOpen(state);
            });
            this.switches.push(sw);
            
            this.core = new Core(cx, 100);
            
        } else if (levelNumber === 2) {
            // Level 2: Light Barrier blocks the middle, a switch on the right opens a door on the left
            const barrierWidth = 200;
            const barrierHeight = 60;
            const barrier = new LightBarrier(cx - barrierWidth/2, cy, barrierWidth, barrierHeight);
            this.lightBarriers.push(barrier);
            
            // Switch behind the barrier (needs feda/stun) or on the side
            const sw = new Switch(cx + 150, cy, (state) => {
                door.setOpen(state);
            });
            this.switches.push(sw);
            
            // Door blocks the core
            const doorWidth = 150;
            const doorHeight = 20;
            const door = new Door(cx - 150 - doorWidth/2, cy - 100, doorWidth, doorHeight);
            this.doors.push(door);
            
            this.core = new Core(cx - 150, 100);
        }
        
        this.startNewPulse();
    }

    startNewPulse() {
        this.player.x = this.startX;
        this.player.y = this.startY;
        this.player.hasBlinked = false;
        this.player.stunTime = 0;
        this.player.resetTrail();
        
        // Create Echo instances for playback
        this.echoes = [];
        for (let i = 0; i < Engine.getEchoCount(); i++) {
            this.echoes.push(new Echo(this.startX, this.startY));
        }
        
        this.updateUI();
        Engine.startPulse();
    }

    handlePulseEnd() {
        this.isRewinding = true;
        this.rewindOverlay.classList.add('active');
        
        // GameAudio.play('rewind'); // Removed per user request
        
        setTimeout(() => {
            this.pulseCount++;
            this.isRewinding = false;
            this.rewindOverlay.classList.remove('active');
            
            // Reset world objects
            this.switches.forEach(sw => { sw.isPressed = false; sw.activeTime = 0; });
            this.doors.forEach(d => d.setOpen(false));
            this.lightBarriers.forEach(lb => lb.reset());
            
            this.startNewPulse();
        }, 800); // 800ms rewind effect
    }
    
    levelComplete() {
        this.isLevelComplete = true;
        Engine.isPlaying = false;
        
        GameAudio.play('success');
        
        this.finalEchoCount.textContent = Engine.getEchoCount();
        this.successOverlay.classList.remove('hidden');
    }
    
    resetLevel() {
        this.isLevelComplete = false;
        this.pulseCount = 1;
        this.successOverlay.classList.add('hidden');
        this.loadLevel(1); // Reload level 1 for now
    }

    update(deltaTime) {
        if (this.isRewinding || this.isLevelComplete) return;

        // Player update
        const movement = Input.getMovement();
        const shouldBlink = Input.consumeBlink();
        this.player.update(deltaTime, movement, this.canvas.width, this.canvas.height, shouldBlink);

        // Echoes update from Engine
        for (let i = 0; i < this.echoes.length; i++) {
            const state = Engine.getEchoState(i, Engine.currentTime);
            this.echoes[i].update(state);
        }

        // Engine record
        Engine.update(deltaTime, {
            x: this.player.x,
            y: this.player.y,
            hasBlinked: this.player.hasBlinked,
            stunTime: this.player.stunTime
        });

        // World update
        const allEntities = [this.player, ...this.echoes];
        
        this.switches.forEach(sw => sw.update(deltaTime, allEntities));
        this.lightBarriers.forEach(lb => lb.update(allEntities));
        
        // Collisions
        this.doors.forEach(door => {
            door.resolveCollision(this.player);
            // Echoes don't strictly need collision resolution if they were recorded properly, 
            // but we can apply it to be safe or to prevent them from glitching through closed doors 
            // if the door state differs from their recording (butterfly effect).
            // For Echo Surgeon, if an echo gets stuck, it should probably stay stuck.
            this.echoes.forEach(echo => door.resolveCollision(echo));
        });
        
        this.core.update(deltaTime);
        
        // Check win condition
        if (this.core.checkWin(this.player)) {
            this.levelComplete();
        }

        this.updateUI();
    }

    updateUI() {
        // Timer bar
        const timeLeft = Engine.pulseDuration - Engine.currentTime;
        const percent = (timeLeft / Engine.pulseDuration) * 100;
        
        this.timerBar.style.width = `${percent}%`;
        
        // Check for tick (only in the last 5 seconds)
        const currentSeconds = Math.ceil(timeLeft);
        if (this.lastTickSecond !== currentSeconds && currentSeconds > 0 && currentSeconds <= 5) {
            GameAudio.play('tick');
            this.lastTickSecond = currentSeconds;
        }
        
        // Change color based on time left
        if (timeLeft < 3.0) {
            this.timerBar.style.backgroundColor = '#f7768e'; // Red-ish for urgency
        } else {
            this.timerBar.style.backgroundColor = '#9ece6a'; // Green
        }
        
        this.timerText.textContent = Math.max(0, timeLeft).toFixed(1);
        
        this.pulseCountDisplay.textContent = this.pulseCount;
        this.echoCountDisplay.textContent = Engine.getEchoCount();
        
        // Blink Status
        if (!this.player.hasBlinked) {
            this.blinkStatusDisplay.textContent = "READY";
            this.blinkStatusDisplay.className = "value ready";
        } else {
            this.blinkStatusDisplay.textContent = "USED";
            this.blinkStatusDisplay.className = "value used";
        }
    }

    draw() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Environment
        this.lightBarriers.forEach(lb => lb.draw(this.ctx));
        this.switches.forEach(sw => sw.draw(this.ctx));
        this.doors.forEach(door => door.draw(this.ctx));
        this.core.draw(this.ctx);

        // Draw Echoes
        this.echoes.forEach(echo => echo.draw(this.ctx));

        // Draw Player
        if (!this.isRewinding) {
            this.player.draw(this.ctx);
        }
    }

    loop(timestamp) {
        let deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;
        
        // Cap deltaTime to prevent huge jumps if tab was inactive
        if (deltaTime > 0.1) deltaTime = 0.1;

        this.update(deltaTime);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }
}

// Start game when loaded
window.addEventListener('load', () => {
    const game = new Game();
});
