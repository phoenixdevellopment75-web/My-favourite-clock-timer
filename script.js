/**
 * Stark Timer & Clock
 * Zero dependencies, pure vanilla state management.
 */

// --- STATE MANAGEMENT ---
const AppState = {
    mode: 'CLOCK', // 'CLOCK' or 'TIMER'
    
    // Timer properties
    timerDuration: 25 * 60 * 1000, // 25 minutes in ms
    timerRemaining: 25 * 60 * 1000,
    timerIntervalId: null,
    timerLastTick: null,
    timerState: 'IDLE', // 'IDLE', 'RUNNING', 'PAUSED', 'ALARM'
    
    // Audio synthesis context
    audioCtx: null
};

// --- DOM ELEMENTS ---
const elements = {
    btnClockMode: document.getElementById('btn-clock-mode'),
    btnTimerMode: document.getElementById('btn-timer-mode'),
    mainDisplay: document.getElementById('main-display'),
    msDisplay: document.getElementById('ms-display'),
    timerControls: document.getElementById('timer-controls'),
    btnTimerToggle: document.getElementById('btn-timer-toggle'),
    btnTimerReset: document.getElementById('btn-timer-reset'),
    btnTimerAdjustDown: document.getElementById('btn-timer-adjust-down'),
    btnTimerAdjustUp: document.getElementById('btn-timer-adjust-up'),
    statusText: document.getElementById('status-text')
};

// --- CORE LOGIC ---

/**
 * Starts the continuous render loop for Clock Mode.
 * Ensures ms display is perfectly synchronized with high accuracy.
 */
function runClockLoop() {
    if (AppState.mode !== 'CLOCK') return;

    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const ms = String(Math.floor(now.getMilliseconds() / 10)).padStart(2, '0');

    elements.mainDisplay.textContent = `${hours}:${minutes}:${seconds}`;
    elements.msDisplay.textContent = `.${ms}`;

    requestAnimationFrame(runClockLoop);
}

/**
 * Format time in milliseconds to a readable MM:SS format.
 */
