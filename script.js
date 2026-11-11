/**
 * Stark Focus Clock & Timer — Core Engine
 * Handcrafted minimalist clock, Pomodoro focus timer, and precision stopwatch.
 * Features 100% offline Web Audio synthesis, dual-theme engine, and keyboard shortcuts.
 */

(() => {
    'use strict';

    // --- APPLICATION STATE ---
    const State = {
        mode: 'CLOCK', // 'CLOCK' | 'TIMER' | 'STOPWATCH'
        theme: 'dark', // 'dark' | 'light'
        use24Hour: true,
        ambientActive: false,
        
        // Timer state
        timerStatus: 'IDLE', // 'IDLE' | 'RUNNING' | 'PAUSED' | 'ALARM'
        timerTotalMs: 25 * 60 * 1000,
        timerRemainingMs: 25 * 60 * 1000,
        timerLastTick: 0,
        timerSessionsCompleted: 0,
        timerCircumference: 2 * Math.PI * 108, // ~678.58

        // Stopwatch state
        swStatus: 'IDLE', // 'IDLE' | 'RUNNING' | 'PAUSED'
        swElapsedMs: 0,
        swLastTick: 0,
        swLaps: [],

        // Audio Engine
        audioCtx: null,
        ambientSource: null,
        alarmIntervalId: null
    };

    // --- DOM REFERENCES ---
    const dom = {
        html: document.documentElement,
        // Nav tabs
        btnClockMode: document.getElementById('btn-clock-mode'),
        btnTimerMode: document.getElementById('btn-timer-mode'),
        btnStopwatchMode: document.getElementById('btn-stopwatch-mode'),
        
        // Tools
        btnAmbientSound: document.getElementById('btn-ambient-sound'),
        btnThemeToggle: document.getElementById('btn-theme-toggle'),
        btnFullscreen: document.getElementById('btn-fullscreen'),
        
        // Meta
        metaDate: document.getElementById('display-meta-text'),
        sessionBadge: document.getElementById('display-session-badge'),
        
        // Displays
        mainDisplay: document.getElementById('main-time-display'),
        msDisplay: document.getElementById('ms-time-display'),
        timerRingWrap: document.getElementById('timer-ring-wrap'),
        timerRingBar: document.getElementById('timer-ring-bar'),
        
        // Sub-panels
        clockDetails: document.getElementById('clock-details'),
        clockTzLabel: document.getElementById('clock-tz-label'),
        btnFormatToggle: document.getElementById('btn-format-toggle'),
        
        timerPresets: document.getElementById('timer-presets'),
        presetChips: document.querySelectorAll('.preset-chip'),
        
        stopwatchLaps: document.getElementById('stopwatch-laps'),
        lapsTableBody: document.getElementById('laps-table-body'),
        btnClearLaps: document.getElementById('btn-clear-laps'),
        
        // Controls
        adjustGroup: document.getElementById('adjust-group'),
        btnAdjustDown5: document.getElementById('btn-adjust-down-5'),
        btnAdjustDown1: document.getElementById('btn-adjust-down-1'),
        btnAdjustUp1: document.getElementById('btn-adjust-up-1'),
        btnAdjustUp5: document.getElementById('btn-adjust-up-5'),
        
        btnStopwatchLap: document.getElementById('btn-stopwatch-lap'),
        btnActionReset: document.getElementById('btn-action-reset'),
        btnActionToggle: document.getElementById('btn-action-toggle'),
        iconPlay: document.getElementById('icon-toggle-play'),
        iconPause: document.getElementById('icon-toggle-pause'),
        toggleLabelText: document.getElementById('toggle-label-text'),
        
        // Footer
        statusDot: document.getElementById('status-indicator-dot'),
        statusMsg: document.getElementById('status-text-msg')
    };

    // --- WEB AUDIO API SYNTHESIS (100% OFFLINE) ---
    function getAudioContext() {
        if (!State.audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                State.audioCtx = new AudioContextClass();
            }
        }
        if (State.audioCtx && State.audioCtx.state === 'suspended') {
            State.audioCtx.resume();
        }
        return State.audioCtx;
    }

    /**
     * Synthesizes a clean minimalist electronic beep / tone
     */
    function playBeep(frequency = 880, duration = 0.08, gain = 0.08, type = 'sine') {
        try {
            const ctx = getAudioContext();
            if (!ctx) return;

            const osc = ctx.createOscillator();
            const gainNode = ctx.createGain();

            osc.type = type;
            osc.frequency.setValueAtTime(frequency, ctx.currentTime);

            gainNode.gain.setValueAtTime(gain, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

            osc.connect(gainNode);
            gainNode.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + duration);
        } catch (e) {
            // Audio context silently fails gracefully if blocked
        }
    }

    /**
     * Synthesizes an ambient harmonic chime chord
     */
    function playHarmonicChime(frequencies = [523.25, 659.25, 783.99]) {
        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                playBeep(freq, 0.45, 0.06, 'triangle');
            }, index * 75);
        });
    }

    /**
     * Synthesizes an 8Hz Alpha-wave Binaural study drone
     */
    function toggleAmbientFocusSound() {
        const ctx = getAudioContext();
        if (!ctx) return;

        if (State.ambientActive) {
            if (State.ambientSource) {
                State.ambientSource.stop();
                State.ambientSource.disconnect();
                State.ambientSource = null;
            }
            State.ambientActive = false;
            dom.btnAmbientSound.classList.remove('active');
            playBeep(330, 0.1, 0.05);
        } else {
            try {
                // Two sine oscillators at 216Hz and 224Hz create an 8Hz alpha wave rhythm
                const oscL = ctx.createOscillator();
                const oscR = ctx.createOscillator();
                const gain = ctx.createGain();

                oscL.type = 'sine';
                oscL.frequency.setValueAtTime(216, ctx.currentTime);

                oscR.type = 'sine';
                oscR.frequency.setValueAtTime(224, ctx.currentTime);

                // Very quiet comfortable background level
                gain.gain.setValueAtTime(0.015, ctx.currentTime);

                oscL.connect(gain);
                oscR.connect(gain);
                gain.connect(ctx.destination);

                oscL.start();
                oscR.start();

                State.ambientSource = {
                    stop: () => { oscL.stop(); oscR.stop(); },
                    disconnect: () => gain.disconnect()
                };

                State.ambientActive = true;
                dom.btnAmbientSound.classList.add('active');
                playBeep(660, 0.1, 0.05);
            } catch (err) {
                console.warn('Ambient focus sound error:', err);
            }
        }
    }

    // --- FORMATTING UTILS ---
    function formatTimeMS(ms) {
        if (ms < 0) ms = 0;
        const totalSeconds = Math.floor(ms / 1000);
        const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        return `${minutes}:${seconds}`;
    }

    function formatCentiseconds(ms) {
        if (ms < 0) ms = 0;
        const centis = Math.floor((ms % 1000) / 10);
        return `.${String(centis).padStart(2, '0')}`;
    }

    // --- CLOCK MODULE ---
    function runClockFrame() {
        if (State.mode !== 'CLOCK') return;

        const now = new Date();
        let hours = now.getHours();
        if (!State.use24Hour) {
            hours = hours % 12 || 12;
        }

        const hStr = String(hours).padStart(2, '0');
        const mStr = String(now.getMinutes()).padStart(2, '0');
        const sStr = String(now.getSeconds()).padStart(2, '0');
        const msStr = '.' + String(Math.floor(now.getMilliseconds() / 10)).padStart(2, '0');

        dom.mainDisplay.textContent = `${hStr}:${mStr}:${sStr}`;
        dom.msDisplay.textContent = msStr;

        requestAnimationFrame(runClockFrame);
    }

    function updateDateAndTZ() {
        const now = new Date();
        const dateOptions = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
        dom.metaDate.textContent = now.toLocaleDateString(undefined, dateOptions).toUpperCase();

        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone.replace('_', ' ').toUpperCase();
            dom.clockTzLabel.textContent = tz;
        } catch {
            dom.clockTzLabel.textContent = 'LOCAL TIME';
        }
    }

    function toggleTimeFormat() {
        State.use24Hour = !State.use24Hour;
        dom.btnFormatToggle.textContent = State.use24Hour ? '24-HOUR' : '12-HOUR';
        playBeep(660, 0.05, 0.05);
    }

    // --- TIMER MODULE ---
    function updateTimerDisplay() {
        dom.mainDisplay.textContent = formatTimeMS(State.timerRemainingMs);
        dom.msDisplay.textContent = formatCentiseconds(State.timerRemainingMs);

        // Circular stroke animation
        const ratio = State.timerTotalMs > 0 ? (State.timerRemainingMs / State.timerTotalMs) : 0;
        const offset = State.timerCircumference * (1 - ratio);
        dom.timerRingBar.style.strokeDashoffset = offset;

        // Visual classes
        dom.mainDisplay.className = 'main-digits';
        dom.timerRingBar.className = 'ring-bar';

        if (State.timerStatus === 'RUNNING') {
            dom.mainDisplay.classList.add('running');
            dom.timerRingBar.classList.add('running');
        } else if (State.timerStatus === 'PAUSED') {
            dom.mainDisplay.classList.add('paused');
        } else if (State.timerStatus === 'ALARM') {
            dom.mainDisplay.classList.add('alarm');
            dom.timerRingBar.classList.add('alarm');
        }
    }

    function tickTimer(now) {
        if (State.timerStatus !== 'RUNNING') return;

        const delta = now - State.timerLastTick;
        State.timerLastTick = now;
        State.timerRemainingMs -= delta;

        if (State.timerRemainingMs <= 0) {
            State.timerRemainingMs = 0;
            triggerTimerAlarm();
        } else {
            updateTimerDisplay();
            requestAnimationFrame(tickTimer);
        }
    }

    function triggerTimerAlarm() {
        State.timerStatus = 'ALARM';
        updateTimerDisplay();
        syncControls();
        setStatus('SYSTEM // COMPLETED', 'alarm');

        State.timerSessionsCompleted++;
        saveSessions();
        updateSessionBadge();

        // Play alarm chimes
        playHarmonicChime([523.25, 659.25, 783.99, 1046.50]);
        let repeatCount = 0;
        clearInterval(State.alarmIntervalId);
        State.alarmIntervalId = setInterval(() => {
            if (State.timerStatus !== 'ALARM') {
                clearInterval(State.alarmIntervalId);
                return;
            }
            playHarmonicChime([659.25, 783.99, 1046.50]);
            repeatCount++;
            if (repeatCount >= 6) {
                clearInterval(State.alarmIntervalId);
            }
        }, 850);
    }

    function startTimer() {
        if (State.timerRemainingMs <= 0) return;
        clearInterval(State.alarmIntervalId);
        State.timerStatus = 'RUNNING';
        State.timerLastTick = performance.now();
        syncControls();
        setStatus('SYSTEM // RUNNING', 'active');
        playHarmonicChime([523.25, 659.25]); // C5 -> E5 start chime
        requestAnimationFrame(tickTimer);
    }

    function pauseTimer() {
        State.timerStatus = 'PAUSED';
        syncControls();
        setStatus('SYSTEM // PAUSED', 'paused');
        playHarmonicChime([659.25, 523.25]); // E5 -> C5 pause chime
    }

    function resetTimer() {
        clearInterval(State.alarmIntervalId);
        State.timerStatus = 'IDLE';
        State.timerRemainingMs = State.timerTotalMs;
        updateTimerDisplay();
        syncControls();
        setStatus('SYSTEM // READY', '');
        playBeep(440, 0.1, 0.05);
    }

    function adjustTimerMinutes(minutes) {
        if (State.timerStatus === 'RUNNING') return;
        const deltaMs = minutes * 60 * 1000;
        const newTotal = Math.max(60 * 1000, Math.min(99 * 60 * 1000, State.timerTotalMs + deltaMs));
        State.timerTotalMs = newTotal;
        State.timerRemainingMs = newTotal;
        State.timerStatus = 'IDLE';
        
        // Remove preset chip active state if custom
        dom.presetChips.forEach(chip => chip.classList.remove('active'));
        dom.metaDate.textContent = `${Math.round(newTotal / 60000)}M CUSTOM`;

        updateTimerDisplay();
        syncControls();
        playBeep(minutes > 0 ? 880 : 550, 0.05, 0.05);
    }

    function selectPreset(mins, tag, chipElement) {
        if (State.timerStatus === 'RUNNING') return;
        State.timerTotalMs = mins * 60 * 1000;
        State.timerRemainingMs = State.timerTotalMs;
        State.timerStatus = 'IDLE';

        dom.presetChips.forEach(chip => chip.classList.remove('active'));
        if (chipElement) chipElement.classList.add('active');

        dom.metaDate.textContent = tag;
        updateTimerDisplay();
        syncControls();
        setStatus('SYSTEM // READY', '');
        playBeep(700, 0.06, 0.05);
    }

    // --- STOPWATCH MODULE ---
    function updateStopwatchDisplay() {
        const totalSec = Math.floor(State.swElapsedMs / 1000);
        const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
        const s = String(totalSec % 60).padStart(2, '0');
        dom.mainDisplay.textContent = `00:${m}:${s}`;
        dom.msDisplay.textContent = formatCentiseconds(State.swElapsedMs);

        dom.mainDisplay.className = 'main-digits';
        if (State.swStatus === 'RUNNING') dom.mainDisplay.classList.add('running');
        if (State.swStatus === 'PAUSED') dom.mainDisplay.classList.add('paused');
    }

    function tickStopwatch(now) {
        if (State.swStatus !== 'RUNNING') return;
        const delta = now - State.swLastTick;
        State.swLastTick = now;
        State.swElapsedMs += delta;
        updateStopwatchDisplay();
        requestAnimationFrame(tickStopwatch);
    }

    function startStopwatch() {
        State.swStatus = 'RUNNING';
        State.swLastTick = performance.now();
        syncControls();
        setStatus('SYSTEM // TIMING', 'active');
        playBeep(660, 0.08, 0.05);
        requestAnimationFrame(tickStopwatch);
    }

    function pauseStopwatch() {
        State.swStatus = 'PAUSED';
        syncControls();
        setStatus('SYSTEM // PAUSED', 'paused');
        playBeep(490, 0.08, 0.05);
    }

    function resetStopwatch() {
        State.swStatus = 'IDLE';
        State.swElapsedMs = 0;
        State.swLaps = [];
        dom.lapsTableBody.innerHTML = '';
        dom.stopwatchLaps.classList.add('hidden');
        updateStopwatchDisplay();
        syncControls();
        setStatus('SYSTEM // READY', '');
        playBeep(380, 0.1, 0.05);
    }

    function recordLap() {
        if (State.swStatus === 'IDLE' && State.swElapsedMs === 0) return;
        const lapIndex = State.swLaps.length + 1;
        const currentTotal = State.swElapsedMs;
        const prevTotal = State.swLaps.length > 0 ? State.swLaps[State.swLaps.length - 1].total : 0;
        const split = currentTotal - prevTotal;

        State.swLaps.push({ lap: lapIndex, split, total: currentTotal });

        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="lap-num">LAP ${String(lapIndex).padStart(2, '0')}</td>
            <td class="lap-split">+${formatTimeMS(split)}${formatCentiseconds(split)}</td>
            <td class="lap-total">${formatTimeMS(currentTotal)}${formatCentiseconds(currentTotal)}</td>
        `;
        dom.lapsTableBody.prepend(row);
        dom.stopwatchLaps.classList.remove('hidden');
        playBeep(780, 0.05, 0.05);
    }

    // --- CONTROLS SYNC ---
    function handleMainToggle() {
        getAudioContext();
        if (State.mode === 'TIMER') {
            if (State.timerStatus === 'RUNNING') pauseTimer();
            else startTimer();
        } else if (State.mode === 'STOPWATCH') {
            if (State.swStatus === 'RUNNING') pauseStopwatch();
            else startStopwatch();
        }
    }

    function handleReset() {
        if (State.mode === 'TIMER') resetTimer();
        else if (State.mode === 'STOPWATCH') resetStopwatch();
    }

    function syncControls() {
        let isRunning = false;
        if (State.mode === 'TIMER') isRunning = (State.timerStatus === 'RUNNING');
        if (State.mode === 'STOPWATCH') isRunning = (State.swStatus === 'RUNNING');

        if (isRunning) {
            dom.iconPlay.classList.add('hidden');
            dom.iconPause.classList.remove('hidden');
            dom.toggleLabelText.textContent = 'PAUSE';
            dom.btnActionToggle.classList.add('running');
        } else {
            dom.iconPlay.classList.remove('hidden');
            dom.iconPause.classList.add('hidden');
            dom.toggleLabelText.textContent = 'START';
            dom.btnActionToggle.classList.remove('running');
        }
    }

    function setStatus(text, dotClass = '') {
        dom.statusMsg.textContent = text;
        dom.statusDot.className = 'status-dot';
        if (dotClass) dom.statusDot.classList.add(dotClass);
    }

    function updateSessionBadge() {
        dom.sessionBadge.textContent = `${State.timerSessionsCompleted} SESSIONS`;
    }

    function saveSessions() {
        try {
            localStorage.setItem('phx_clock_sessions', State.timerSessionsCompleted);
        } catch {}
    }

    function loadSavedState() {
        try {
            const savedSessions = localStorage.getItem('phx_clock_sessions');
            if (savedSessions) State.timerSessionsCompleted = parseInt(savedSessions, 10) || 0;
            const savedTheme = localStorage.getItem('phx_clock_theme');
            if (savedTheme) applyTheme(savedTheme);
        } catch {}
        updateSessionBadge();
    }

    // --- MODE SWITCHER ---
    function switchMode(newMode) {
        if (State.mode === newMode) return;
        
        // Pause active timer if switching away
        if (State.mode === 'TIMER' && State.timerStatus === 'RUNNING') pauseTimer();
        if (State.mode === 'STOPWATCH' && State.swStatus === 'RUNNING') pauseStopwatch();

        State.mode = newMode;

        // Update Nav tabs
        [dom.btnClockMode, dom.btnTimerMode, dom.btnStopwatchMode].forEach(tab => {
            tab.classList.remove('active');
            tab.setAttribute('aria-pressed', 'false');
        });

        // Hide mode specific sub-panels
        dom.clockDetails.classList.add('hidden');
        dom.timerPresets.classList.add('hidden');
        dom.stopwatchLaps.classList.add('hidden');
        dom.timerRingWrap.classList.add('hidden');
        dom.adjustGroup.classList.add('hidden');
        dom.btnStopwatchLap.classList.add('hidden');
        dom.btnActionReset.parentElement.classList.remove('hidden');

        if (newMode === 'CLOCK') {
            dom.btnClockMode.classList.add('active');
            dom.btnClockMode.setAttribute('aria-pressed', 'true');
            dom.clockDetails.classList.remove('hidden');
            dom.btnActionReset.parentElement.classList.add('hidden'); // Clock doesn't need action controls
            updateDateAndTZ();
            setStatus('SYSTEM // RUNNING', 'active');
            runClockFrame();
        } else if (newMode === 'TIMER') {
            dom.btnTimerMode.classList.add('active');
            dom.btnTimerMode.setAttribute('aria-pressed', 'true');
            dom.timerPresets.classList.remove('hidden');
            dom.timerRingWrap.classList.remove('hidden');
            dom.adjustGroup.classList.remove('hidden');
            dom.metaDate.textContent = 'FOCUS 25M';
            updateTimerDisplay();
            syncControls();
            setStatus(State.timerStatus === 'RUNNING' ? 'SYSTEM // RUNNING' : 'SYSTEM // READY', State.timerStatus === 'RUNNING' ? 'active' : '');
        } else if (newMode === 'STOPWATCH') {
            dom.btnStopwatchMode.classList.add('active');
            dom.btnStopwatchMode.setAttribute('aria-pressed', 'true');
            dom.btnStopwatchLap.classList.remove('hidden');
            if (State.swLaps.length > 0) dom.stopwatchLaps.classList.remove('hidden');
            dom.metaDate.textContent = 'STOPWATCH PRECISION';
            updateStopwatchDisplay();
            syncControls();
            setStatus(State.swStatus === 'RUNNING' ? 'SYSTEM // TIMING' : 'SYSTEM // READY', State.swStatus === 'RUNNING' ? 'active' : '');
        }

        playBeep(520, 0.05, 0.04);
    }

    // --- THEME & FULLSCREEN ---
    function applyTheme(themeName) {
        State.theme = themeName;
        dom.html.setAttribute('data-theme', themeName);
        try { localStorage.setItem('phx_clock_theme', themeName); } catch {}
    }

    function toggleTheme() {
        const nextTheme = State.theme === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
        playBeep(750, 0.05, 0.05);
    }

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        }
    }

    // --- EVENT LISTENERS ---
    dom.btnClockMode.addEventListener('click', () => switchMode('CLOCK'));
    dom.btnTimerMode.addEventListener('click', () => switchMode('TIMER'));
    dom.btnStopwatchMode.addEventListener('click', () => switchMode('STOPWATCH'));

    dom.btnAmbientSound.addEventListener('click', toggleAmbientFocusSound);
    dom.btnThemeToggle.addEventListener('click', toggleTheme);
    dom.btnFullscreen.addEventListener('click', toggleFullscreen);

    dom.btnFormatToggle.addEventListener('click', toggleTimeFormat);

    dom.btnActionToggle.addEventListener('click', handleMainToggle);
    dom.btnActionReset.addEventListener('click', handleReset);
    dom.btnStopwatchLap.addEventListener('click', recordLap);
    dom.btnClearLaps.addEventListener('click', () => {
        State.swLaps = [];
        dom.lapsTableBody.innerHTML = '';
        dom.stopwatchLaps.classList.add('hidden');
        playBeep(350, 0.06, 0.04);
    });

    dom.btnAdjustDown5.addEventListener('click', () => adjustTimerMinutes(-5));
    dom.btnAdjustDown1.addEventListener('click', () => adjustTimerMinutes(-1));
    dom.btnAdjustUp1.addEventListener('click', () => adjustTimerMinutes(1));
    dom.btnAdjustUp5.addEventListener('click', () => adjustTimerMinutes(5));

    dom.presetChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const mins = parseInt(chip.getAttribute('data-mins'), 10);
            const tag = chip.getAttribute('data-tag');
            selectPreset(mins, tag, chip);
        });
    });

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        
        switch (e.code) {
            case 'Space':
                e.preventDefault();
                handleMainToggle();
                break;
            case 'KeyR':
                e.preventDefault();
                handleReset();
                break;
            case 'KeyL':
                if (State.mode === 'STOPWATCH') {
                    e.preventDefault();
                    recordLap();
                }
                break;
            case 'KeyM': {
                const modes = ['CLOCK', 'TIMER', 'STOPWATCH'];
                const nextIndex = (modes.indexOf(State.mode) + 1) % modes.length;
                switchMode(modes[nextIndex]);
                break;
            }
            case 'Digit1':
                switchMode('CLOCK');
                break;
            case 'Digit2':
                switchMode('TIMER');
                break;
            case 'Digit3':
                switchMode('STOPWATCH');
                break;
            case 'KeyA':
                toggleAmbientFocusSound();
                break;
            case 'KeyT':
                toggleTheme();
                break;
            case 'KeyF':
                toggleFullscreen();
                break;
        }
    });

    // --- INITIALIZATION ---
    loadSavedState();
    updateDateAndTZ();
    switchMode('CLOCK');
})();
