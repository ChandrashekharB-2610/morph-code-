// MORPH CODE — Core Game Engine, Morse Buzzer, Logins, Continuous Timer & Leaderboard

(function () {
  'use strict';

  const GRID_SIZE = 6;
  const DATA = window.MORPH_DATA;
  const ADMIN_PASSCODE = 'admin123';
  const LEADERBOARD_KEY = 'morph_code_leaderboard_v1';
  const LEADERBOARD_API = '/.netlify/functions/leaderboard';

  const MORSE_DIGITS = {
    '0': '-----',
    '1': '.----',
    '2': '..---',
    '3': '...--',
    '4': '....-',
    '5': '.....',
    '6': '-....',
    '7': '--...',
    '8': '---..',
    '9': '----.'
  };

  // ==================== STATE ====================
  const state = {
    screen: 'welcome',
    prevScreen: 'welcome',
    isAdmin: false,
    teamName: '',
    leaderName: '',
    soundEnabled: true,
    pinInput: '',
    isMorsePlaying: false,
    morseTimers: [],
    lockerOpen: false,
    difficulty: 'green',
    presetIndex: 0,
    vehicles: [],
    moves: 0,
    seconds: 0,
    timerId: null,
    isAutoSolving: false,
    drag: null
  };

  // ==================== DOM REFS ====================
  const screens = {
    welcome: document.getElementById('screen-welcome'),
    keypad: document.getElementById('screen-keypad'),
    locker: document.getElementById('screen-locker'),
    puzzle: document.getElementById('screen-puzzle'),
    victory: document.getElementById('screen-victory'),
    leaderboard: document.getElementById('screen-leaderboard'),
    admin: document.getElementById('screen-admin')
  };

  const stagePill = document.getElementById('stage-pill');
  const globalTimerEl = document.getElementById('global-timer');
  const soundToggle = document.getElementById('sound-toggle');
  const soundIcon = document.getElementById('sound-icon');

  // Login
  const tabTeam = document.getElementById('tab-team');
  const tabAdmin = document.getElementById('tab-admin');
  const panelTeamLogin = document.getElementById('panel-team-login');
  const panelAdminLogin = document.getElementById('panel-admin-login');
  const inputTeamName = document.getElementById('input-team-name');
  const inputLeaderName = document.getElementById('input-leader-name');
  const teamLoginError = document.getElementById('team-login-error');
  const inputAdminPass = document.getElementById('input-admin-pass');
  const adminLoginError = document.getElementById('admin-login-error');

  // Stage 1
  const teamBadgeS1 = document.getElementById('team-badge-s1');
  const morseLed = document.getElementById('morse-led');
  const morseSignalLabel = document.getElementById('morse-signal-label');
  const btnBuzzer = document.getElementById('btn-buzzer');
  const btnBuzzerLabel = document.getElementById('btn-buzzer-label');
  const btnMorseChart = document.getElementById('btn-morse-chart');
  const morseChartPanel = document.getElementById('morse-chart-panel');
  const modulesGrid = document.getElementById('modules-grid');
  const buzzerStatus = document.getElementById('buzzer-status');
  const keypadDisplay = document.getElementById('keypad-display');
  const keypadFeedback = document.getElementById('keypad-feedback');

  // Stage 2
  const lockerUnit = document.getElementById('locker-unit');
  const lockerInstruction = document.getElementById('locker-instruction');
  const cardsContainer = document.getElementById('cards-container');
  const missionCards = Array.from(document.querySelectorAll('.mission-card'));

  // Stage 3
  const puzzleBoard = document.getElementById('puzzle-board');
  const hudDifficulty = document.getElementById('hud-difficulty');
  const diffValue = document.getElementById('diff-value');
  const timerValue = document.getElementById('timer-value');
  const movesValue = document.getElementById('moves-value');
  const btnToggleVolunteer = document.getElementById('btn-toggle-volunteer');
  const volunteerPanel = document.getElementById('volunteer-panel');

  // Stage 4
  const confettiLayer = document.getElementById('confetti-layer');
  const victoryTeamLine = document.getElementById('victory-team-line');
  const victoryDiff = document.getElementById('victory-diff');
  const victoryTime = document.getElementById('victory-time');
  const victoryMoves = document.getElementById('victory-moves');

  // Leaderboard & Admin
  const leaderboardList = document.getElementById('leaderboard-list');
  const adminLeaderboardList = document.getElementById('admin-leaderboard-list');
  const adminTeamCount = document.getElementById('admin-team-count');

  // ==================== AUDIO SYNTH ====================
  let audioCtx = null;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq, duration = 0.08, type = 'sine', gainVal = 0.06) {
    if (!state.soundEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) {}
  }

  function playMorseBeep(durationMs) {
    if (!state.soundEnabled) return;
    try {
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const durSec = durationMs / 1000;
      osc.type = 'sine';
      osc.frequency.value = 680;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
      gain.gain.setValueAtTime(0.14, Math.max(now + 0.01, now + durSec - 0.012));
      gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durSec);
    } catch (_) {}
  }

  soundToggle.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
    if (state.soundEnabled) playTone(580, 0.07);
  });

  // ==================== GLOBAL CONTINUOUS TIMER ====================
  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function syncTimerDisplays() {
    const formatted = formatTime(state.seconds);
    globalTimerEl.textContent = `⏱ ${formatted}`;
    timerValue.textContent = formatted;
  }

  function startGlobalTimer() {
    stopGlobalTimer();
    state.seconds = 0;
    syncTimerDisplays();
    globalTimerEl.hidden = false;
    state.timerId = setInterval(() => {
      state.seconds += 1;
      syncTimerDisplays();
    }, 1000);
  }

  function stopGlobalTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  // ==================== NAVIGATION ====================
  const STAGE_LABELS = {
    welcome: 'STANDBY',
    keypad: 'STAGE 1 • MORSE',
    locker: 'STAGE 2 • LOCKER',
    puzzle: 'STAGE 3 • GRIDLOCK',
    victory: 'ESCAPED',
    leaderboard: 'LEADERBOARD',
    admin: 'ADMIN PANEL'
  };

  function showScreen(name) {
    if (state.screen !== name) {
      state.prevScreen = state.screen;
    }
    state.screen = name;
    Object.entries(screens).forEach(([key, el]) => {
      el.classList.toggle('active', key === name);
    });
    stagePill.textContent = STAGE_LABELS[name] || 'ACTIVE';

    const inActiveGame = name === 'keypad' || name === 'locker' || name === 'puzzle';
    globalTimerEl.hidden = !inActiveGame;

    if (name !== 'keypad') stopMorsePlayback();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ==================== 1. TEAM & ADMIN LOGIN ====================
  function switchLoginTab(mode) {
    const isTeam = mode === 'team';
    tabTeam.classList.toggle('active', isTeam);
    tabAdmin.classList.toggle('active', !isTeam);
    tabTeam.setAttribute('aria-selected', String(isTeam));
    tabAdmin.setAttribute('aria-selected', String(!isTeam));
    panelTeamLogin.hidden = !isTeam;
    panelAdminLogin.hidden = isTeam;
    teamLoginError.textContent = '';
    adminLoginError.textContent = '';
  }

  tabTeam.addEventListener('click', () => switchLoginTab('team'));
  tabAdmin.addEventListener('click', () => switchLoginTab('admin'));

  panelTeamLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const team = inputTeamName.value.trim();
    const leader = inputLeaderName.value.trim();
    if (!team || !leader) {
      teamLoginError.textContent = 'Please enter both Team Name and Leader Name.';
      playTone(200, 0.12, 'sawtooth');
      return;
    }
    teamLoginError.textContent = '';
    state.isAdmin = false;
    state.teamName = team;
    state.leaderName = leader;
    state.moves = 0;

    playTone(520, 0.09, 'triangle');
    resetKeypadStage();
    startGlobalTimer();
    showScreen('keypad');
  });

  panelAdminLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const pass = inputAdminPass.value.trim();
    if (pass !== ADMIN_PASSCODE) {
      adminLoginError.textContent = 'Invalid admin passcode. (Default: admin123)';
      playTone(200, 0.12, 'sawtooth');
      return;
    }
    adminLoginError.textContent = '';
    inputAdminPass.value = '';
    state.isAdmin = true;
    playTone(680, 0.09, 'triangle');
    renderAdminPanel();
    showScreen('admin');
  });

  document.getElementById('btn-open-leaderboard').addEventListener('click', () => {
    renderLeaderboard(leaderboardList);
    showScreen('leaderboard');
  });

  // ==================== 2. MORSE BUZZER & KEYPAD ====================
  function stopMorsePlayback() {
    state.morseTimers.forEach((id) => clearTimeout(id));
    state.morseTimers = [];
    state.isMorsePlaying = false;
    morseLed.classList.remove('on');
    btnBuzzer.classList.remove('pulsing');
    btnBuzzerLabel.textContent = 'PLAY MORSE BUZZER';
    morseSignalLabel.textContent = 'READY TO TRANSMIT';
  }

  function playMorsePin() {
    if (state.isMorsePlaying) {
      stopMorsePlayback();
      return;
    }
    state.isMorsePlaying = true;
    btnBuzzer.classList.add('pulsing');
    btnBuzzerLabel.textContent = 'STOP BUZZER';
    buzzerStatus.textContent = 'Listen carefully: each digit plays one after another with a pause between digits.';

    const DOT = 130;
    const DASH = 390;
    const INTRA_GAP = 140;
    const DIGIT_GAP = 1100;

    let t = 60;
    const digits = DATA.vaultPin.split('');

    digits.forEach((digit, dIdx) => {
      const pattern = MORSE_DIGITS[digit] || '';
      const startAt = t;
      state.morseTimers.push(
        setTimeout(() => {
          morseSignalLabel.textContent = `DIGIT ${dIdx + 1} OF ${digits.length} — LISTENING...`;
        }, startAt)
      );

      for (let i = 0; i < pattern.length; i++) {
        const sym = pattern[i];
        const dur = sym === '-' ? DASH : DOT;
        const onTime = t;
        const offTime = t + dur;

        state.morseTimers.push(
          setTimeout(() => {
            morseLed.classList.add('on');
            playMorseBeep(dur);
          }, onTime)
        );
        state.morseTimers.push(
          setTimeout(() => {
            morseLed.classList.remove('on');
          }, offTime)
        );

        t = offTime + INTRA_GAP;
      }

      if (dIdx < digits.length - 1) {
        const pauseAt = t;
        state.morseTimers.push(
          setTimeout(() => {
            morseSignalLabel.textContent = `PAUSE BEFORE DIGIT ${dIdx + 2}...`;
          }, pauseAt)
        );
      }
      t += DIGIT_GAP;
    });

    state.morseTimers.push(
      setTimeout(() => {
        stopMorsePlayback();
        morseSignalLabel.textContent = 'TRANSMISSION COMPLETE — TAP TO REPLAY';
      }, t)
    );
  }

  btnBuzzer.addEventListener('click', playMorsePin);

  btnMorseChart.addEventListener('click', () => {
    const expanded = btnMorseChart.getAttribute('aria-expanded') === 'true';
    btnMorseChart.setAttribute('aria-expanded', String(!expanded));
    morseChartPanel.hidden = expanded;
  });

  function resetKeypadStage() {
    stopMorsePlayback();
    state.pinInput = '';
    keypadFeedback.textContent = '';
    keypadFeedback.className = 'keypad-feedback';
    teamBadgeS1.textContent = `${state.teamName} • ${state.leaderName}`;
    updateKeypadDisplay();
    buzzerStatus.textContent = 'Press PLAY MORSE BUZZER and listen carefully. Each of the 4 digits plays one after another with a pause in between.';
  }

  function updateKeypadDisplay() {
    const chars = [];
    for (let i = 0; i < 4; i++) {
      chars.push(state.pinInput[i] !== undefined ? state.pinInput[i] : '_');
    }
    keypadDisplay.textContent = chars.join(' ');
  }

  function handleKeypadKey(key) {
    if (key === 'CLR') {
      playTone(320, 0.06);
      state.pinInput = '';
      keypadFeedback.textContent = '';
      keypadFeedback.className = 'keypad-feedback';
      updateKeypadDisplay();
      return;
    }

    if (key === 'ENT') {
      if (state.pinInput === DATA.vaultPin) {
        stopMorsePlayback();
        playTone(780, 0.12, 'triangle');
        keypadFeedback.textContent = 'ACCESS GRANTED — UNLOCKING VAULT...';
        keypadFeedback.className = 'keypad-feedback success';
        setTimeout(() => {
          resetLockerStage();
          showScreen('locker');
        }, 420);
      } else {
        playTone(180, 0.16, 'sawtooth');
        keypadFeedback.textContent = `INVALID PIN (${state.pinInput || 'EMPTY'}). Listen to the Morse buzzer and try again.`;
        keypadFeedback.className = 'keypad-feedback error';
        state.pinInput = '';
        updateKeypadDisplay();
      }
      return;
    }

    if (/^\d$/.test(key) && state.pinInput.length < 4) {
      playTone(460 + Number(key) * 28, 0.05);
      state.pinInput += key;
      keypadFeedback.textContent = '';
      updateKeypadDisplay();
    }
  }

  document.querySelectorAll('.key-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleKeypadKey(btn.dataset.key));
  });

  // ==================== 3. LOCKER & LUCK-BASED CARD DRAW ====================
  let drawLocked = false;

  function resetLockerStage() {
    state.lockerOpen = false;
    drawLocked = false;
    lockerUnit.classList.remove('open');
    cardsContainer.classList.add('locked');
    cardsContainer.setAttribute('aria-hidden', 'true');
    lockerInstruction.textContent = 'Tap the vault locker to unlock it. The system will randomly draw your mission card.';
    missionCards.forEach((card) => {
      card.classList.remove('flipped', 'draw-highlight', 'draw-dimmed', 'draw-chosen');
      card.disabled = false;
    });
  }

  function openLocker() {
    if (state.lockerOpen || drawLocked) return;
    state.lockerOpen = true;
    drawLocked = true;
    playTone(310, 0.12, 'square', 0.05);
    setTimeout(() => playTone(620, 0.14, 'triangle', 0.06), 140);
    lockerUnit.classList.add('open');
    cardsContainer.classList.remove('locked');
    cardsContainer.setAttribute('aria-hidden', 'false');
    lockerInstruction.textContent = 'Drawing your luck-based mission card...';

    // Luck-based random card selection animation
    let step = 0;
    const totalSteps = 8;
    const chosenIdx = Math.floor(Math.random() * missionCards.length);

    const cycleTimer = setInterval(() => {
      missionCards.forEach((c) => c.classList.remove('draw-highlight'));
      const activeIdx = step < totalSteps ? step % missionCards.length : chosenIdx;
      missionCards[activeIdx].classList.add('draw-highlight');
      playTone(380 + activeIdx * 90, 0.05, 'triangle', 0.04);
      step += 1;

      if (step > totalSteps) {
        clearInterval(cycleTimer);
        drawLocked = false;
        missionCards.forEach((c, idx) => {
          c.classList.remove('draw-highlight');
          if (idx === chosenIdx) {
            c.classList.add('draw-chosen', 'flipped');
            c.disabled = false;
          } else {
            c.classList.add('draw-dimmed');
            c.disabled = true;
          }
        });
        const chosenDiff = missionCards[chosenIdx].dataset.difficulty.toUpperCase();
        lockerInstruction.textContent = `System drew: ${chosenDiff} CARD! Tap the revealed card to start the 6×6 puzzle.`;
        playTone(760, 0.12, 'triangle');
      }
    }, 110);
  }

  lockerUnit.addEventListener('click', openLocker);
  lockerUnit.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openLocker();
    }
  });

  missionCards.forEach((card) => {
    card.addEventListener('click', () => {
      if (!state.lockerOpen || drawLocked) return;
      if (!card.classList.contains('draw-chosen')) return;
      playTone(720, 0.1, 'triangle');
      startPuzzle(card.dataset.difficulty, 0);
    });
  });

  // ==================== 4. SLIDING CAR PUZZLE ====================
  function startPuzzle(difficulty, presetIdx = 0) {
    state.difficulty = difficulty;
    const presets = DATA.rushHourBoards[difficulty] || DATA.rushHourBoards.green;
    state.presetIndex = presetIdx % presets.length;
    state.vehicles = presets[state.presetIndex].vehicles.map((v) => ({ ...v }));
    state.isAutoSolving = false;

    hudDifficulty.className = `hud-card hud-difficulty diff-${difficulty}`;
    diffValue.textContent = difficulty.toUpperCase();
    movesValue.textContent = String(state.moves);
    syncTimerDisplays();

    buildBoardDOM();
    renderVehicles();
    showScreen('puzzle');
  }

  function buildBoardDOM() {
    puzzleBoard.innerHTML = '';

    const grid = document.createElement('div');
    grid.className = 'board-grid';
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = document.createElement('div');
        cell.className = r === 2 ? 'grid-cell exit-lane' : 'grid-cell';
        grid.appendChild(cell);
      }
    }

    const vehiclesLayer = document.createElement('div');
    vehiclesLayer.className = 'vehicles-layer';
    vehiclesLayer.id = 'vehicles-layer';

    puzzleBoard.appendChild(grid);
    puzzleBoard.appendChild(vehiclesLayer);
  }

  function getCellMetrics() {
    const layer = document.getElementById('vehicles-layer');
    const rect = layer.getBoundingClientRect();
    return {
      layer,
      width: rect.width,
      height: rect.height,
      cellW: rect.width / GRID_SIZE,
      cellH: rect.height / GRID_SIZE
    };
  }

  function renderVehicles() {
    const layer = document.getElementById('vehicles-layer');
    if (!layer) return;
    layer.innerHTML = '';

    const pct = 100 / GRID_SIZE;
    const gapPct = 0.9;

    state.vehicles.forEach((v) => {
      const el = document.createElement('div');
      el.className = `vehicle dir-${v.dir} color-${v.color}`;
      el.dataset.id = v.id;
      el.setAttribute('role', 'slider');
      el.setAttribute('aria-label', v.id === 'X' ? 'Red target car' : `Vehicle ${v.id}`);

      const wPct = (v.dir === 'h' ? v.len : 1) * pct - gapPct;
      const hPct = (v.dir === 'v' ? v.len : 1) * pct - gapPct;
      el.style.left = `${v.col * pct + gapPct / 2}%`;
      el.style.top = `${v.row * pct + gapPct / 2}%`;
      el.style.width = `${wPct}%`;
      el.style.height = `${hPct}%`;

      el.innerHTML = `
        <div class="vehicle-inner">
          <span class="vehicle-id">${v.id === 'X' ? 'EXIT' : v.id}</span>
        </div>
      `;

      el.addEventListener('pointerdown', (e) => onVehiclePointerDown(e, v, el));
      layer.appendChild(el);
    });
  }

  function buildOccupancy(vehicles, excludeId) {
    const occ = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false));
    for (const v of vehicles) {
      if (v.id === excludeId) continue;
      for (let i = 0; i < v.len; i++) {
        const r = v.dir === 'v' ? v.row + i : v.row;
        const c = v.dir === 'h' ? v.col + i : v.col;
        if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
          occ[r][c] = true;
        }
      }
    }
    return occ;
  }

  function getSlideBounds(vehicles, vehicle) {
    const occ = buildOccupancy(vehicles, vehicle.id);
    if (vehicle.dir === 'h') {
      let minCol = vehicle.col;
      while (minCol > 0 && !occ[vehicle.row][minCol - 1]) minCol--;
      let maxCol = vehicle.col;
      while (maxCol + vehicle.len < GRID_SIZE && !occ[vehicle.row][maxCol + vehicle.len]) maxCol++;
      return { min: minCol, max: maxCol };
    } else {
      let minRow = vehicle.row;
      while (minRow > 0 && !occ[minRow - 1][vehicle.col]) minRow--;
      let maxRow = vehicle.row;
      while (maxRow + vehicle.len < GRID_SIZE && !occ[maxRow + vehicle.len][vehicle.col]) maxRow++;
      return { min: minRow, max: maxRow };
    }
  }

  function onVehiclePointerDown(e, vehicle, el) {
    if (state.isAutoSolving || state.screen !== 'puzzle') return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);

    const metrics = getCellMetrics();
    const bounds = getSlideBounds(state.vehicles, vehicle);
    const startPos = vehicle.dir === 'h' ? vehicle.col : vehicle.row;

    el.classList.add('dragging');
    state.drag = {
      pointerId: e.pointerId,
      vehicle,
      el,
      startX: e.clientX,
      startY: e.clientY,
      startPos,
      currentPos: startPos,
      minPos: bounds.min,
      maxPos: bounds.max,
      cellSize: vehicle.dir === 'h' ? metrics.cellW : metrics.cellH
    };
  }

  window.addEventListener('pointermove', (e) => {
    const d = state.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    e.preventDefault();

    const deltaPx = d.vehicle.dir === 'h' ? e.clientX - d.startX : e.clientY - d.startY;
    const deltaCells = deltaPx / d.cellSize;
    const clamped = Math.max(d.minPos, Math.min(d.maxPos, d.startPos + deltaCells));
    d.currentPos = clamped;

    const pct = 100 / GRID_SIZE;
    const gapHalf = 0.45;
    if (d.vehicle.dir === 'h') {
      d.el.style.left = `${clamped * pct + gapHalf}%`;
    } else {
      d.el.style.top = `${clamped * pct + gapHalf}%`;
    }
  });

  function finishDrag(e) {
    const d = state.drag;
    if (!d || (e && e.pointerId !== d.pointerId)) return;

    d.el.classList.remove('dragging');
    try {
      d.el.releasePointerCapture(d.pointerId);
    } catch (_) {}

    const snapped = Math.max(d.minPos, Math.min(d.maxPos, Math.round(d.currentPos)));
    if (d.vehicle.dir === 'h') {
      d.vehicle.col = snapped;
    } else {
      d.vehicle.row = snapped;
    }

    const pct = 100 / GRID_SIZE;
    const gapHalf = 0.45;
    if (d.vehicle.dir === 'h') {
      d.el.style.left = `${snapped * pct + gapHalf}%`;
    } else {
      d.el.style.top = `${snapped * pct + gapHalf}%`;
    }

    if (snapped !== d.startPos) {
      state.moves += 1;
      movesValue.textContent = String(state.moves);
      playTone(420, 0.05, 'triangle', 0.04);
      checkWin();
    }

    state.drag = null;
  }

  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  function checkWin() {
    const target = state.vehicles.find((v) => v.id === 'X');
    if (target && target.col + target.len === GRID_SIZE) {
      stopGlobalTimer();
      playTone(587, 0.1, 'triangle');
      setTimeout(() => playTone(784, 0.12, 'triangle'), 110);
      setTimeout(() => playTone(987, 0.2, 'triangle'), 230);
      setTimeout(showVictory, 320);
    }
  }

  // ==================== HUD & VOLUNTEER CONTROLS ====================
  document.getElementById('btn-reset-puzzle').addEventListener('click', () => {
    playTone(360, 0.08);
    startPuzzle(state.difficulty, state.presetIndex);
  });

  document.getElementById('btn-back-cards').addEventListener('click', () => {
    playTone(360, 0.08);
    showScreen('locker');
  });

  btnToggleVolunteer.addEventListener('click', () => {
    const expanded = btnToggleVolunteer.getAttribute('aria-expanded') === 'true';
    btnToggleVolunteer.setAttribute('aria-expanded', String(!expanded));
    volunteerPanel.hidden = expanded;
  });

  document.getElementById('btn-vol-next-preset').addEventListener('click', () => {
    playTone(480, 0.08);
    startPuzzle(state.difficulty, state.presetIndex + 1);
  });

  document.getElementById('btn-vol-home').addEventListener('click', () => {
    stopGlobalTimer();
    showScreen('welcome');
  });

  // ==================== 5. LEADERBOARD STORAGE & RENDER ====================
  function getLocalLeaderboard() {
    try {
      const raw = localStorage.getItem(LEADERBOARD_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalLeaderboard(list) {
    try {
      localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  async function fetchLeaderboard() {
    try {
      const res = await fetch(LEADERBOARD_API, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.entries)) {
          saveLocalLeaderboard(data.entries);
          return data.entries;
        }
      }
    } catch (_) {}
    return getLocalLeaderboard();
  }

  async function saveLeaderboardEntry(entry) {
    const localList = getLocalLeaderboard();
    localList.push(entry);
    localList.sort((a, b) => a.seconds - b.seconds || a.moves - b.moves);
    saveLocalLeaderboard(localList);

    try {
      const res = await fetch(LEADERBOARD_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.entries)) {
          saveLocalLeaderboard(data.entries);
        }
      }
    } catch (_) {}
  }

  async function clearAllLeaderboard() {
    try {
      localStorage.removeItem(LEADERBOARD_KEY);
    } catch (_) {}
    try {
      await fetch(LEADERBOARD_API, {
        method: 'DELETE',
        headers: { 'x-admin-pass': ADMIN_PASSCODE }
      });
    } catch (_) {}
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  async function renderLeaderboard(containerEl) {
    containerEl.innerHTML = '<div class="lb-empty">Loading leaderboard...</div>';
    const list = await fetchLeaderboard();
    if (containerEl === adminLeaderboardList) {
      adminTeamCount.textContent = String(list.length);
    }
    if (list.length === 0) {
      containerEl.innerHTML = '<div class="lb-empty">No teams have completed MORPH CODE yet. Be the first!</div>';
      return;
    }

    const rows = list
      .map(
        (item, idx) => `
      <tr>
        <td>#${idx + 1}</td>
        <td>${escapeHtml(item.teamName)}</td>
        <td>${escapeHtml(item.leaderName)}</td>
        <td>${escapeHtml(item.difficulty.toUpperCase())}</td>
        <td><strong>${escapeHtml(item.timeFormatted)}</strong></td>
        <td>${item.moves}</td>
      </tr>
    `
      )
      .join('');

    containerEl.innerHTML = `
      <table class="lb-table">
        <thead>
          <tr>
            <th>RANK</th>
            <th>TEAM</th>
            <th>LEADER</th>
            <th>CARD</th>
            <th>TIME</th>
            <th>MOVES</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  // ==================== 6. VICTORY SCREEN ====================
  function showVictory() {
    const timeFormatted = formatTime(state.seconds);
    if (!state.isAdmin && state.teamName) {
      saveLeaderboardEntry({
        teamName: state.teamName,
        leaderName: state.leaderName,
        difficulty: state.difficulty,
        seconds: state.seconds,
        timeFormatted,
        moves: state.moves,
        timestamp: Date.now()
      });
    }

    victoryTeamLine.textContent = state.teamName
      ? `${state.teamName} (Leader: ${state.leaderName}) cleared the gridlock!`
      : 'Gridlock cleared!';
    victoryDiff.textContent = state.difficulty.toUpperCase();
    victoryTime.textContent = timeFormatted;
    victoryMoves.textContent = String(state.moves);
    spawnConfetti();
    showScreen('victory');
  }

  function spawnConfetti() {
    confettiLayer.innerHTML = '';
    const colors = ['#22d3ee', '#a855f7', '#22c55e', '#facc15', '#ef4444'];
    const count = window.innerWidth < 600 ? 28 : 50;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--drift', `${(Math.random() - 0.5) * 120}px`);
      piece.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
      piece.style.animationDelay = `${Math.random() * 0.4}s`;
      confettiLayer.appendChild(piece);
    }
  }

  document.getElementById('btn-play-again').addEventListener('click', () => {
    playTone(540, 0.08);
    state.moves = 0;
    startGlobalTimer();
    resetKeypadStage();
    showScreen('keypad');
  });

  document.getElementById('btn-victory-leaderboard').addEventListener('click', () => {
    renderLeaderboard(leaderboardList);
    showScreen('leaderboard');
  });

  document.getElementById('btn-victory-home').addEventListener('click', () => {
    playTone(440, 0.08);
    stopGlobalTimer();
    showScreen('welcome');
  });

  document.getElementById('btn-leaderboard-back').addEventListener('click', () => {
    showScreen(state.prevScreen === 'victory' ? 'victory' : 'welcome');
  });

  // ==================== 7. ADMIN PANEL ====================
  async function renderAdminPanel() {
    await renderLeaderboard(adminLeaderboardList);
  }

  document.getElementById('btn-admin-refresh').addEventListener('click', () => {
    playTone(520, 0.07);
    renderAdminPanel();
  });

  document.getElementById('btn-admin-logout').addEventListener('click', () => {
    state.isAdmin = false;
    stopGlobalTimer();
    showScreen('welcome');
  });

  document.getElementById('btn-admin-clear-lb').addEventListener('click', async () => {
    await clearAllLeaderboard();
    await renderAdminPanel();
    playTone(300, 0.08);
  });

  document.getElementById('btn-admin-test-game').addEventListener('click', () => {
    state.isAdmin = true;
    state.teamName = 'ADMIN TEST';
    state.leaderName = 'Admin';
    state.moves = 0;
    resetKeypadStage();
    startGlobalTimer();
    showScreen('keypad');
  });

  // Keyboard support for desktop keypad entry
  window.addEventListener('keydown', (e) => {
    if (state.screen !== 'keypad') return;
    if (/^\d$/.test(e.key)) handleKeypadKey(e.key);
    else if (e.key === 'Enter') handleKeypadKey('ENT');
    else if (e.key === 'Backspace' || e.key === 'Escape') handleKeypadKey('CLR');
  });
})();