function formatTime(ms) {
    if (ms < 0) ms = 0;
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
    const seconds = String(totalSeconds % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}

/**
 * Format milliseconds remaining to centiseconds (2 digits).
 */
function formatCentiseconds(ms) {
    if (ms < 0) ms = 0;
    const centiseconds = Math.floor((ms % 1000) / 10);
    return `.${String(centiseconds).padStart(2, '0')}`;
}

/**
 * Synthesizes a clean minimalist electronic beep sound using Web Audio API.
 */
function playBeep(frequency = 880, duration = 0.15) {
    try {
        if (!AppState.audioCtx) {
            AppState.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        const ctx = AppState.audioCtx;
        if (ctx.state === 'suspended') {
            ctx.resume();
        }
        
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, ctx.currentTime);
        
        gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
        // Clean exponential decay
        gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) {
        console.warn('Audio synthesis failed:', e);
    }
}

/**
 * Main ticking function for the countdown timer.
 */
function tickTimer() {
    if (AppState.timerState !== 'RUNNING') return;

    const now = performance.now();
    const elapsed = now - AppState.timerLastTick;
    AppState.timerLastTick = now;

    AppState.timerRemaining -= elapsed;

    if (AppState.timerRemaining <= 0) {
        AppState.timerRemaining = 0;
        triggerAlarm();
    } else {
        updateTimerDisplay();
        requestAnimationFrame(tickTimer);
    }
}

/**
 * Activates the visual and acoustic alarm state.
 */
function triggerAlarm() {
    AppState.timerState = 'ALARM';
    clearInterval(AppState.timerIntervalId);
    
    elements.mainDisplay.textContent = "00:00";
    elements.msDisplay.textContent = ".00";
    
    // Apply styling states
    elements.mainDisplay.className = 'time-display alarm';
    elements.statusText.textContent = "SYSTEM: EXPIRED";
    elements.statusText.className = 'status-msg alarm';
    
    // Play an alarm beep pattern
    let alarmBeeps = 0;
    const alarmInterval = setInterval(() => {
        if (AppState.timerState !== 'ALARM') {
            clearInterval(alarmInterval);
            return;
        }
        playBeep(987.77, 0.2); // B5 note
        alarmBeeps++;
        if (alarmBeeps >= 10) {
            clearInterval(alarmInterval);
        }
    }, 500);
}

/**
 * Refreshes the Timer display values based on the current remaining time.
 */
function updateTimerDisplay() {
    elements.mainDisplay.textContent = formatTime(AppState.timerRemaining);
    elements.msDisplay.textContent = formatCentiseconds(AppState.timerRemaining);
}

/**
 * Synchronizes the visual CSS classes and text elements based on current state.
 */
function syncTimerUI() {
    // Reset displays
    elements.mainDisplay.className = 'time-display';
    elements.statusText.className = 'status-msg';

    if (AppState.timerState === 'RUNNING') {
        elements.mainDisplay.classList.add('running');
        elements.btnTimerToggle.innerHTML = '&#xf04c;'; // Nerd Font  Pause glyph
        elements.statusText.textContent = "SYSTEM: ACTIVE";
        elements.statusText.classList.add('running');
    } else if (AppState.timerState === 'PAUSED') {
        elements.mainDisplay.classList.add('paused');
        elements.btnTimerToggle.innerHTML = '&#xf04b;'; // Nerd Font  Play glyph
        elements.statusText.textContent = "SYSTEM: PAUSED";
        elements.statusText.classList.add('paused');
    } else if (AppState.timerState === 'IDLE') {
        elements.btnTimerToggle.innerHTML = '&#xf04b;'; // Nerd Font  Play glyph
        elements.statusText.textContent = "SYSTEM: IDLE";
    }
}

// --- INTERACTIVE ACTIONS ---

function startTimer() {
    if (AppState.timerRemaining <= 0) return;
    
    AppState.timerState = 'RUNNING';
    AppState.timerLastTick = performance.now();
    syncTimerUI();
    playBeep(659.25, 0.1); // E5 note (nice start sound)
    
    requestAnimationFrame(tickTimer);
}

function pauseTimer() {
    AppState.timerState = 'PAUSED';
    syncTimerUI();
    playBeep(523.25, 0.1); // C5 note (nice pause sound)
}

function resetTimer() {
    AppState.timerState = 'IDLE';
    AppState.timerRemaining = AppState.timerDuration;
    updateTimerDisplay();
    syncTimerUI();
    playBeep(440.00, 0.15); // A4 note (nice reset sound)
}

function adjustTimer(minutes) {
    // Cannot adjust while running
    if (AppState.timerState === 'RUNNING') return;
    
    const msDelta = minutes * 60 * 1000;
    // Don't go below 1 minute or exceed 99 minutes
    const newDuration = Math.max(60 * 1000, Math.min(99 * 60 * 1000, AppState.timerDuration + msDelta));
    
    AppState.timerDuration = newDuration;
    AppState.timerRemaining = newDuration;
    
    updateTimerDisplay();
    playBeep(880, 0.05);
}

function switchMode(newMode) {
    if (AppState.mode === newMode) return;
    
    // Clear any running timers
    if (AppState.timerState === 'RUNNING') {
        pauseTimer();
    }
    
    AppState.mode = newMode;
    
    if (newMode === 'CLOCK') {
        elements.btnClockMode.classList.add('active');
        elements.btnTimerMode.classList.remove('active');
        elements.timerControls.classList.add('hidden');
        elements.statusText.textContent = "SYSTEM: IDLE";
        elements.statusText.className = "status-msg";
        runClockLoop();
    } else {
        elements.btnTimerMode.classList.add('active');
        elements.btnClockMode.classList.remove('active');
        elements.timerControls.classList.remove('hidden');
        resetTimer();
    }
}

// --- EVENT LISTENERS ---

elements.btnClockMode.addEventListener('click', () => switchMode('CLOCK'));
elements.btnTimerMode.addEventListener('click', () => switchMode('TIMER'));

elements.btnTimerToggle.addEventListener('click', () => {
    if (AppState.timerState === 'RUNNING') {
        pauseTimer();
    } else {
        startTimer();
    }
});

elements.btnTimerReset.addEventListener('click', () => resetTimer());

elements.btnTimerAdjustDown.addEventListener('click', () => adjustTimer(-1));
elements.btnTimerAdjustUp.addEventListener('click', () => adjustTimer(1));

// Initialize application in Clock Mode
switchMode('CLOCK');
