class RecordingEngine {
    constructor() {
        this.pulseDuration = 10.0; // seconds
        this.currentTime = 0;
        
        // List of all recordings from previous pulses
        // Each recording is an array of state objects: { t: timestamp, x: number, y: number, state: any }
        this.echoRecordings = [];
        
        // The recording for the current pulse
        this.currentRecording = [];
        
        this.isPlaying = false;
        this.onPulseEnd = null; // Callback
    }

    startPulse() {
        this.currentTime = 0;
        this.currentRecording = [];
        this.isPlaying = true;
    }

    update(deltaTime, playerState) {
        if (!this.isPlaying) return;

        this.currentTime += deltaTime;

        // Record player state
        this.currentRecording.push({
            t: this.currentTime,
            ...playerState
        });

        // Check for pulse end
        if (this.currentTime >= this.pulseDuration) {
            this.endPulse();
        }
    }

    endPulse() {
        this.isPlaying = false;
        
        // Save the current recording to the list of echoes
        this.echoRecordings.push([...this.currentRecording]);
        
        // Trigger callback to reset game state
        if (this.onPulseEnd) {
            this.onPulseEnd();
        }
    }

    // Get the state of a specific echo at the current time
    getEchoState(echoIndex, time) {
        const recording = this.echoRecordings[echoIndex];
        if (!recording || recording.length === 0) return null;

        // Binary search or simple linear scan for the closest frame
        // Since we record every frame, linear scan from the guessed index is usually fine, 
        // but for simplicity, we'll find the last frame where t <= time
        
        let bestFrame = recording[0];
        for (let i = 0; i < recording.length; i++) {
            if (recording[i].t <= time) {
                bestFrame = recording[i];
            } else {
                break;
            }
        }
        
        return bestFrame;
    }
    
    getEchoCount() {
        return this.echoRecordings.length;
    }
    
    reset() {
        this.echoRecordings = [];
        this.currentTime = 0;
        this.isPlaying = false;
    }
}

// Global instance
const Engine = new RecordingEngine();
