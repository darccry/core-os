window.EXERCISES_DATA = [];

const WEEK_DAYS = [
  { key: 'seg', label: 'Seg', full: 'Segunda', jsDay: 1 },
  { key: 'ter', label: 'Ter', full: 'Terça', jsDay: 2 },
  { key: 'qua', label: 'Qua', full: 'Quarta', jsDay: 3 },
  { key: 'qui', label: 'Qui', full: 'Quinta', jsDay: 4 },
  { key: 'sex', label: 'Sex', full: 'Sexta', jsDay: 5 }
];

const DEFAULT_SCHEDULE = { seg: 'A', ter: 'B', qua: 'C', qui: 'D', sex: 'E' };

const SPLIT_META = {
  A: { title: 'Peito', muscles: ['Peito'] },
  B: { title: 'Costas', muscles: ['Costas'] },
  C: { title: 'Pernas & Core', muscles: ['Pernas', 'Core'] },
  D: { title: 'Ombros', muscles: ['Ombros'] },
  E: { title: 'Braços', muscles: ['Braços'] },
  OFF: { title: 'Descanso / Falta', muscles: [] }
};

const READINESS_MODES = {
  ok:      { label: 'Normal',       icon: '⚡', setDelta: 0,  chipCls: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200',       note: 'Volume padrão. Busque progressão de carga ou repetição.' },
  tired:   { label: 'Cansado',      icon: '🌙', setDelta: -1, chipCls: 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200', note: 'Menos 1 série por exercício. Foque em técnica limpa sem ir até a falha.' },
  lowfood: { label: 'Pouca comida', icon: '🍽️', setDelta: -1, chipCls: 'bg-amber-500/20 border-amber-400/50 text-amber-200',    note: 'Energia baixa: -1 série e +15s automáticos no descanso.' },
  fatigue: { label: 'Fadigado',     icon: '🔋', setDelta: -2, chipCls: 'bg-rose-500/20 border-rose-400/50 text-rose-200',       note: 'Modo leve (mín. 2 séries) e carga moderada (~70–80% do habitual).' }
};

const EFFORT_OPTIONS = [
  { key: 'easy', label: 'Fácil',     cls: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200' },
  { key: 'hard', label: 'No limite', cls: 'bg-amber-500/20 border-amber-400/50 text-amber-200' },
  { key: 'fail', label: 'Falhou',    cls: 'bg-rose-500/20 border-rose-400/50 text-rose-200' }
];

let selectedDayKey = getTodayDayKey();
let selectedMuscle = 'Todos';
let expandedExercises = {};

let timerState = {
  interval: null,
  totalSeconds: 60,
  secondsLeft: 0,
  paused: false,
  mode: 'rest',
  exId: null,
  setIdx: null,
  label: 'DESCANSO'
};

function getTodayDayKey() {
  const d = new Date().getDay();
  const found = WEEK_DAYS.find(w => w.jsDay === d);
  return found ? found.key : 'seg';
}

function getTodayISO() {
  return getLocalISO();
}

function ensureWorkoutState() {
  if (!appState.workoutSystem) {
    appState.workoutSystem = {
      schedule: { ...DEFAULT_SCHEDULE },
      missedDays: [],
      doneDays: [],
      readiness: 'ok',
      logs: {},
      weightMemory: {},
      muscleLastTrained: {},
      sessionHistory: [],
      undoStack: []
    };
  }
  const ws = appState.workoutSystem;
  if (!ws.schedule) ws.schedule = { ...DEFAULT_SCHEDULE };
  if (!Array.isArray(ws.missedDays)) ws.missedDays = [];
  if (!Array.isArray(ws.doneDays)) ws.doneDays = [];
  if (!ws.logs) ws.logs = {};
  if (!ws.weightMemory) ws.weightMemory = {};
  if (!ws.muscleLastTrained) ws.muscleLastTrained = {};
  if (!Array.isArray(ws.sessionHistory)) ws.sessionHistory = [];
  if (!Array.isArray(ws.undoStack)) ws.undoStack = [];
  if (!Array.isArray(appState.completedWorkouts)) appState.completedWorkouts = [];
}

function pushUndoSnapshot(reason) {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  ws.undoStack.push({
    reason: reason || 'alteração',
    schedule: { ...ws.schedule },
    missedDays: [...ws.missedDays],
    doneDays: [...ws.doneDays]
  });
  if (ws.undoStack.length > 15) ws.undoStack.shift();
}

function undoLastScheduleChange() {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  if (!ws.undoStack.length) {
    showToast('Nada para desfazer.');
    return;
  }
  const snap = ws.undoStack.pop();
  ws.schedule = { ...snap.schedule };
  ws.missedDays = [...snap.missedDays];
  ws.doneDays = [...snap.doneDays];
  saveState();
  renderWorkout();
  showToast(`Desfeito: ${snap.reason}.`);
}

function restoreDayToDefault(dayKey) {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  const dayObj = WEEK_DAYS.find(d => d.key === dayKey);
  pushUndoSnapshot(`Restaurar ${dayObj?.full || dayKey}`);
  ws.schedule[dayKey] = DEFAULT_SCHEDULE[dayKey] || 'A';
  ws.missedDays = ws.missedDays.filter(d => d !== dayKey);
  saveState();
  renderWorkout();
  showToast(`${dayObj?.full || dayKey} restaurado para Ficha ${ws.schedule[dayKey]}.`);
}

async function initWorkout() {
  ensureWorkoutState();
  try {
    const res = await fetch('data/exercises.json');
    window.EXERCISES_DATA = await res.json();
  } catch {
    window.EXERCISES_DATA = [];
  }
  ensureFloatingTimerElement();
  buildWorkoutUI();
  renderWorkout();
  renderDashboard();
}

function ensureFloatingTimerElement() {
  if (document.getElementById('floating-rest-timer')) return;
  const el = document.createElement('div');
  el.id = 'floating-rest-timer';
  el.className = 'hidden glass-panel hud-corners rounded-2xl p-3.5 border border-cyan-400/45 shadow-[0_0_30px_rgba(0,240,255,0.2)] space-y-2.5';
  el.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <span id="timer-mode-badge" class="font-monoHud text-[11px] uppercase tracking-wider text-cyan-300 block truncate">DESCANSO</span>
      </div>
      <span id="rest-timer-display" class="font-monoHud text-2xl font-bold text-white leading-none tabular-nums">01:30</span>
    </div>
    <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
      <div id="timer-progress-bar" class="h-full bg-cyan-400 transition-all duration-500" style="width: 100%"></div>
    </div>
    <div class="grid grid-cols-4 gap-1.5">
      <button id="timer-pause-btn" onclick="togglePauseTimer()" class="min-h-[36px] rounded-lg text-[11px] font-semibold bg-slate-800 border border-slate-600 text-slate-200 hover:bg-slate-700">Pausar</button>
      <button onclick="addTimerSeconds(15)" class="min-h-[36px] rounded-lg text-[11px] font-semibold bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/25">+15s</button>
      <button onclick="completeTimerNow()" class="min-h-[36px] rounded-lg text-[11px] font-semibold bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 hover:bg-emerald-500/30">Feito</button>
      <button onclick="stopTimer()" class="min-h-[36px] rounded-lg text-[11px] font-semibold bg-rose-500/15 border border-rose-400/35 text-rose-200 hover:bg-rose-500/25">Pular</button>
    </div>
  `;
  document.body.appendChild(el);
}

function buildWorkoutUI() {
  const sec = document.getElementById('tab-workout');
  if (!sec) return;
  sec.innerHTML = `
    <div class="glass-panel hud-corners rounded-2xl p-5 space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h3 class="font-hud text-base font-semibold text-white">Rotina Adaptativa (Seg – Sex)</h3>
          <p id="readiness-note" class="text-xs text-cyan-300/85 mt-1"></p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button onclick="openQuickRestTimer()" class="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/25 transition">⏱ Timer</button>
          <button onclick="resetWeeklySchedule()" class="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800/70 border border-slate-700 text-slate-300 hover:text-white transition">Resetar Semana</button>
        </div>
      </div>

      <div id="readiness-chips" class="flex flex-wrap gap-2"></div>
      <div id="week-schedule-bar" class="grid grid-cols-5 gap-2"></div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-cyan-500/15">
        <div class="flex flex-wrap items-center gap-2">
          <button id="missed-day-btn" onclick="markDayMissed(selectedDayKey)" class="min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 transition">Faltei neste dia (Realocar)</button>
          <button id="restore-day-btn" onclick="restoreDayToDefault(selectedDayKey)" class="hidden min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25 transition">↺ Restaurar dia</button>
          <button id="persistent-undo-btn" onclick="undoLastScheduleChange()" class="hidden min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 border border-cyan-400/35 text-cyan-200 hover:bg-slate-700 transition">↩ Desfazer</button>
        </div>
        <button id="finish-day-btn" onclick="finishCurrentDay()" class="btn-neon min-h-[40px] rounded-xl px-4 py-2 text-xs">Concluir Dia</button>
      </div>

      <div id="workout-metrics-bar"></div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="glass-panel hud-corners rounded-2xl p-5 flex flex-col items-center space-y-3">
        <h3 class="font-hud text-base font-semibold text-white w-full">Mapa de Fadiga & Filtro</h3>
        <div class="flex flex-wrap gap-1.5 w-full">
          ${['Todos','Peito','Costas','Pernas','Ombros','Braços','Core'].map(m =>
            `<button onclick="selectMuscle('${m}')" class="muscle-filter-btn px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-800/70 border border-slate-700 text-slate-300" data-muscle="${m}">${m}</button>`
          ).join('')}
        </div>

        <svg viewBox="0 0 220 380" class="w-48 h-80 drop-shadow-[0_0_18px_rgba(0,240,255,0.12)]">
          <path d="M110 14 C98 14 91 23 91 36 C91 48 97 57 104 59 L104 67 L116 67 L116 59 C123 57 129 48 129 36 C129 23 122 14 110 14 Z" fill="rgba(56,189,248,0.12)" stroke="rgba(0,240,255,0.38)" stroke-width="1.3" />
          <path d="M103 65 C93 69 83 73 74 79 C84 82 96 81 105 76 Z" fill="rgba(56,189,248,0.14)" class="muscle-part" data-part="Costas" onclick="selectMuscle('Costas')"><title>Costas</title></path>
          <path d="M117 65 C127 69 137 73 146 79 C136 82 124 81 115 76 Z" fill="rgba(56,189,248,0.14)" class="muscle-part" data-part="Costas" onclick="selectMuscle('Costas')"><title>Costas</title></path>
          <path d="M73 80 C61 81 51 90 48 103 C51 111 58 115 65 113 C68 103 71 92 75 84 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Ombros" onclick="selectMuscle('Ombros')"><title>Ombros</title></path>
          <path d="M147 80 C159 81 169 90 172 103 C169 111 162 115 155 113 C152 103 149 92 145 84 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Ombros" onclick="selectMuscle('Ombros')"><title>Ombros</title></path>
          <path d="M76 82 C88 79 99 79 109 82 L108 116 C97 120 82 118 71 112 C69 101 71 91 76 82 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Peito" onclick="selectMuscle('Peito')"><title>Peito</title></path>
          <path d="M144 82 C132 79 121 79 111 82 L112 116 C123 120 138 118 149 112 C151 101 149 91 144 82 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Peito" onclick="selectMuscle('Peito')"><title>Peito</title></path>
          <path d="M69 115 C73 125 76 138 79 152 C81 140 82 128 83 118 C77 118 73 117 69 115 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Costas" onclick="selectMuscle('Costas')"><title>Costas</title></path>
          <path d="M151 115 C147 125 144 138 141 152 C139 140 138 128 137 118 C143 118 147 117 151 115 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Costas" onclick="selectMuscle('Costas')"><title>Costas</title></path>
          <path d="M85 119 C96 121 103 121 109 119 L109 175 C101 178 93 177 86 173 C83 156 83 137 85 119 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Core" onclick="selectMuscle('Core')"><title>Core</title></path>
          <path d="M135 119 C124 121 117 121 111 119 L111 175 C119 178 127 177 134 173 C137 156 137 137 135 119 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Core" onclick="selectMuscle('Core')"><title>Core</title></path>
          <path d="M48 106 C42 120 40 135 45 148 C50 149 56 146 60 139 C63 129 64 118 62 114 C57 113 51 110 48 106 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Braços" onclick="selectMuscle('Braços')"><title>Braços</title></path>
          <path d="M44 150 C37 166 34 184 36 198 C41 200 47 196 51 186 C55 174 58 160 59 149 C54 151 48 151 44 150 Z" fill="rgba(56,189,248,0.16)" class="muscle-part" data-part="Braços" onclick="selectMuscle('Braços')"><title>Braços</title></path>
          <path d="M172 106 C178 120 180 135 175 148 C170 149 164 146 160 139 C157 129 156 118 158 114 C163 113 169 110 172 106 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Braços" onclick="selectMuscle('Braços')"><title>Braços</title></path>
          <path d="M176 150 C183 166 186 184 184 198 C179 200 173 196 169 186 C165 174 162 160 161 149 C166 151 172 151 176 150 Z" fill="rgba(56,189,248,0.16)" class="muscle-part" data-part="Braços" onclick="selectMuscle('Braços')"><title>Braços</title></path>
          <path d="M84 176 C96 182 124 182 136 176 L140 192 C126 198 94 198 80 192 Z" fill="rgba(56,189,248,0.10)" stroke="rgba(0,240,255,0.28)" stroke-width="1" />
          <path d="M80 194 C72 216 70 246 77 272 C83 276 93 275 99 268 C104 248 106 220 106 197 C97 198 88 197 80 194 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Pernas" onclick="selectMuscle('Pernas')"><title>Pernas</title></path>
          <path d="M140 194 C148 216 150 246 143 272 C137 276 127 275 121 268 C116 248 114 220 114 197 C123 198 132 197 140 194 Z" fill="rgba(56,189,248,0.18)" class="muscle-part" data-part="Pernas" onclick="selectMuscle('Pernas')"><title>Pernas</title></path>
          <path d="M77 280 C71 298 71 322 78 344 C82 346 89 345 93 341 C98 323 101 302 98 282 C91 285 83 284 77 280 Z" fill="rgba(56,189,248,0.16)" class="muscle-part" data-part="Pernas" onclick="selectMuscle('Pernas')"><title>Pernas</title></path>
          <path d="M143 280 C149 298 149 322 142 344 C138 346 131 345 127 341 C122 323 119 302 122 282 C129 285 137 284 143 280 Z" fill="rgba(56,189,248,0.16)" class="muscle-part" data-part="Pernas" onclick="selectMuscle('Pernas')"><title>Pernas</title></path>
          <ellipse cx="38" cy="208" rx="6" ry="9" fill="rgba(56,189,248,0.10)" stroke="rgba(0,240,255,0.28)" stroke-width="1" />
          <ellipse cx="182" cy="208" rx="6" ry="9" fill="rgba(56,189,248,0.10)" stroke="rgba(0,240,255,0.28)" stroke-width="1" />
          <ellipse cx="83" cy="356" rx="11" ry="6" fill="rgba(56,189,248,0.10)" stroke="rgba(0,240,255,0.28)" stroke-width="1" />
          <ellipse cx="137" cy="356" rx="11" ry="6" fill="rgba(56,189,248,0.10)" stroke="rgba(0,240,255,0.28)" stroke-width="1" />
        </svg>

        <div class="flex flex-wrap items-center justify-center gap-3 text-[10px] font-monoHud text-slate-300">
          <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>Recuperado</span>
          <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-orange-400"></span>Cansado (&lt;48h)</span>
          <span class="inline-flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-full bg-red-400"></span>Pós-treino (≤24h)</span>
        </div>
        <p id="selected-muscle-label" class="font-monoHud text-xs uppercase tracking-widest text-cyan-300">Exibindo: Ficha do dia</p>

        <div class="w-full pt-3 border-t border-cyan-500/15 space-y-2">
          <h4 class="font-monoHud text-[11px] uppercase tracking-widest text-slate-400">Volume Semanal (Séries Feitas)</h4>
          <div id="weekly-volume-grid" class="grid grid-cols-2 gap-1.5 text-[11px]"></div>
        </div>

        <div class="w-full pt-3 border-t border-cyan-500/15 space-y-2">
          <h4 class="font-monoHud text-[11px] uppercase tracking-widest text-slate-400">Últimos Treinos</h4>
          <div id="session-history-list" class="space-y-1.5"></div>
        </div>
      </div>

      <div class="glass-panel rounded-2xl p-5 lg:col-span-2 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <div>
            <h3 id="current-split-title" class="font-hud text-base font-semibold text-white">Treino do Dia</h3>
            <p id="weekly-volume-info" class="font-monoHud text-xs text-slate-400 mt-0.5"></p>
          </div>
          <span id="workout-progress-badge" class="font-monoHud text-xs px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 shrink-0">0/0</span>
        </div>
        <div id="workout-list" class="space-y-3"></div>
      </div>
    </div>
  `;
}

function saveWeightMemory(exId, setIdx, w, r) {
  ensureWorkoutState();
  const wm = appState.workoutSystem.weightMemory;
  if (!wm[exId]) wm[exId] = { w: '', r: '', sets: [], updatedAt: getTodayISO(), bestW: 0 };
  if (w !== '' && w !== undefined && w !== null) {
    const numW = Number(w);
    wm[exId].w = numW;
    if (numW > (Number(wm[exId].bestW) || 0)) wm[exId].bestW = numW;
  }
  if (r !== '' && r !== undefined && r !== null) wm[exId].r = r;
  while (wm[exId].sets.length <= setIdx) wm[exId].sets.push({ w: wm[exId].w || '', r: wm[exId].r || '' });
  if (w !== '' && w !== undefined && w !== null) wm[exId].sets[setIdx].w = Number(w);
  if (r !== '' && r !== undefined && r !== null) wm[exId].sets[setIdx].r = r;
  wm[exId].updatedAt = getTodayISO();
}

function getEffectiveSetValue(exId, setIdx, field) {
  const ws = appState.workoutSystem;
  const curVal = ws.logs[exId]?.current?.[setIdx]?.[field];
  if (curVal !== undefined && curVal !== '') return curVal;
  const memSetVal = ws.weightMemory?.[exId]?.sets?.[setIdx]?.[field];
  if (memSetVal !== undefined && memSetVal !== '') return memSetVal;
  const memBaseVal = ws.weightMemory?.[exId]?.[field];
  if (memBaseVal !== undefined && memBaseVal !== '') return memBaseVal;
  return '';
}

function computeExerciseMetrics(ex) {
  const cur = appState.workoutSystem.logs[ex.id]?.current || [];
  let sets = 0, reps = 0, tonnage = 0, isoSec = 0;
  cur.forEach((s, idx) => {
    if (!s?.done) return;
    sets++;
    if (ex.timed) {
      isoSec += parseInt(String(s.r || ex.holdSec || 0).replace(/[^\d]/g, ''), 10) || Number(ex.holdSec || 0);
    } else {
      const r = Number(s.r !== '' && s.r !== undefined ? s.r : getEffectiveSetValue(ex.id, idx, 'r')) || 0;
      const w = Number(s.w !== '' && s.w !== undefined ? s.w : getEffectiveSetValue(ex.id, idx, 'w')) || 0;
      reps += r;
      tonnage += w * r;
    }
  });
  return { sets, reps, tonnage: Math.round(tonnage), isoSec };
}

function computeTotals(filterSplit = null) {
  let sets = 0, reps = 0, tonnage = 0, isoSec = 0;
  window.EXERCISES_DATA.forEach(ex => {
    if (filterSplit && ex.split !== filterSplit) return;
    const m = computeExerciseMetrics(ex);
    sets += m.sets;
    reps += m.reps;
    tonnage += m.tonnage;
    isoSec += m.isoSec;
  });
  return { sets, reps, tonnage, isoSec };
}

function selectDay(dayKey) {
  selectedDayKey = dayKey;
  selectedMuscle = 'Todos';
  renderWorkout();
}

function setReadiness(mode) {
  ensureWorkoutState();
  appState.workoutSystem.readiness = mode;
  saveState();
  renderWorkout();
  showToast(`Estado: ${READINESS_MODES[mode].label}`);
}

function toggleExerciseExpand(exId) {
  expandedExercises[exId] = !expandedExercises[exId];
  renderWorkout();
}

function repeatLastSession(exId) {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  const mem = ws.weightMemory?.[exId];
  const last = ws.logs[exId]?.last;
  if (!ws.logs[exId]) ws.logs[exId] = { last: [], current: [], effort: null };
  if (mem?.sets?.length) {
    ws.logs[exId].current = mem.sets.map(s => ({ w: s.w ?? mem.w ?? '', r: s.r ?? mem.r ?? '', done: false }));
  } else if (last?.length) {
    ws.logs[exId].current = last.map(s => ({ w: s.w ?? '', r: s.r ?? '', done: false }));
  } else {
    showToast('Nenhuma carga salva na memória ainda.');
    return;
  }
  saveState();
  renderWorkout();
  showToast('Cargas da memória aplicadas.');
}

function stepSetValue(exId, setIdx, field, delta) {
  ensureWorkoutState();
  if (!appState.workoutSystem.logs[exId]) appState.workoutSystem.logs[exId] = { last: [], current: [], effort: null };
  const cur = appState.workoutSystem.logs[exId].current;
  while (cur.length <= setIdx) cur.push({ w: '', r: '', done: false });
  const base = Number(getEffectiveSetValue(exId, setIdx, field) || 0);
  const next = Math.max(0, +(base + delta).toFixed(1));
  cur[setIdx][field] = next;
  saveWeightMemory(exId, setIdx, field === 'w' ? next : cur[setIdx].w, field === 'r' ? next : cur[setIdx].r);
  saveState();
  renderWorkout();
}

function setExerciseEffort(exId, effortKey) {
  ensureWorkoutState();
  if (!appState.workoutSystem.logs[exId]) appState.workoutSystem.logs[exId] = { last: [], current: [], effort: null };
  appState.workoutSystem.logs[exId].effort = appState.workoutSystem.logs[exId].effort === effortKey ? null : effortKey;
  saveState();
  renderWorkout();
}

function markDayMissed(dayKey) {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  const idx = WEEK_DAYS.findIndex(d => d.key === dayKey);
  if (idx < 0) return;
  const splitToMove = ws.schedule[dayKey];
  if (!splitToMove || splitToMove === 'OFF') {
    showToast('Este dia já está como descanso/OFF.');
    return;
  }
  const dayLabel = WEEK_DAYS[idx].full;
  if (!confirm(`Marcar ${dayLabel} (Ficha ${splitToMove}) como falta e realocar os treinos pendentes?`)) return;

  pushUndoSnapshot(`Falta em ${dayLabel}`);

  const pending = [];
  for (let i = idx; i < WEEK_DAYS.length; i++) {
    const k = WEEK_DAYS[i].key;
    if (ws.schedule[k] && ws.schedule[k] !== 'OFF' && !ws.doneDays.includes(k)) pending.push(ws.schedule[k]);
  }
  ws.schedule[dayKey] = 'OFF';
  if (!ws.missedDays.includes(dayKey)) ws.missedDays.push(dayKey);

  let p = 0;
  for (let i = idx + 1; i < WEEK_DAYS.length; i++) {
    const k = WEEK_DAYS[i].key;
    ws.schedule[k] = p < pending.length ? pending[p++] : 'OFF';
  }

  saveState();
  renderWorkout();
  showToast(`Falta registrada em ${dayLabel}. Clique em "↩ Desfazer" ou "↺ Restaurar dia" para voltar atrás.`);
}

function finishCurrentDay() {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  const split = ws.schedule[selectedDayKey];
  if (!split || split === 'OFF') {
    showToast('Nenhum treino alocado para este dia.');
    return;
  }
  const dayObj = WEEK_DAYS.find(d => d.key === selectedDayKey);
  pushUndoSnapshot(`Conclusão de ${dayObj?.full || selectedDayKey}`);
  if (!ws.doneDays.includes(selectedDayKey)) ws.doneDays.push(selectedDayKey);

  const todayISO = getTodayISO();
  const muscles = SPLIT_META[split]?.muscles || [];
  muscles.forEach(m => { ws.muscleLastTrained[m] = todayISO; });

  const dayM = computeTotals(split);
  if (dayM.sets > 0) {
    ws.sessionHistory.push({ date: todayISO, split, readiness: ws.readiness || 'ok', ...dayM });
  }

  window.EXERCISES_DATA.filter(e => e.split === split).forEach(ex => {
    const log = ws.logs[ex.id];
    if (log?.current?.length) {
      log.last = log.current.map((s, idx) => {
        const effW = s.w !== '' && s.w !== undefined ? s.w : getEffectiveSetValue(ex.id, idx, 'w');
        const effR = s.r !== '' && s.r !== undefined ? s.r : getEffectiveSetValue(ex.id, idx, 'r');
        saveWeightMemory(ex.id, idx, effW, effR);
        return { w: effW || 0, r: effR || 0 };
      });
    }
    if (!appState.completedWorkouts.includes(ex.id)) appState.completedWorkouts.push(ex.id);
  });

  saveState();
  renderWorkout();
  showToast(`Dia concluído! ${muscles.join(', ')} em recuperação.`);
}

function resetWeeklySchedule() {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  pushUndoSnapshot('Resetar semana');
  ws.schedule = { ...DEFAULT_SCHEDULE };
  ws.missedDays = [];
  ws.doneDays = [];
  appState.completedWorkouts = [];
  Object.keys(ws.logs).forEach(exId => {
    const mem = ws.weightMemory?.[exId];
    if (ws.logs[exId]?.current) {
      ws.logs[exId].current = ws.logs[exId].current.map((s, i) => ({
        w: s.w !== '' && s.w !== undefined ? s.w : (mem?.sets?.[i]?.w ?? mem?.w ?? ''),
        r: s.r !== '' && s.r !== undefined ? s.r : (mem?.sets?.[i]?.r ?? mem?.r ?? ''),
        done: false
      }));
    }
  });
  saveState();
  renderWorkout();
  showToast('Semana resetada! Sua memória de pesos foi preservada.');
}

function selectMuscle(muscle) {
  selectedMuscle = muscle;
  renderWorkout();
}

function getMuscleFatigueInfo(muscle) {
  const iso = appState.workoutSystem?.muscleLastTrained?.[muscle];
  if (!iso) return { cls: '', label: `${muscle}: recuperado` };
  const diffHours = (new Date(getTodayISO()) - new Date(iso)) / (1000 * 60 * 60);
  if (diffHours >= 0 && diffHours <= 24) return { cls: 'muscle-sore', label: `${muscle}: pós-treino (≤24h)` };
  if (diffHours > 24 && diffHours <= 48) return { cls: 'muscle-fatigued', label: `${muscle}: cansado (${Math.max(0, Math.round(48 - diffHours))}h p/ recuperar)` };
  return { cls: '', label: `${muscle}: recuperado` };
}

function getAdjustedSets(baseSets) {
  const mode = READINESS_MODES[appState.workoutSystem?.readiness || 'ok'] || READINESS_MODES.ok;
  return Math.max(2, Number(baseSets) + mode.setDelta);
}

function updateSetField(exId, setIdx, field, val) {
  ensureWorkoutState();
  if (!appState.workoutSystem.logs[exId]) appState.workoutSystem.logs[exId] = { last: [], current: [], effort: null };
  const cur = appState.workoutSystem.logs[exId].current;
  while (cur.length <= setIdx) cur.push({ w: '', r: '', done: false });
  cur[setIdx][field] = val;
  saveWeightMemory(exId, setIdx, field === 'w' ? val : cur[setIdx].w, field === 'r' ? val : cur[setIdx].r);
  saveState();
}

function toggleSetDone(exId, setIdx, restSec) {
  ensureWorkoutState();
  if (!appState.workoutSystem.logs[exId]) appState.workoutSystem.logs[exId] = { last: [], current: [], effort: null };
  const cur = appState.workoutSystem.logs[exId].current;
  while (cur.length <= setIdx) cur.push({ w: '', r: '', done: false });
  if (!cur[setIdx].done) {
    const effW = getEffectiveSetValue(exId, setIdx, 'w');
    const effR = getEffectiveSetValue(exId, setIdx, 'r');
    if (effW !== '') cur[setIdx].w = effW;
    if (effR !== '') cur[setIdx].r = effR;
    if (effW !== '' || effR !== '') saveWeightMemory(exId, setIdx, effW, effR);
  }
  cur[setIdx].done = !cur[setIdx].done;
  if (cur[setIdx].done) {
    const extraRest = appState.workoutSystem.readiness === 'lowfood' ? 15 : 0;
    const ex = window.EXERCISES_DATA.find(item => item.id === exId);
    startTimer({ seconds: (restSec || 60) + extraRest, mode: 'rest', label: `DESCANSO • ${ex ? ex.name : ''}`.slice(0, 28), exId, setIdx });
  }
  saveState();
  renderWorkout();
}

function openQuickRestTimer() {
  const extraRest = appState.workoutSystem?.readiness === 'lowfood' ? 15 : 0;
  startTimer({ seconds: 60 + extraRest, mode: 'rest', label: 'DESCANSO RÁPIDO', exId: null, setIdx: null });
}

function startExerciseTimer(exId, setIdx) {
  const ex = window.EXERCISES_DATA.find(item => item.id === exId);
  if (!ex) return;
  startTimer({ seconds: Number(ex.holdSec || 45), mode: 'exercise', label: `EXERCÍCIO • ${ex.name}`.slice(0, 28), exId, setIdx });
}

function startTimer({ seconds, mode, label, exId, setIdx }) {
  ensureFloatingTimerElement();
  stopTimer(true);
  const total = Math.max(1, Number(seconds || 60));
  timerState = { interval: null, totalSeconds: total, secondsLeft: total, paused: false, mode: mode || 'rest', exId: exId || null, setIdx: setIdx ?? null, label: label || 'DESCANSO' };
  const box = document.getElementById('floating-rest-timer');
  const badge = document.getElementById('timer-mode-badge');
  const pauseBtn = document.getElementById('timer-pause-btn');
  if (box) box.classList.remove('hidden');
  if (badge) {
    badge.textContent = timerState.label;
    badge.className = mode === 'exercise'
      ? 'font-monoHud text-[11px] uppercase tracking-wider text-amber-300 block truncate'
      : 'font-monoHud text-[11px] uppercase tracking-wider text-cyan-300 block truncate';
  }
  if (pauseBtn) pauseBtn.textContent = 'Pausar';
  updateTimerDisplay();
  timerState.interval = setInterval(tickTimer, 1000);
}

function tickTimer() {
  if (timerState.paused) return;
  timerState.secondsLeft--;
  if (timerState.secondsLeft <= 0) completeTimerNow();
  else updateTimerDisplay();
}

function togglePauseTimer() {
  if (!timerState.interval) return;
  timerState.paused = !timerState.paused;
  const pauseBtn = document.getElementById('timer-pause-btn');
  if (pauseBtn) pauseBtn.textContent = timerState.paused ? 'Retomar' : 'Pausar';
}

function addTimerSeconds(sec) {
  timerState.secondsLeft += sec;
  timerState.totalSeconds = Math.max(timerState.totalSeconds, timerState.secondsLeft);
  updateTimerDisplay();
}

function completeTimerNow() {
  const { mode, exId, setIdx } = timerState;
  stopTimer(true);
  if (mode === 'exercise' && exId !== null && setIdx !== null) {
    ensureWorkoutState();
    if (!appState.workoutSystem.logs[exId]) appState.workoutSystem.logs[exId] = { last: [], current: [], effort: null };
    const cur = appState.workoutSystem.logs[exId].current;
    while (cur.length <= setIdx) cur.push({ w: '', r: '', done: false });
    cur[setIdx].done = true;
    const ex = window.EXERCISES_DATA.find(item => item.id === exId);
    const extraRest = appState.workoutSystem.readiness === 'lowfood' ? 15 : 0;
    if (!cur[setIdx].r) cur[setIdx].r = `${ex?.holdSec || 45}s`;
    saveWeightMemory(exId, setIdx, cur[setIdx].w, cur[setIdx].r);
    saveState();
    renderWorkout();
    showToast('Série cronometrada concluída! Iniciando descanso.');
    startTimer({ seconds: (ex?.restSec || 45) + extraRest, mode: 'rest', label: `DESCANSO • ${ex ? ex.name : ''}`.slice(0, 28), exId, setIdx });
  } else {
    showToast('Descanso finalizado! Próxima série.');
  }
}

function stopTimer(silent = false) {
  if (timerState.interval) clearInterval(timerState.interval);
  timerState.interval = null;
  timerState.paused = false;
  const box = document.getElementById('floating-rest-timer');
  if (box) box.classList.add('hidden');
  if (!silent) showToast('Timer pulado.');
}

function updateTimerDisplay() {
  const disp = document.getElementById('rest-timer-display');
  const bar = document.getElementById('timer-progress-bar');
  if (disp) disp.textContent = `${String(Math.floor(timerState.secondsLeft / 60)).padStart(2, '0')}:${String(timerState.secondsLeft % 60).padStart(2, '0')}`;
  if (bar) {
    bar.style.width = `${Math.max(0, Math.min(100, (timerState.secondsLeft / Math.max(1, timerState.totalSeconds)) * 100))}%`;
    bar.className = timerState.mode === 'exercise' ? 'h-full bg-amber-400 transition-all duration-500' : 'h-full bg-cyan-400 transition-all duration-500';
  }
}

function renderMetricsPanel() {
  const container = document.getElementById('workout-metrics-bar');
  if (!container) return;
  const ws = appState.workoutSystem;
  const activeSplit = ws.schedule[selectedDayKey] || 'OFF';
  const dayM = activeSplit === 'OFF' ? { sets: 0, reps: 0, tonnage: 0, isoSec: 0 } : computeTotals(activeSplit);
  const weekM = computeTotals(null);
  container.innerHTML = `
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-cyan-500/15">
      <div class="p-2.5 rounded-xl bg-[#030712]/55 border border-cyan-500/15">
        <span class="font-monoHud text-[10px] uppercase text-slate-400 block">Reps (Dia / Sem.)</span>
        <span class="font-monoHud text-sm font-bold text-cyan-300">${dayM.reps} / ${weekM.reps}</span>
      </div>
      <div class="p-2.5 rounded-xl bg-[#030712]/55 border border-cyan-500/15">
        <span class="font-monoHud text-[10px] uppercase text-slate-400 block">Tonelagem (Dia)</span>
        <span class="font-monoHud text-sm font-bold text-emerald-300">${dayM.tonnage.toLocaleString('pt-BR')} kg</span>
      </div>
      <div class="p-2.5 rounded-xl bg-[#030712]/55 border border-cyan-500/15">
        <span class="font-monoHud text-[10px] uppercase text-slate-400 block">Tonelagem Semana</span>
        <span class="font-monoHud text-sm font-bold text-white">${weekM.tonnage.toLocaleString('pt-BR')} kg</span>
      </div>
      <div class="p-2.5 rounded-xl bg-[#030712]/55 border border-cyan-500/15">
        <span class="font-monoHud text-[10px] uppercase text-slate-400 block">Isometria (Sem.)</span>
        <span class="font-monoHud text-sm font-bold text-amber-300">${weekM.isoSec}s</span>
      </div>
    </div>
  `;
  const histBox = document.getElementById('session-history-list');
  if (!histBox) return;
  const hist = (ws.sessionHistory || []).slice(-5).reverse();
  histBox.innerHTML = hist.length
    ? hist.map(h => `
      <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#030712]/55 border border-cyan-500/15 text-[11px]">
        <span class="text-slate-300 font-monoHud">${h.date} • Ficha ${h.split}</span>
        <span class="text-cyan-300 font-monoHud font-bold">${h.reps} reps • ${Number(h.tonnage || 0).toLocaleString('pt-BR')} kg</span>
      </div>`).join('')
    : '<p class="text-[11px] text-slate-500">Conclua um dia para começar seu histórico.</p>';
}

function renderWeeklyVolumeSummary() {
  const grid = document.getElementById('weekly-volume-grid');
  if (!grid) return;
  const ws = appState.workoutSystem;
  const muscles = ['Peito', 'Costas', 'Pernas', 'Ombros', 'Braços', 'Core'];
  const counts = { Peito: 0, Costas: 0, Pernas: 0, Ombros: 0, Braços: 0, Core: 0 };
  window.EXERCISES_DATA.forEach(ex => {
    const doneCount = (ws.logs[ex.id]?.current || []).filter(s => s?.done).length;
    if (counts[ex.muscle] !== undefined) counts[ex.muscle] += doneCount;
  });
  grid.innerHTML = muscles.map(m => `
    <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#030712]/55 border border-cyan-500/15">
      <span class="text-slate-300">${m}</span>
      <span class="font-monoHud font-bold text-cyan-300">${counts[m]} séries</span>
    </div>`).join('');
}

function getSplitProgress(split) {
  if (!split || split === 'OFF') return 0;
  const exs = window.EXERCISES_DATA.filter(e => e.split === split);
  if (!exs.length) return 0;
  let total = 0, done = 0;
  exs.forEach(ex => {
    const adj = getAdjustedSets(ex.sets);
    total += adj;
    const cur = appState.workoutSystem.logs[ex.id]?.current || [];
    for (let i = 0; i < adj; i++) if (cur[i]?.done) done++;
  });
  return Math.round((done / Math.max(1, total)) * 100);
}

function renderWorkout() {
  ensureWorkoutState();
  const ws = appState.workoutSystem;
  const activeSplit = ws.schedule[selectedDayKey] || 'OFF';
  const isSelectedMissed = ws.missedDays.includes(selectedDayKey) || activeSplit === 'OFF';

  const restoreBtn = document.getElementById('restore-day-btn');
  if (restoreBtn) restoreBtn.classList.toggle('hidden', !isSelectedMissed);

  const allUndoBtns = document.querySelectorAll('#persistent-undo-btn');
  for (let i = 1; i < allUndoBtns.length; i++) allUndoBtns[i].remove();
  const undoBtn = allUndoBtns[0] || null;
  if (undoBtn) {
    undoBtn.classList.toggle('hidden', !ws.undoStack.length);
    undoBtn.textContent = `↩ Desfazer (${ws.undoStack.length})`;
  }

  const chipsEl = document.getElementById('readiness-chips');
  if (chipsEl) {
    chipsEl.innerHTML = Object.entries(READINESS_MODES).map(([key, cfg]) => {
      const active = (ws.readiness || 'ok') === key;
      const cls = active ? `${cfg.chipCls} ring-1 ring-white/40` : 'bg-slate-900/60 border-slate-700 text-slate-400 hover:text-slate-200';
      return `<button onclick="setReadiness('${key}')" class="min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${cls}">${cfg.icon} ${cfg.label}</button>`;
    }).join('');
  }
  const rNote = document.getElementById('readiness-note');
  if (rNote) rNote.textContent = READINESS_MODES[ws.readiness || 'ok']?.note || '';

  const bar = document.getElementById('week-schedule-bar');
  if (bar) {
    bar.innerHTML = WEEK_DAYS.map(d => {
      const split = ws.schedule[d.key] || 'OFF';
      const isActive = d.key === selectedDayKey;
      const isMissed = ws.missedDays.includes(d.key);
      const isDone = ws.doneDays.includes(d.key);
      const pct = isDone ? 100 : getSplitProgress(split);
      let style = 'bg-slate-900/60 border-slate-700/70 text-slate-300';
      if (isDone) style = 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200';
      else if (isMissed) style = 'bg-amber-500/15 border-amber-400/35 text-amber-200';
      if (isActive) style += ' ring-2 ring-cyan-400/80';
      return `
        <button onclick="selectDay('${d.key}')" class="rounded-xl border px-2 py-2 text-center transition space-y-1 ${style}">
          <div class="font-monoHud text-xs uppercase font-bold">${d.label}</div>
          <div class="text-[10px] truncate">${split === 'OFF' ? 'OFF' : `Ficha ${split}`}</div>
          <div class="w-full h-1 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${isDone ? 'bg-emerald-400' : 'bg-cyan-400'}" style="width:${pct}%"></div></div>
        </button>`;
    }).join('');
  }

  document.querySelectorAll('.muscle-part').forEach(part => {
    const m = part.dataset.part;
    const info = getMuscleFatigueInfo(m);
    part.classList.remove('muscle-active', 'muscle-fatigued', 'muscle-sore');
    if (info.cls) part.classList.add(info.cls);
    if (selectedMuscle !== 'Todos' && m === selectedMuscle) part.classList.add('muscle-active');
    const tipEl = part.querySelector('title');
    if (tipEl) tipEl.textContent = info.label;
  });

  document.querySelectorAll('.muscle-filter-btn').forEach(btn => {
    const active = btn.dataset.muscle === selectedMuscle;
    btn.className = active
      ? 'muscle-filter-btn px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-500/20 border border-cyan-400/40 text-cyan-200'
      : 'muscle-filter-btn px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-800/70 border border-slate-700 text-slate-300';
  });

  renderWeeklyVolumeSummary();
  renderMetricsPanel();

  const filtered = selectedMuscle !== 'Todos'
    ? window.EXERCISES_DATA.filter(ex => ex.muscle === selectedMuscle)
    : window.EXERCISES_DATA.filter(ex => ex.split === activeSplit);

  let doneSets = 0, totalSets = 0;
  filtered.forEach(ex => {
    const adj = getAdjustedSets(ex.sets);
    totalSets += adj;
    const cur = ws.logs[ex.id]?.current || [];
    for (let i = 0; i < adj; i++) if (cur[i]?.done) doneSets++;
  });

  const finishBtn = document.getElementById('finish-day-btn');
  if (finishBtn) finishBtn.classList.toggle('btn-ready-glow', totalSets > 0 && doneSets === totalSets && !ws.doneDays.includes(selectedDayKey));

  const titleEl = document.getElementById('current-split-title');
  const labelEl = document.getElementById('selected-muscle-label');
  const volEl = document.getElementById('weekly-volume-info');
  const badge = document.getElementById('workout-progress-badge');

  if (titleEl) {
    const dayObj = WEEK_DAYS.find(d => d.key === selectedDayKey);
    titleEl.textContent = selectedMuscle !== 'Todos' ? `Filtro: ${selectedMuscle}` : `${dayObj?.full || ''} — ${activeSplit === 'OFF' ? 'Descanso / Falta' : `Ficha ${activeSplit} (${SPLIT_META[activeSplit]?.title})`}`;
  }
  if (labelEl) labelEl.textContent = selectedMuscle !== 'Todos' ? `Exibindo: ${selectedMuscle}` : `Exibindo: Ficha ${activeSplit}`;
  if (badge) badge.textContent = `${doneSets}/${totalSets} séries`;
  if (volEl) volEl.textContent = `Séries ajustadas pelo estado atual (${READINESS_MODES[ws.readiness || 'ok'].label})`;

  const list = document.getElementById('workout-list');
  if (!list) return;
  if (!filtered.length) {
    list.innerHTML = `<div class="p-4 rounded-xl bg-[#030712]/50 border border-amber-400/25 space-y-2"><p class="text-sm text-amber-200">Nenhum exercício alocado para este dia.</p><button onclick="restoreDayToDefault('${selectedDayKey}')" class="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">↺ Restaurar Ficha ${DEFAULT_SCHEDULE[selectedDayKey]}</button></div>`;
    return;
  }

  list.innerHTML = filtered.map(ex => {
    const adjSets = getAdjustedSets(ex.sets);
    const log = ws.logs[ex.id] || { last: [], current: [], effort: null };
    const mem = ws.weightMemory?.[ex.id];
    const m = computeExerciseMetrics(ex);
    const pr = mem?.bestW ? Number(mem.bestW) : 0;
    const isExpanded = !!expandedExercises[ex.id];
    const doneCount = Array.from({ length: adjSets }).filter((_, i) => log.current?.[i]?.done).length;
    const nextPendingIdx = Array.from({ length: adjSets }).findIndex((_, i) => !log.current?.[i]?.done);

    const memBadge = mem && (mem.w !== '' || mem.r !== '')
      ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-monoHud bg-cyan-500/10 border border-cyan-400/25 text-cyan-200">Memória: ${ex.timed ? `${mem.r || ex.holdSec}s` : `${mem.w || 0} kg × ${mem.r || 0}`}</span>`
      : '';
    const metricLine = ex.timed
      ? `<p class="font-monoHud text-[10px] text-emerald-300/90">Feito hoje: ${m.isoSec}s acumulados</p>`
      : `<p class="font-monoHud text-[10px] text-emerald-300/90">Feito hoje: ${m.reps} reps • ${m.tonnage.toLocaleString('pt-BR')} kg${pr ? ` • PR: ${pr} kg` : ''}</p>`;

    const indicesToShow = isExpanded ? Array.from({ length: adjSets }, (_, i) => i) : (nextPendingIdx >= 0 ? [nextPendingIdx] : [adjSets - 1]);

    const setsHtml = indicesToShow.map(i => {
      const s = log.current?.[i] || {};
      const valW = getEffectiveSetValue(ex.id, i, 'w');
      const valR = getEffectiveSetValue(ex.id, i, 'r');
      if (ex.timed) {
        return `<div class="flex flex-wrap items-center gap-2 text-xs"><span class="font-monoHud text-slate-400 w-7">S${i + 1}</span><button onclick="startExerciseTimer('${ex.id}', ${i})" class="min-h-[40px] px-3 rounded-xl font-semibold bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 transition">⏱ Cronometrar ${ex.holdSec || 45}s</button><button onclick="toggleSetDone('${ex.id}', ${i}, ${ex.restSec || 45})" class="min-h-[40px] px-3.5 rounded-xl font-semibold border transition ${s.done ? 'bg-cyan-400 border-cyan-400 text-[#030712]' : 'bg-slate-800/70 border-cyan-500/25 text-cyan-200 hover:bg-cyan-500/15'}">${s.done ? 'Feito' : 'Marcar'}</button></div>`;
      }
      return `<div class="flex flex-wrap items-center gap-2 text-xs"><span class="font-monoHud text-slate-400 w-7">S${i + 1}</span><div class="flex items-center gap-1"><button onclick="stepSetValue('${ex.id}', ${i}, 'w', -2.5)" class="min-h-[40px] w-8 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold">-</button><input type="number" inputmode="decimal" step="0.5" placeholder="kg" value="${valW}" onchange="updateSetField('${ex.id}', ${i}, 'w', this.value)" class="hud-input min-h-[40px] rounded-lg px-2 w-16 text-xs text-center" /><button onclick="stepSetValue('${ex.id}', ${i}, 'w', 2.5)" class="min-h-[40px] w-8 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold">+</button></div><div class="flex items-center gap-1"><button onclick="stepSetValue('${ex.id}', ${i}, 'r', -1)" class="min-h-[40px] w-8 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold">-</button><input type="number" inputmode="numeric" placeholder="reps" value="${valR}" onchange="updateSetField('${ex.id}', ${i}, 'r', this.value)" class="hud-input min-h-[40px] rounded-lg px-2 w-14 text-xs text-center" /><button onclick="stepSetValue('${ex.id}', ${i}, 'r', 1)" class="min-h-[40px] w-8 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-bold">+</button></div><button onclick="toggleSetDone('${ex.id}', ${i}, ${ex.restSec || 60})" class="min-h-[40px] px-3.5 rounded-xl font-semibold border transition ${s.done ? 'bg-cyan-400 border-cyan-400 text-[#030712]' : 'bg-slate-800/70 border-cyan-500/25 text-cyan-200 hover:bg-cyan-500/15'}">${s.done ? 'Feito' : 'Marcar'}</button></div>`;
    }).join('');

    const effortHtml = EFFORT_OPTIONS.map(opt => {
      const selected = log.effort === opt.key;
      const cls = selected ? `${opt.cls} ring-1 ring-white/40` : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200';
      return `<button onclick="setExerciseEffort('${ex.id}', '${opt.key}')" class="min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${cls}">${opt.label}</button>`;
    }).join('');

    const subsText = ex.substitutes?.length ? `Subst.: ${ex.substitutes.join(', ')}` : '';
    return `
      <div class="p-4 rounded-xl bg-[#030712]/50 border ${doneCount === adjSets ? 'border-emerald-400/40' : 'border-cyan-500/15'} space-y-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 space-y-1">
            <p class="text-sm font-semibold text-white">${ex.name} <span class="font-monoHud text-xs text-cyan-300 ml-1">${doneCount}/${adjSets}</span></p>
            <p class="font-monoHud text-[11px] text-cyan-300/80">${ex.muscle} • ${adjSets}x${ex.repRange} • Desc. ${ex.restSec}s • Tempo ${ex.tempo}</p>
            ${memBadge}
            ${metricLine}
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            ${(mem || log.last?.length) ? `<button onclick="repeatLastSession('${ex.id}')" class="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700">Repetir</button>` : ''}
            <button onclick="openExerciseModal('${ex.id}')" class="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold bg-cyan-500/10 border border-cyan-400/25 text-cyan-200 hover:bg-cyan-500/20">Execução</button>
          </div>
        </div>
        <div class="space-y-2">${setsHtml}</div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-cyan-500/10">
          <button onclick="toggleExerciseExpand('${ex.id}')" class="text-[11px] font-semibold text-cyan-300 hover:underline">${isExpanded ? 'Mostrar só próxima série' : `Ver todas as ${adjSets} séries`}</button>
          <div class="flex items-center gap-1.5"><span class="font-monoHud text-[10px] uppercase tracking-wider text-slate-400">Esforço:</span>${effortHtml}</div>
        </div>
        ${(!ex.timed && log.effort === 'easy') ? `<p class="progression-hint-addon text-[11px] text-emerald-300 font-monoHud">↑ Esforço fácil: considere subir +2.5 kg na próxima sessão.</p>` : ''}${subsText ? `<p class="text-[11px] text-slate-500">${subsText}</p>` : ''}
      </div>`;
  }).join('');
}

// ===== MODAL: SVG PADRÃO + ALTERNATIVA GIF/FRAMES DO GITHUB =====
const GITHUB_DB_MAP = {
  ex1:  'Barbell_Bench_Press_-_Medium_Grip',
  ex2:  'Cable_Crossover',
  ex3:  'Wide-Grip_Lat_Pulldown',
  ex4:  'Seated_Cable_Rows',
  ex5:  'Barbell_Squat',
  ex6:  'Leg_Extensions',
  ex7:  'Dumbbell_Shoulder_Press',
  ex8:  'Side_Lateral_Raise',
  ex9:  'Barbell_Curl',
  ex10: 'Triceps_Pushdown_-_Rope_Attachment',
  ex11: 'Plank'
};

let modalViewMode = 'svg'; // 'svg' | 'github'
let ghLoopTimer = null;
let ghFrame = 0;

function stopGhLoop() {
  if (ghLoopTimer) {
    clearInterval(ghLoopTimer);
    ghLoopTimer = null;
  }
}

function renderModalVisual(ex) {
  stopGhLoop();
  const animBox = document.getElementById('modal-ex-anim');
  const toggleBtn = document.getElementById('modal-toggle-view-btn');
  if (!animBox) return;

  const ghId = GITHUB_DB_MAP[ex.id];
  if (toggleBtn) {
    toggleBtn.classList.toggle('hidden', !ghId);
    toggleBtn.textContent = modalViewMode === 'svg' ? 'Alternar p/ GitHub' : 'Alternar p/ SVG';
  }

  if (modalViewMode === 'github' && ghId) {
    const baseUrl = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${ghId}`;
    ghFrame = 0;
    animBox.innerHTML = `
      <div class="w-full flex flex-col items-center gap-2">
        <div class="w-full max-w-[260px] h-40 rounded-xl overflow-hidden bg-slate-950 border border-cyan-500/30 flex items-center justify-center">
          <img id="gh-exec-img" src="${baseUrl}/0.jpg" alt="${ex.name}" class="w-full h-full object-contain"
               onerror="stopGhLoop(); this.parentElement.innerHTML='<p class=\\'text-xs text-slate-400 px-3 text-center\\'>Falha ao carregar imagem do GitHub. Volte para o SVG.</p>';" />
        </div>
        <div class="flex items-center gap-2 text-[10px] font-monoHud text-cyan-300">
          <span id="gh-frame-label">Início (0)</span>
          <button onclick="setModalGhFrame('${baseUrl}', 0)" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">0</button>
          <button onclick="setModalGhFrame('${baseUrl}', 1)" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">1</button>
        </div>
      </div>
    `;
    ghLoopTimer = setInterval(() => {
      ghFrame = ghFrame === 0 ? 1 : 0;
      setModalGhFrame(baseUrl, ghFrame);
    }, 1000);
    return;
  }

  const clsMap = { bench: 'bio-bench', squat: 'bio-squat', row: 'bio-row', curl: 'bio-curl', lat: 'bio-lat-l' };
  const animCls = clsMap[ex.anim] || 'bio-bench';
  animBox.innerHTML = `
    <div class="w-full h-40 flex items-center justify-center">
      <svg viewBox="0 0 220 140" class="w-52 h-36 mx-auto">
        <circle cx="110" cy="40" r="10" fill="#00F0FF" opacity="0.85" />
        <rect x="92" y="55" width="36" height="45" rx="10" fill="rgba(0,240,255,0.28)" stroke="#00F0FF" stroke-width="1.5" />
        <line x1="60" y1="78" x2="160" y2="78" stroke="#00F0FF" stroke-width="5" stroke-linecap="round" class="${animCls}" />
      </svg>
    </div>
  `;
}

function setModalGhFrame(baseUrl, frameIdx) {
  ghFrame = frameIdx;
  const img = document.getElementById('gh-exec-img');
  const lbl = document.getElementById('gh-frame-label');
  if (img) img.src = `${baseUrl}/${frameIdx}.jpg`;
  if (lbl) lbl.textContent = frameIdx === 0 ? 'Início (0)' : 'Pico (1)';
}

function toggleModalViewMode(exId) {
  const ex = window.EXERCISES_DATA.find(item => item.id === exId);
  if (!ex) return;
  modalViewMode = modalViewMode === 'svg' ? 'github' : 'svg';
  renderModalVisual(ex);
}

function openExerciseModal(id) {
  const ex = window.EXERCISES_DATA.find(item => item.id === id);
  if (!ex) return;

  modalViewMode = 'svg';
  const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.name + ' execução correta')}`;

  document.getElementById('modal-ex-name').textContent = ex.name;
  document.getElementById('modal-ex-meta').textContent = `${ex.muscle} • ${ex.repRange} • Tempo ${ex.tempo}`;

  const animBox = document.getElementById('modal-ex-anim');
  if (animBox) animBox.className = 'w-full flex items-center justify-center overflow-hidden';

  const tipEl = document.getElementById('modal-ex-tip');
  if (tipEl) {
    const subs = ex.substitutes?.length ? `Substituições: ${ex.substitutes.join(' | ')}` : '';
    tipEl.innerHTML = `
      ${subs ? `<span class="block mb-2.5">${subs}</span>` : ''}
      <span class="inline-flex flex-wrap items-center justify-center gap-2">
        <button id="modal-toggle-view-btn" onclick="toggleModalViewMode('${ex.id}')" class="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/25">Alternar p/ GitHub</button>
        <a href="${ytUrl}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-500/15 border border-rose-400/35 text-rose-200 hover:bg-rose-500/25">Ver no YouTube</a>
      </span>
    `;
  }

  renderModalVisual(ex);

  const modal = document.getElementById('exercise-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeExerciseModal() {
  stopGhLoop();
  const modal = document.getElementById('exercise-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}


// ===== MEDIDAS CORPORAIS + INTEGRAÇÃO COREBUS =====
function ensureMeasurementsArray() {
  ensureWorkoutState();
  if (!Array.isArray(appState.workoutSystem.measurements)) {
    appState.workoutSystem.measurements = [];
  }
}

function injectMeasurementsCard() {
  const sec = document.getElementById('tab-workout');
  if (!sec || document.getElementById('body-measurements-card')) return;
  const card = document.createElement('div');
  card.id = 'body-measurements-card';
  card.className = 'glass-panel hud-corners rounded-2xl p-5 space-y-4';
  card.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div>
        <h3 class="font-hud text-base font-semibold text-white">Minhas Medidas Corporais</h3>
        <p class="text-xs text-slate-400">Registre peso e circunferências para acompanhar evolução junto com os treinos.</p>
      </div>
      <span id="measurements-latest-badge" class="font-monoHud text-xs text-cyan-300"></span>
    </div>
    <form id="measurements-form" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
      <input id="meas-weight" type="number" step="0.1" placeholder="Peso (kg)" class="hud-input rounded-xl px-3 py-2 text-xs" />
      <input id="meas-height" type="number" step="1" placeholder="Altura (cm)" class="hud-input rounded-xl px-3 py-2 text-xs" />
      <input id="meas-chest" type="number" step="0.5" placeholder="Peito (cm)" class="hud-input rounded-xl px-3 py-2 text-xs" />
      <input id="meas-waist" type="number" step="0.5" placeholder="Cintura (cm)" class="hud-input rounded-xl px-3 py-2 text-xs" />
      <input id="meas-arm" type="number" step="0.5" placeholder="Braço (cm)" class="hud-input rounded-xl px-3 py-2 text-xs" />
      <input id="meas-thigh" type="number" step="0.5" placeholder="Coxa (cm)" class="hud-input rounded-xl px-3 py-2 text-xs" />
      <button type="submit" class="btn-neon rounded-xl px-3 py-2 text-xs col-span-2 sm:col-span-3 lg:col-span-1">Salvar</button>
    </form>
    <div id="measurements-history-list" class="space-y-1.5"></div>
  `;
  sec.appendChild(card);

  const form = document.getElementById('measurements-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    ensureMeasurementsArray();
    const entry = {
      id: `bm_${Date.now()}`,
      date: getTodayISO(),
      weight: document.getElementById('meas-weight').value,
      height: document.getElementById('meas-height').value,
      chest: document.getElementById('meas-chest').value,
      waist: document.getElementById('meas-waist').value,
      arm: document.getElementById('meas-arm').value,
      thigh: document.getElementById('meas-thigh').value
    };
    if (!entry.weight && !entry.height && !entry.chest && !entry.waist && !entry.arm && !entry.thigh) {
      showToast('Preencha ao menos uma medida.');
      return;
    }
    appState.workoutSystem.measurements.unshift(entry);
    form.reset();
    saveState();
    renderMeasurements();
    if (window.CoreBus) CoreBus.emit('workout:updated');
    showToast('Medidas corporais salvas.');
  });
}

function deleteMeasurement(id) {
  ensureMeasurementsArray();
  appState.workoutSystem.measurements = appState.workoutSystem.measurements.filter(m => m.id !== id);
  saveState();
  renderMeasurements();
}

function renderMeasurements() {
  ensureMeasurementsArray();
  injectMeasurementsCard();
  const list = document.getElementById('measurements-history-list');
  const badge = document.getElementById('measurements-latest-badge');
  if (!list) return;
  const items = appState.workoutSystem.measurements;
  if (badge) {
    badge.textContent = items.length && items[0].weight ? `Atual: ${items[0].weight} kg` : '';
  }
  if (!items.length) {
    list.innerHTML = '<p class="text-xs text-slate-500">Nenhuma medida registrada ainda.</p>';
    return;
  }
  list.innerHTML = items.slice(0, 8).map(m => {
    const parts = [
      m.weight ? `${m.weight}kg` : '',
      m.height ? `${m.height}cm alt.` : '',
      m.chest ? `Peito ${m.chest}` : '',
      m.waist ? `Cint. ${m.waist}` : '',
      m.arm ? `Braço ${m.arm}` : '',
      m.thigh ? `Coxa ${m.thigh}` : ''
    ].filter(Boolean).join(' • ');
    return `
      <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#030712]/55 border border-cyan-500/15 text-xs">
        <span class="font-monoHud text-slate-300">${m.date}</span>
        <span class="text-cyan-200 flex-1 truncate">${parts}</span>
        <button onclick="deleteMeasurement('${m.id}')" class="text-slate-500 hover:text-rose-400 text-[11px] shrink-0">Excluir</button>
      </div>`;
  }).join('');
}

const _origRenderWorkoutCore = renderWorkout;
renderWorkout = function() {
  _origRenderWorkoutCore();
  renderMeasurements();
  if (window.CoreBus) CoreBus.emit('workout:updated');
};


// ===== GRÁFICOS DO TREINO (MEDIDAS + PESO/REP JUNTOS E SEPARADOS) =====
let measuresChartInstance = null;
let loadRepsChartInstance = null;
let measuresMetricFilter = 'weight'; // 'weight' | 'chest' | 'waist' | 'arm' | 'thigh' | 'all_cm'
let loadRepsViewMode = 'both';       // 'both' | 'weight' | 'reps'
let loadRepsSelectedEx = 'ALL';      // 'ALL' ou ex.id

function ensureExerciseHistory() {
  ensureWorkoutState();
  if (!appState.workoutSystem.exerciseHistory || typeof appState.workoutSystem.exerciseHistory !== 'object') {
    appState.workoutSystem.exerciseHistory = {};
  }
}

function recordExerciseHistoryForSplit(split, dateISO) {
  ensureExerciseHistory();
  const ws = appState.workoutSystem;
  const exs = (window.EXERCISES_DATA || []).filter(e => e.split === split && !e.timed);
  exs.forEach(ex => {
    const cur = ws.logs[ex.id]?.current || [];
    let maxW = 0, totalReps = 0, tonnage = 0, doneCount = 0;
    cur.forEach((s, idx) => {
      if (!s?.done) return;
      const w = Number(s.w !== '' && s.w !== undefined ? s.w : getEffectiveSetValue(ex.id, idx, 'w')) || 0;
      const r = Number(s.r !== '' && s.r !== undefined ? s.r : getEffectiveSetValue(ex.id, idx, 'r')) || 0;
      if (w > maxW) maxW = w;
      totalReps += r;
      tonnage += w * r;
      doneCount++;
    });
    if (doneCount === 0) return;
    if (!Array.isArray(ws.exerciseHistory[ex.id])) ws.exerciseHistory[ex.id] = [];
    const arr = ws.exerciseHistory[ex.id];
    const existingIdx = arr.findIndex(item => item.date === dateISO);
    const entry = { date: dateISO, maxW: +maxW.toFixed(1), reps: totalReps, tonnage: Math.round(tonnage) };
    if (existingIdx >= 0) arr[existingIdx] = entry;
    else arr.push(entry);
    if (arr.length > 30) arr.shift();
  });
}

// Intercepta finishCurrentDay para alimentar exerciseHistory
const _origFinishForCharts = finishCurrentDay;
finishCurrentDay = function() {
  const ws = appState.workoutSystem;
  const split = ws?.schedule?.[selectedDayKey];
  if (split && split !== 'OFF') {
    recordExerciseHistoryForSplit(split, getTodayISO());
  }
  _origFinishForCharts();
  renderWorkoutCharts();
};

function setMeasuresChartFilter(metric) {
  measuresMetricFilter = metric;
  renderMeasuresChart();
}

function setLoadRepsView(mode) {
  loadRepsViewMode = mode;
  renderLoadRepsChart();
}

function setLoadRepsExercise(exId) {
  loadRepsSelectedEx = exId;
  renderLoadRepsChart();
}

function injectWorkoutChartsCard() {
  const sec = document.getElementById('tab-workout');
  if (!sec || document.getElementById('workout-charts-section')) return;

  const wrap = document.createElement('div');
  wrap.id = 'workout-charts-section';
  wrap.className = 'grid grid-cols-1 lg:grid-cols-2 gap-6';
  wrap.innerHTML = `
    <!-- Gráfico de Medidas -->
    <div class="glass-panel hud-corners rounded-2xl p-5 space-y-3">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 class="font-hud text-base font-semibold text-white">Evolução das Medidas</h3>
          <p class="text-[11px] text-slate-400">Acompanhe peso ou circunferências ao longo do tempo.</p>
        </div>
      </div>
      <div id="measures-chart-filters" class="flex flex-wrap gap-1.5"></div>
      <div class="h-60 relative">
        <canvas id="measuresChart"></canvas>
      </div>
      <p id="measures-chart-empty" class="hidden text-center text-xs text-slate-500">Salve pelo menos uma medida abaixo para gerar o gráfico.</p>
    </div>

    <!-- Gráfico de Peso / Reps -->
    <div class="glass-panel hud-corners rounded-2xl p-5 space-y-3">
      <div class="flex flex-col gap-2">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 class="font-hud text-base font-semibold text-white">Peso vs. Repetições</h3>
            <p class="text-[11px] text-slate-400">Visualize juntos (eixo duplo) ou separados.</p>
          </div>
          <div class="flex items-center gap-1.5">
            <button id="lr-btn-both" onclick="setLoadRepsView('both')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition">Juntos</button>
            <button id="lr-btn-weight" onclick="setLoadRepsView('weight')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition">Peso</button>
            <button id="lr-btn-reps" onclick="setLoadRepsView('reps')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition">Reps</button>
          </div>
        </div>
        <select id="load-reps-ex-select" onchange="setLoadRepsExercise(this.value)" class="hud-input rounded-xl px-3 py-2 text-xs w-full"></select>
      </div>
      <div class="h-60 relative">
        <canvas id="loadRepsChart"></canvas>
      </div>
      <p id="load-reps-chart-empty" class="hidden text-center text-xs text-slate-500">Marque séries e conclua dias para ver a evolução aqui.</p>
    </div>
  `;

  const measCard = document.getElementById('body-measurements-card');
  if (measCard) sec.insertBefore(wrap, measCard);
  else sec.appendChild(wrap);
}

function renderMeasuresChart() {
  ensureMeasurementsArray();
  const canvas = document.getElementById('measuresChart');
  const emptyEl = document.getElementById('measures-chart-empty');
  const filterBox = document.getElementById('measures-chart-filters');
  if (!canvas || typeof Chart === 'undefined') return;

  const btns = [
    ['weight', 'Peso (kg)'],
    ['chest',  'Peito'],
    ['waist',  'Cintura'],
    ['arm',    'Braço'],
    ['thigh',  'Coxa'],
    ['all_cm', 'Todas (cm)']
  ];
  if (filterBox) {
    filterBox.innerHTML = btns.map(([key, label]) => `
      <button onclick="setMeasuresChartFilter('${key}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
        measuresMetricFilter === key
          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
          : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white'
      }">${label}</button>
    `).join('');
  }

  const raw = [...(appState.workoutSystem.measurements || [])].reverse();
  if (measuresChartInstance) {
    measuresChartInstance.destroy();
    measuresChartInstance = null;
  }

  const palette = {
    weight: { label: 'Peso (kg)', color: '#00F0FF', bg: 'rgba(0,240,255,0.16)' },
    chest:  { label: 'Peito (cm)', color: '#34D399', bg: 'rgba(52,211,153,0.14)' },
    waist:  { label: 'Cintura (cm)', color: '#FBBF24', bg: 'rgba(251,191,36,0.14)' },
    arm:    { label: 'Braço (cm)', color: '#A78BFA', bg: 'rgba(167,139,250,0.14)' },
    thigh:  { label: 'Coxa (cm)', color: '#FB7185', bg: 'rgba(251,113,133,0.14)' }
  };

  let datasets = [];
  let labels = [];

  if (measuresMetricFilter === 'all_cm') {
    const keys = ['chest', 'waist', 'arm', 'thigh'];
    const filtered = raw.filter(m => keys.some(k => m[k] !== '' && m[k] !== undefined));
    labels = filtered.map(m => m.date);
    datasets = keys.map(k => ({
      label: palette[k].label,
      data: filtered.map(m => (m[k] !== '' && m[k] !== undefined) ? Number(m[k]) : null),
      borderColor: palette[k].color,
      backgroundColor: palette[k].bg,
      tension: 0.3,
      spanGaps: true,
      borderWidth: 2,
      pointRadius: 3
    }));
  } else {
    const filtered = raw.filter(m => m[measuresMetricFilter] !== '' && m[measuresMetricFilter] !== undefined);
    labels = filtered.map(m => m.date);
    const cfg = palette[measuresMetricFilter];
    datasets = [{
      label: cfg.label,
      data: filtered.map(m => Number(m[measuresMetricFilter])),
      borderColor: cfg.color,
      backgroundColor: cfg.bg,
      fill: true,
      tension: 0.3,
      borderWidth: 2,
      pointRadius: 3.5
    }];
  }

  const hasData = labels.length > 0 && datasets.some(ds => ds.data.some(v => v !== null));
  if (emptyEl) emptyEl.classList.toggle('hidden', hasData);
  canvas.classList.toggle('hidden', !hasData);
  if (!hasData) return;

  measuresChartInstance = new Chart(canvas, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: measuresMetricFilter === 'all_cm', labels: { color: '#CBD5E1', boxWidth: 10, font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: '#94A3B8', font: { size: 10 } }, grid: { color: 'rgba(56,189,248,0.06)' } },
        y: { ticks: { color: '#94A3B8', font: { size: 10 } }, grid: { color: 'rgba(56,189,248,0.08)' } }
      }
    }
  });
}

function renderLoadRepsChart() {
  ensureExerciseHistory();
  const canvas = document.getElementById('loadRepsChart');
  const emptyEl = document.getElementById('load-reps-chart-empty');
  const sel = document.getElementById('load-reps-ex-select');
  if (!canvas || typeof Chart === 'undefined') return;

  // Atualiza estado dos botões Juntos / Peso / Reps
  ['both', 'weight', 'reps'].forEach(mode => {
    const btn = document.getElementById(`lr-btn-${mode}`);
    if (!btn) return;
    btn.className = loadRepsViewMode === mode
      ? 'px-2.5 py-1 rounded-lg text-[11px] font-semibold border bg-cyan-500/20 border-cyan-400/50 text-cyan-200 transition'
      : 'px-2.5 py-1 rounded-lg text-[11px] font-semibold border bg-slate-800/70 border-slate-700 text-slate-300 hover:text-white transition';
  });

  // Preenche o select com Geral + exercícios não-isométricos
  if (sel) {
    const exList = (window.EXERCISES_DATA || []).filter(e => !e.timed);
    const wantedOptions = [
      { id: 'ALL', label: 'Geral (Tonelagem kg / Reps totais)' },
      ...exList.map(e => ({ id: e.id, label: `${e.name} (${e.muscle})` }))
    ];
    if (sel.options.length !== wantedOptions.length) {
      sel.innerHTML = wantedOptions.map(o => `<option value="${o.id}">${o.label}</option>`).join('');
    }
    sel.value = loadRepsSelectedEx;
  }

  if (loadRepsChartInstance) {
    loadRepsChartInstance.destroy();
    loadRepsChartInstance = null;
  }

  const ws = appState.workoutSystem;
  let points = [];

  if (loadRepsSelectedEx === 'ALL') {
    points = (ws.sessionHistory || []).map(h => ({
      label: h.date,
      w: Number(h.tonnage || 0),
      r: Number(h.reps || 0)
    }));
    // Inclui sessão em andamento hoje se houver séries feitas
    const todayM = computeTotals(null);
    if (todayM.sets > 0) {
      points.push({ label: 'Hoje', w: todayM.tonnage, r: todayM.reps });
    }
  } else {
    points = (ws.exerciseHistory[loadRepsSelectedEx] || []).map(h => ({
      label: h.date,
      w: Number(h.maxW || 0),
      r: Number(h.reps || 0)
    }));
    // Fallback / inclusão dos dados atuais do exercício
    const ex = (window.EXERCISES_DATA || []).find(e => e.id === loadRepsSelectedEx);
    if (ex) {
      const cur = ws.logs[ex.id]?.current || [];
      let maxW = 0, reps = 0, any = false;
      cur.forEach((s, i) => {
        if (!s?.done) return;
        const w = Number(s.w !== '' && s.w !== undefined ? s.w : getEffectiveSetValue(ex.id, i, 'w')) || 0;
        const r = Number(s.r !== '' && s.r !== undefined ? s.r : getEffectiveSetValue(ex.id, i, 'r')) || 0;
        if (w > maxW) maxW = w;
        reps += r;
        any = true;
      });
      if (any) points.push({ label: 'Hoje', w: maxW, r: reps });
      else if (!points.length && ws.weightMemory?.[ex.id]?.w) {
        points.push({
          label: ws.weightMemory[ex.id].updatedAt || 'Memória',
          w: Number(ws.weightMemory[ex.id].w || 0),
          r: Number(ws.weightMemory[ex.id].r || 0)
        });
      }
    }
  }

  const hasData = points.length > 0;
  if (emptyEl) emptyEl.classList.toggle('hidden', hasData);
  canvas.classList.toggle('hidden', !hasData);
  if (!hasData) return;

  const weightLabel = loadRepsSelectedEx === 'ALL' ? 'Tonelagem (kg)' : 'Carga máx. (kg)';
  const repsLabel = 'Repetições';
  const datasets = [];
  const scales = {
    x: { ticks: { color: '#94A3B8', font: { size: 10 } }, grid: { color: 'rgba(56,189,248,0.06)' } }
  };

  if (loadRepsViewMode === 'both' || loadRepsViewMode === 'weight') {
    datasets.push({
      label: weightLabel,
      data: points.map(p => p.w),
      borderColor: '#00F0FF',
      backgroundColor: 'rgba(0, 240, 255, 0.16)',
      yAxisID: 'yWeight',
      tension: 0.3,
      fill: loadRepsViewMode === 'weight',
      borderWidth: 2,
      pointRadius: 3.5
    });
    scales.yWeight = {
      type: 'linear',
      position: 'left',
      ticks: { color: '#00F0FF', font: { size: 10 } },
      grid: { color: 'rgba(56,189,248,0.08)' },
      title: { display: true, text: 'kg', color: '#00F0FF', font: { size: 10 } }
    };
  }

  if (loadRepsViewMode === 'both' || loadRepsViewMode === 'reps') {
    datasets.push({
      label: repsLabel,
      data: points.map(p => p.r),
      type: 'line',
      borderColor: '#34D399',
      backgroundColor: loadRepsViewMode === 'both' ? 'rgba(52, 211, 153, 0.32)' : 'rgba(52, 211, 153, 0.18)',
      yAxisID: loadRepsViewMode === 'both' ? 'yReps' : 'yRepsOnly',
      tension: 0.3,
      fill: loadRepsViewMode === 'reps',
      borderWidth: 2,
      pointRadius: 3.5
    });
    scales[loadRepsViewMode === 'both' ? 'yReps' : 'yRepsOnly'] = {
      type: 'linear',
      position: loadRepsViewMode === 'both' ? 'right' : 'left',
      ticks: { color: '#34D399', font: { size: 10 } },
      grid: { drawOnChartArea: loadRepsViewMode !== 'both', color: 'rgba(52,211,153,0.08)' },
      title: { display: true, text: 'reps', color: '#34D399', font: { size: 10 } }
    };
  }

  loadRepsChartInstance = new Chart(canvas, {
    type: 'line',
    data: { labels: points.map(p => p.label), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: true, labels: { color: '#CBD5E1', boxWidth: 10, font: { size: 11 } } } },
      scales
    }
  });
}

function renderWorkoutCharts() {
  injectWorkoutChartsCard();
  renderMeasuresChart();
  renderLoadRepsChart();
}

const _origRenderMeasurementsForCharts = renderMeasurements;
renderMeasurements = function() {
  _origRenderMeasurementsForCharts();
  renderWorkoutCharts();
};





// ===== MOTOR DE TREINOS CORINGAS (MELHOR DE CADA ABORDAGEM) =====
const WILDCARD_DB = {
  Peito: [
    { name: 'Supino reto com barra', eq: 'Barra', level: 'Intermediário', alt: 'Halteres / Máquina' },
    { name: 'Supino inclinado com halteres', eq: 'Halteres', level: 'Iniciante', alt: 'Smith / Barra' },
    { name: 'Crucifixo na polia (Crossover)', eq: 'Polia', level: 'Iniciante', alt: 'Peck Deck / Halteres' },
    { name: 'Flexão de braço (padrão ou declinada)', eq: 'Peso do corpo', level: 'Iniciante', alt: 'Sem equipamento' }
  ],
  Costas: [
    { name: 'Puxada frontal aberta', eq: 'Polia', level: 'Iniciante', alt: 'Barra fixa' },
    { name: 'Remada curvada com barra', eq: 'Barra', level: 'Intermediário', alt: 'Remada serrote' },
    { name: 'Remada baixa na polia', eq: 'Polia', level: 'Iniciante', alt: 'Remada máquina' },
    { name: 'Remada invertida (Australian Pull-up)', eq: 'Peso do corpo', level: 'Iniciante', alt: 'Sem equipamento' }
  ],
  Pernas: [
    { name: 'Agachamento livre com barra', eq: 'Barra', level: 'Intermediário', alt: 'Leg Press / Hack' },
    { name: 'Afundo / Búlgaro com halteres', eq: 'Halteres', level: 'Intermediário', alt: 'Sem peso' },
    { name: 'Mesa flexora / Cadeira flexora', eq: 'Máquina', level: 'Iniciante', alt: 'Stiff com halteres' },
    { name: 'Agachamento livre + Ponte glútea', eq: 'Peso do corpo', level: 'Iniciante', alt: 'Sem equipamento' }
  ],
  Ombros: [
    { name: 'Desenvolvimento com halteres', eq: 'Halteres', level: 'Iniciante', alt: 'Barra / Máquina' },
    { name: 'Elevação lateral na polia', eq: 'Polia', level: 'Iniciante', alt: 'Halteres' },
    { name: 'Face pull na polia', eq: 'Polia', level: 'Iniciante', alt: 'Crucifixo inverso' },
    { name: 'Flexão Pike (ombros)', eq: 'Peso do corpo', level: 'Intermediário', alt: 'Sem equipamento' }
  ],
  Braços: [
    { name: 'Rosca direta com barra W', eq: 'Barra', level: 'Iniciante', alt: 'Halteres / Polia' },
    { name: 'Rosca martelo com halteres', eq: 'Halteres', level: 'Iniciante', alt: 'Corda na polia' },
    { name: 'Tríceps corda na polia', eq: 'Polia', level: 'Iniciante', alt: 'Testa com halteres' },
    { name: 'Mergulho no banco', eq: 'Peso do corpo', level: 'Iniciante', alt: 'Sem equipamento' }
  ]
};

const WILDCARD_MODES = {
  rapido: {
    title: 'Treino Rápido (30 min)',
    badge: 'text-amber-300 border-amber-400/40 bg-amber-500/15',
    desc: '2 compostos + 1 isolador. Foque em 3 séries de 8–12 reps com 60s de descanso.',
    plan: [
      'Peito/Costas: Supino inclinado (halteres) + Remada serrote — 3x10',
      'Pernas: Agachamento búlgaro ou Leg Press — 3x10',
      'Ombros/Braços: Elevação lateral + Tríceps corda (bi-set) — 2x12'
    ]
  },
  casa: {
    title: 'Em Casa (Peso do Corpo)',
    badge: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15',
    desc: 'Zero equipamento. Controle a descida (3s) para gerar tensão mecânica.',
    plan: [
      'Empurrar: Flexão de braço (padrão ou inclinada) — 4x10–15',
      'Pernas: Agachamento livre + Ponte glútea — 4x15',
      'Core/Puxar: Prancha abdominal (45s) + Superman isométrico (30s) — 3 rounds'
    ]
  },
  lotada: {
    title: 'Academia Lotada (Só Halteres)',
    badge: 'text-cyan-300 border-cyan-400/40 bg-cyan-500/15',
    desc: 'Resolva o treino inteiro em um único banco com um par de halteres.',
    plan: [
      'Supino reto/inclinado com halteres — 3x10',
      'Remada serrote unilateral — 3x10 cada lado',
      'Desenvolvimento + Elevação lateral — 3x12',
      'Rosca martelo + Tríceps francês — 2x12'
    ]
  },
  deload: {
    title: 'Baixa Energia (Deload)',
    badge: 'text-purple-300 border-purple-400/40 bg-purple-500/15',
    desc: 'Dia cansado ou sono ruim: reduza carga para ~60% e pare 3 reps antes da falha.',
    plan: [
      'Mantenha os exercícios base da ficha, mas faça apenas 2 séries de cada',
      'Descanso confortável (90–120s) e execução bem cadenciada',
      'Finalize com 10 min de caminhada leve ou mobilidade'
    ]
  }
};

let activeWildcardMode = null;
let wildcardMuscleFilter = 'Peito';

function selectWildcardMode(modeKey) {
  activeWildcardMode = activeWildcardMode === modeKey ? null : modeKey;
  renderWildcardBar();
}

function setWildcardMuscle(muscle) {
  wildcardMuscleFilter = muscle;
  renderWildcardBar();
}

function injectWildcardCard() {
  const sec = document.getElementById('tab-workout');
  if (!sec || document.getElementById('wildcard-workout-card')) return;

  const card = document.createElement('div');
  card.id = 'wildcard-workout-card';
  card.className = 'glass-panel hud-corners rounded-2xl p-5 space-y-4';
  sec.prepend(card);
}

function renderWildcardBar() {
  injectWildcardCard();
  const card = document.getElementById('wildcard-workout-card');
  if (!card) return;

  const modeButtons = Object.entries(WILDCARD_MODES).map(([k, m]) => `
    <button onclick="selectWildcardMode('${k}')" class="px-3 py-2 rounded-xl border text-xs font-semibold transition ${
      activeWildcardMode === k ? m.badge + ' ring-1 ring-white/25' : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:border-cyan-500/35'
    }">${m.title}</button>
  `).join('');

  const modeDetail = activeWildcardMode ? `
    <div class="p-3.5 rounded-xl bg-[#030712]/65 border border-cyan-500/25 space-y-2">
      <div class="flex items-center justify-between gap-2">
        <span class="font-hud text-sm font-semibold text-white">${WILDCARD_MODES[activeWildcardMode].title}</span>
        <button onclick="selectWildcardMode('${activeWildcardMode}')" class="text-[11px] text-slate-400 hover:text-white">Fechar</button>
      </div>
      <p class="text-xs text-slate-400">${WILDCARD_MODES[activeWildcardMode].desc}</p>
      <ul class="space-y-1 text-xs text-cyan-100 list-disc pl-4">
        ${WILDCARD_MODES[activeWildcardMode].plan.map(line => `<li>${line}</li>`).join('')}
      </ul>
    </div>
  ` : '';

  const muscleTabs = Object.keys(WILDCARD_DB).map(m => `
    <button onclick="setWildcardMuscle('${m}')" class="px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition ${
      wildcardMuscleFilter === m ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200' : 'bg-slate-800/70 border-slate-700 text-slate-300'
    }">${m}</button>
  `).join('');

  const subList = (WILDCARD_DB[wildcardMuscleFilter] || []).map(item => `
    <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#030712]/50 border border-slate-800 text-xs">
      <span class="text-slate-100 font-medium">${item.name}</span>
      <span class="font-monoHud text-[10px] text-cyan-300 shrink-0">${item.eq} • alt: ${item.alt}</span>
    </div>
  `).join('');

  card.innerHTML = `
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
      <div>
        <h3 class="font-hud text-base font-semibold text-white">Treinos Coringas & Substituições</h3>
        <p class="text-[11px] text-slate-400">Adapte o treino ao tempo, equipamento disponível ou cansaço sem quebrar a constância.</p>
      </div>
    </div>
    <div class="flex flex-wrap gap-2">${modeButtons}</div>
    ${modeDetail}
    <details class="group pt-1">
      <summary class="cursor-pointer font-monoHud text-[11px] uppercase text-cyan-300/90 hover:text-cyan-200 select-none">
        ⇄ Guia rápido de substituições por músculo
      </summary>
      <div class="mt-3 space-y-2.5">
        <div class="flex flex-wrap gap-1.5">${muscleTabs}</div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2">${subList}</div>
      </div>
    </details>
  `;
}

const _origRenderWorkoutWildcard = renderWorkout;
renderWorkout = function() {
  _origRenderWorkoutWildcard();
  renderWildcardBar();
};

