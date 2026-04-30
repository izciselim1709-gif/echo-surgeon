// Base Entity Class
class Entity {
    constructor(x, y, radius, color) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.closePath();
    }
}

// The Weaver (Main Character)
class Player extends Entity {
    constructor(x, y) {
        super(x, y, 15, '#c0caf5'); // Soft text color / bright core
        this.speed = 200; // pixels per second
        this.glowColor = '#7aa2f7'; // Ice blue
        this.trail = [];
        this.maxTrailLength = 20;
        
        this.hasBlinked = false;
        this.stunTime = 0;
        this.blinkDistance = 150;
        this.isBlinkingNow = false; // Just for this frame
    }

    update(deltaTime, movementVector, canvasWidth, canvasHeight, shouldBlink) {
        this.isBlinkingNow = false;
        
        if (this.stunTime > 0) {
            this.stunTime -= deltaTime;
            return; // Cannot move while stunned
        }

        // Handle blink
        if (shouldBlink && !this.hasBlinked && (movementVector.x !== 0 || movementVector.y !== 0)) {
            this.hasBlinked = true;
            this.isBlinkingNow = true;
            
            // Normalize vector just in case
            const len = Math.sqrt(movementVector.x * movementVector.x + movementVector.y * movementVector.y);
            const nx = movementVector.x / len;
            const ny = movementVector.y / len;
            
            this.x += nx * this.blinkDistance;
            this.y += ny * this.blinkDistance;
            
            GameAudio.play('blink');
        } else {
            // Move normally
            this.x += movementVector.x * this.speed * deltaTime;
            this.y += movementVector.y * this.speed * deltaTime;
        }

        // Constrain to bounds
        this.x = Math.max(this.radius, Math.min(canvasWidth - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(canvasHeight - this.radius, this.y));

        // Update trail
        if (this.isBlinkingNow) {
            // Add a gap in the trail or just a straight line
            // We just let the next frame add it, the long line will look like a dash
        }
        
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
    }

    draw(ctx) {
        // Draw trail
        if (this.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.strokeStyle = `rgba(122, 162, 247, 0.3)`; // Semi-transparent blue
            ctx.lineWidth = this.radius * 1.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.closePath();
        }

        // Draw Player Core with Glow
        ctx.shadowBlur = 20;
        ctx.shadowColor = this.glowColor;
        super.draw(ctx);
        ctx.shadowBlur = 0; // Reset
    }
    
    resetTrail() {
        this.trail = [];
    }
}

// Echo (Ghost)
class Echo extends Entity {
    constructor(x, y) {
        super(x, y, 15, 'rgba(158, 206, 106, 0.8)'); // Mint green, semi-transparent
        this.glowColor = '#9ece6a';
        this.trail = [];
        this.maxTrailLength = 15;
        this.stunTime = 0;
    }

    update(state) {
        if (!state) return;
        
        this.x = state.x;
        this.y = state.y;
        
        if (state.stunTime !== undefined) {
            this.stunTime = state.stunTime;
        }
        
        // Update trail
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
    }

    draw(ctx) {
        // Draw trail
        if (this.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.strokeStyle = `rgba(158, 206, 106, 0.15)`; // Very transparent green
            ctx.lineWidth = this.radius * 1.2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.closePath();
        }

        // Draw Echo Core
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.glowColor;
        super.draw(ctx);
        ctx.shadowBlur = 0;
    }
}

// Environment Objects
class Switch extends Entity {
    constructor(x, y, onTrigger) {
        super(x, y, 20, '#1a1b26');
        this.isPressed = false;
        this.glowColor = '#bb9af7'; // Purple
        this.onTrigger = onTrigger;
        
        // Timeout for timed switch (2 seconds)
        this.activeTime = 0;
        this.duration = 2.0; 
    }

    update(deltaTime, entities) {
        // Check collision with player and all echoes
        let pressedThisFrame = false;
        
        for (const entity of entities) {
            const dx = entity.x - this.x;
            const dy = entity.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < this.radius + entity.radius) {
                pressedThisFrame = true;
                break;
            }
        }
        
        if (pressedThisFrame) {
            if (!this.isPressed) {
                GameAudio.play('switch');
            }
            this.isPressed = true;
            this.activeTime = this.duration;
            if (this.onTrigger) this.onTrigger(true);
        } else if (this.activeTime > 0) {
            this.activeTime -= deltaTime;
            if (this.activeTime <= 0) {
                this.isPressed = false;
                if (this.onTrigger) this.onTrigger(false);
            }
        }
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        
        if (this.isPressed) {
            ctx.fillStyle = this.glowColor;
            ctx.shadowBlur = 15;
            ctx.shadowColor = this.glowColor;
        } else {
            ctx.fillStyle = 'rgba(187, 154, 247, 0.2)'; // Faded purple
            ctx.strokeStyle = this.glowColor;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 0;
    }
}

class Door {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.isOpen = false;
        this.color = '#7aa2f7';
    }

