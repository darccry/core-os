// ===== HELPERS GLOBAIS (FUSO LOCAL + SANITIZAÇÃO) =====
window.getLocalISO = function(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

window.escapeHtml = function(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// ===== EVENT BUS (COMUNICAÇÃO NUCLEAR ENTRE MÓDULOS) =====
window.CoreBus = (() => {
  const listeners = {};
  return {
    on(event, fn) {
      if (!listeners[event]) listeners[event] = [];
      listeners[event].push(fn);
    },
    emit(event, payload) {
      (listeners[event] || []).forEach(fn => {
        try { fn(payload); } catch (err) { console.error(`[CoreBus:${event}]`, err); }
      });
    }
  };
})();

const STORAGE_KEY = 'painel_pessoal_v2_jarvis';

const DEFAULT_STATE = {
  studies: [
    { id: 's1', subject: 'Administrativo', topic: 'Atos Administrativos', minutes: 90 },
    { id: 's2', subject: 'Constitucional', topic: 'Direitos Fundamentais', minutes: 120 },
    { id: 's3', subject: 'Civil', topic: 'Contratos', minutes: 60 },
    { id: 's4', subject: 'Penal', topic: 'Teoria do Crime', minutes: 105 },
    { id: 's5', subject: 'Processo Civil', topic: 'Recursos', minutes: 75 }
  ],
  agenda: [
    { id: 'a1', title: 'Revisar anotações da aula', time: '18:30', done: false },
    { id: 'a2', title: 'Preparar marmitas da semana', time: '20:00', done: false }
  ],
  diet: {
    goal: 2400,
    meals: [
      { id: 'm1', name: 'Crepioca com frango', kcal: 420, protein: 36, carbs: 32, fat: 14 },
      { id: 'm2', name: 'Strogonoff de frango + arroz', kcal: 680, protein: 52, carbs: 70, fat: 18 }
    ]
  },
  completedWorkouts: []
};

let appState = loadState();
let studyChartInstance = null;
let caloriesChartInstance = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : structuredClone(DEFAULT_STATE);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  renderDashboard();
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const border = type === 'error' ? 'border-rose-400/50 text-rose-200' : 'border-cyan-400/40 text-cyan-200';
  el.className = `glass-panel ${border} border rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

const TAB_TITLES = {
  dashboard: 'Visão Geral',
  studies: 'Estudos & Metas',
  agenda: 'Agenda',
  diet: 'Dieta & Macros',
  workout: 'Treino & Corpo'
};

function switchTab(tabId) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  const target = document.getElementById(`tab-${tabId}`);
  if (target) target.classList.remove('hidden');

  document.getElementById('header-page-title').textContent = TAB_TITLES[tabId] || 'Visão Geral';

  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.tab === tabId;
    btn.className = active
      ? 'nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 shadow-[0_0_16px_rgba(0,240,255,0.12)] transition-all'
      : 'nav-btn w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-white/5 border border-transparent transition-all';
  });

  document.querySelectorAll('.nav-btn-mobile').forEach(btn => {
    const active = btn.dataset.tab === tabId;
    btn.className = active
      ? 'nav-btn-mobile flex flex-col items-center justify-center gap-1 text-[10px] font-semibold text-cyan-300'
      : 'nav-btn-mobile flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-slate-400';
  });

  if (tabId === 'dashboard') renderDashboard();
}

function updateClock() {
  const now = new Date();
  const clockEl = document.getElementById('sidebar-clock');
  const dateEl = document.getElementById('header-date');
  if (clockEl) clockEl.textContent = now.toLocaleTimeString('pt-BR');
  if (dateEl) dateEl.textContent = now.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

function renderDashboard() {
  const totalMin = appState.studies.reduce((acc, s) => acc + Number(s.minutes || 0), 0);
  const totalKcal = appState.diet.meals.reduce((acc, m) => acc + Number(m.kcal || 0), 0);
  const totalProt = appState.diet.meals.reduce((acc, m) => acc + Number(m.protein || 0), 0);
  const goal = Number(appState.diet.goal || 2400);
  const pendingAgenda = appState.agenda.filter(a => !a.done).length;
  const totalExercises = (window.EXERCISES_DATA || []).length;

  document.getElementById('kpi-study-hours').textContent = `${(totalMin / 60).toFixed(1)}h`;
  document.getElementById('kpi-study-sessions').textContent = `${appState.studies.length} sessões`;
  document.getElementById('kpi-calories').textContent = `${totalKcal} / ${goal}`;
  document.getElementById('kpi-protein').textContent = `${totalProt}g proteína`;
  document.getElementById('kpi-workouts').textContent = `${appState.completedWorkouts.length} / ${totalExercises}`;
  document.getElementById('kpi-agenda').textContent = `${pendingAgenda}`;

  const pct = Math.min(100, Math.round((totalKcal / Math.max(goal, 1)) * 100));
  document.getElementById('calories-pct-label').textContent = `${pct}% da meta`;

  const bySubject = {};
  appState.studies.forEach(s => {
    bySubject[s.subject] = (bySubject[s.subject] || 0) + Number(s.minutes || 0);
  });

  const studyCtx = document.getElementById('studyChart');
  if (studyCtx) {
    if (studyChartInstance) studyChartInstance.destroy();
    studyChartInstance = new Chart(studyCtx, {
      type: 'bar',
      data: {
        labels: Object.keys(bySubject),
        datasets: [{
          label: 'Minutos',
          data: Object.values(bySubject),
          backgroundColor: 'rgba(0, 240, 255, 0.25)',
          borderColor: '#00F0FF',
          borderWidth: 1.5,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#94A3B8' }, grid: { color: 'rgba(56,189,248,0.06)' } },
          y: { ticks: { color: '#94A3B8' }, grid: { color: 'rgba(56,189,248,0.08)' }, beginAtZero: true }
        }
      }
    });
  }

  const calCtx = document.getElementById('caloriesChart');
  if (calCtx) {
    if (caloriesChartInstance) caloriesChartInstance.destroy();
    caloriesChartInstance = new Chart(calCtx, {
      type: 'doughnut',
      data: {
        labels: ['Consumido', 'Restante'],
        datasets: [{
          data: [totalKcal, Math.max(0, goal - totalKcal)],
          backgroundColor: ['#00F0FF', 'rgba(30, 41, 59, 0.65)'],
          borderColor: ['#00F0FF', 'rgba(56,189,248,0.15)'],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: { legend: { display: false } }
      }
    });
  }
}

function renderAgenda() {
  const list = document.getElementById('agenda-list');
  if (!list) return;
  if (!appState.agenda.length) {
    list.innerHTML = '<p class="text-sm text-slate-400">Nenhuma tarefa registrada.</p>';
    return;
  }
  list.innerHTML = appState.agenda.map(item => `
    <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#030712]/50 border border-cyan-500/15">
      <button onclick="toggleAgendaItem('${item.id}')" class="flex items-center gap-3 text-left flex-1">
        <span class="w-4 h-4 rounded border ${item.done ? 'bg-cyan-400 border-cyan-400' : 'border-cyan-400/50'} shrink-0"></span>
        <span class="text-sm ${item.done ? 'line-through text-slate-500' : 'text-slate-100'}">${item.title}</span>
      </button>
      <div class="flex items-center gap-3">
        ${item.time ? `<span class="font-monoHud text-xs text-cyan-300">${item.time}</span>` : ''}
        <button onclick="deleteAgendaItem('${item.id}')" class="text-slate-500 hover:text-rose-400 text-xs">Excluir</button>
      </div>
    </div>
  `).join('');
}

function toggleAgendaItem(id) {
  const item = appState.agenda.find(a => a.id === id);
  if (item) { item.done = !item.done; saveState(); renderAgenda(); }
}

function deleteAgendaItem(id) {
  appState.agenda = appState.agenda.filter(a => a.id !== id);
  saveState(); renderAgenda();
}

function exportDataJSON() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `core_os_backup_${getLocalISO()}.json`;
  a.click();
  localStorage.setItem('core_os_last_backup', getLocalISO()); showToast('Backup JSON exportado.');
}

function importDataJSON(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      appState = { ...DEFAULT_STATE, ...JSON.parse(reader.result) };
      saveState(); renderStudies(); renderAgenda(); renderDiet(); renderWorkout();
      showToast('Backup importado com sucesso.');
    } catch {
      showToast('Arquivo JSON inválido.', 'error');
    }
  };
  reader.readAsText(file);
}

window.addEventListener('DOMContentLoaded', () => {
  lucide.createIcons();
  updateClock();
  setInterval(updateClock, 1000);

  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Formulário antigo removido — gerenciado por js/agenda.js

  switchTab('dashboard');
  renderAgenda();
  if (typeof renderStudies === 'function') renderStudies();
  if (typeof renderDiet === 'function') renderDiet();
  if (typeof initWorkout === 'function') initWorkout();
});



window.addEventListener('DOMContentLoaded', () => {
  const last = localStorage.getItem('core_os_last_backup');
  if (!last) return;
  const diffDays = (new Date(getLocalISO()) - new Date(last)) / (1000 * 60 * 60 * 24);
  if (diffDays >= 7) {
    setTimeout(() => showToast(`Faz ${Math.floor(diffDays)} dias desde o último backup JSON.`), 2200);
  }
});
