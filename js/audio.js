class AudioManager {
    constructor() {
        this.sounds = {};
        this.bgm = null;
        this.isMuted = false;
        this.initialized = false;
        
        // List of sound files to load
        this.soundList = {
            'tick': 'assets/audio/tick.mp3',
            'rewind': 'assets/audio/rewind.mp3',
            'blink': 'assets/audio/blink.mp3',
            'switch': 'assets/audio/switch.mp3',
            'stun': 'assets/audio/stun.mp3',
            'success': 'assets/audio/success.mp3'
        };
    }
    
    init() {
        if (this.initialized) return;
        
        // Browsers require a user interaction before playing audio
        // We will call this init() on the first touch/click
        
        for (const [key, path] of Object.entries(this.soundList)) {
            const audio = new Audio(path);
            audio.preload = 'auto';
            this.sounds[key] = audio;
        }
        
        this.bgm = new Audio('assets/audio/bgm.mp3');
        this.bgm.loop = true;
        this.bgm.volume = 0.4;
        
        this.initialized = true;
    }
    
    play(soundName) {
        if (this.isMuted || !this.sounds[soundName]) return;
        
        try {
            const sound = this.sounds[soundName].cloneNode();
            sound.volume = 0.6;
            sound.play().catch(e => { /* Ignore errors for missing files */ });
        } catch (e) {}
    }
    
    startBGM() {
        if (this.isMuted || !this.bgm) return;
        try {
            this.bgm.play().catch(e => { /* Ignore errors for missing files */ });
        } catch (e) {}
    }
    
    stopBGM() {
        if (this.bgm) {
            this.bgm.pause();
            this.bgm.currentTime = 0;
        }
    }
}

const GameAudio = new AudioManager();