    setOpen(state) {
        this.isOpen = state;
    }

    // AABB Collision with a circle
    collidesWith(entity) {
        if (this.isOpen) return false;

        // Find the closest point to the circle within the rectangle
        let closestX = Math.max(this.x, Math.min(entity.x, this.x + this.width));
        let closestY = Math.max(this.y, Math.min(entity.y, this.y + this.height));

        // Calculate the distance between the circle's center and this closest point
        let distanceX = entity.x - closestX;
        let distanceY = entity.y - closestY;

        // If the distance is less than the circle's radius, an intersection occurs
        let distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);
        return distanceSquared < (entity.radius * entity.radius);
    }

    // Resolve collision by pushing entity away
    resolveCollision(entity) {
        if (this.isOpen) return;
        
        if (this.collidesWith(entity)) {
            // Simple resolution: find which side we hit and push out
            // For a better game, we'd calculate intersection depth
            // For now, just push back to previous position roughly
            // Assuming the entity doesn't move too fast in one frame
            
            // Just a basic push out based on center to center
            const centerX = this.x + this.width / 2;
            const centerY = this.y + this.height / 2;
            
            const dx = entity.x - centerX;
            const dy = entity.y - centerY;
            
            if (Math.abs(dx) > Math.abs(dy)) {
                // Horizontal collision
                if (dx > 0) entity.x = this.x + this.width + entity.radius;
                else entity.x = this.x - entity.radius;
            } else {
                // Vertical collision
                if (dy > 0) entity.y = this.y + this.height + entity.radius;
                else entity.y = this.y - entity.radius;
            }
        }
    }

    draw(ctx) {
        if (this.isOpen) {
            // Draw faint outline
            ctx.strokeStyle = 'rgba(122, 162, 247, 0.2)';
            ctx.lineWidth = 1;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
        } else {
            // Draw solid door
            ctx.fillStyle = this.color;
            ctx.shadowBlur = 10;
            ctx.shadowColor = this.color;
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.shadowBlur = 0;
        }
    }
}

class Core extends Entity {
    constructor(x, y) {
        super(x, y, 25, '#c0caf5');
        this.glowColor = '#ffffff';
        this.pulseAnim = 0;
    }

    update(deltaTime) {
        this.pulseAnim += deltaTime * 5;
    }

    checkWin(player) {
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        return Math.sqrt(dx * dx + dy * dy) < this.radius + player.radius;
    }

    draw(ctx) {
        const pulseFactor = Math.sin(this.pulseAnim) * 5;
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + pulseFactor, 0, Math.PI * 2);
        
        // Gradient fill
        let gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius + pulseFactor);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(1, 'rgba(192, 202, 245, 0.2)');
        
        ctx.fillStyle = gradient;
        ctx.shadowBlur = 30 + pulseFactor;
        ctx.shadowColor = this.glowColor;
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 0;
        
        // Inner diamond/star shape
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - 10);
        ctx.lineTo(this.x + 10, this.y);
        ctx.lineTo(this.x, this.y + 10);
        ctx.lineTo(this.x - 10, this.y);
        ctx.fill();
        ctx.closePath();
    }
}

class LightBarrier {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = 'rgba(255, 200, 50, 0.3)'; // Golden light
        this.glowColor = '#ffc832';
        this.stunDuration = 1.0; // 1 second stun
        this.entitiesStunned = new Set();
    }
    
    reset() {
        this.entitiesStunned.clear();
    }

    collidesWith(entity) {
        let closestX = Math.max(this.x, Math.min(entity.x, this.x + this.width));
        let closestY = Math.max(this.y, Math.min(entity.y, this.y + this.height));

        let distanceX = entity.x - closestX;
        let distanceY = entity.y - closestY;

        let distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);
        return distanceSquared < (entity.radius * entity.radius);
    }

    update(entities) {
        for (const entity of entities) {
            if (this.collidesWith(entity)) {
                if (!this.entitiesStunned.has(entity)) {
                    entity.stunTime = this.stunDuration;
                    this.entitiesStunned.add(entity);
                    GameAudio.play('stun');
                }
            } else {
                this.entitiesStunned.delete(entity);
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 20;
        ctx.shadowColor = this.glowColor;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Animated inner lines for 'barrier' feel
        ctx.strokeStyle = 'rgba(255, 200, 50, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const time = Date.now() / 500;
        const offset = (time % 1) * 20;
        for (let i = 0; i < this.height; i += 20) {
            let yPos = this.y + ((i + offset) % this.height);
            ctx.moveTo(this.x, yPos);
            ctx.lineTo(this.x + this.width, yPos);
        }
        ctx.stroke();
        ctx.closePath();
        
        ctx.shadowBlur = 0;
    }
}
