class InputManager {
    constructor() {
        this.inputArea = document.getElementById('input-area');
        this.isDragging = false;
        this.startPos = { x: 0, y: 0 };
        this.currentPos = { x: 0, y: 0 };
        this.movementVector = { x: 0, y: 0 };
        
        // Speed multiplier for drag
        this.sensitivity = 0.15; 
        
        // Double tap / Blink detection
        this.lastTapTime = 0;
        this.doubleTapThreshold = 300; // ms
        this.blinkTriggered = false;
        
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Touch events
        this.inputArea.addEventListener('touchstart', (e) => this.handleStart(e.touches[0].clientX, e.touches[0].clientY));
        this.inputArea.addEventListener('touchmove', (e) => this.handleMove(e.touches[0].clientX, e.touches[0].clientY));
        this.inputArea.addEventListener('touchend', () => this.handleEnd());
        
        // Mouse events (for testing on desktop)
        this.inputArea.addEventListener('mousedown', (e) => this.handleStart(e.clientX, e.clientY));
        this.inputArea.addEventListener('mousemove', (e) => this.handleMove(e.clientX, e.clientY));
        this.inputArea.addEventListener('mouseup', () => this.handleEnd());
        this.inputArea.addEventListener('mouseleave', () => this.handleEnd());
    }

    handleStart(x, y) {
        if (!GameAudio.initialized) {
            GameAudio.init();
            GameAudio.startBGM();
        }
        
        this.isDragging = true;
        this.startPos = { x, y };
        this.currentPos = { x, y };
        this.movementVector = { x: 0, y: 0 };
        
        const now = Date.now();
        if (now - this.lastTapTime < this.doubleTapThreshold) {
            this.blinkTriggered = true;
        }
        this.lastTapTime = now;
    }

    handleMove(x, y) {
        if (!this.isDragging) return;
        this.currentPos = { x, y };
        
        const dx = this.currentPos.x - this.startPos.x;
        const dy = this.currentPos.y - this.startPos.y;
        
        // Calculate vector
        let length = Math.sqrt(dx * dx + dy * dy);
        
        if (length > 0) {
            // Cap maximum movement speed
            const maxLength = 100;
            if (length > maxLength) {
                length = maxLength;
            }
            
            // Normalize and apply length and sensitivity
            this.movementVector = {
                x: (dx / length) * (length * this.sensitivity),
                y: (dy / length) * (length * this.sensitivity)
            };
        }
    }

    handleEnd() {
        this.isDragging = false;
        this.movementVector = { x: 0, y: 0 };
    }

    getMovement() {
        return this.movementVector;
    }
    
    consumeBlink() {
        if (this.blinkTriggered) {
            this.blinkTriggered = false;
            return true;
        }
        return false;
    }
}

// Global instance
const Input = new InputManager();
