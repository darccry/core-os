const AGENDA_DAYS = [
  { key: 'seg', label: 'Seg', full: 'Segunda', jsDay: 1 },
  { key: 'ter', label: 'Ter', full: 'Terça',   jsDay: 2 },
  { key: 'qua', label: 'Qua', full: 'Quarta',  jsDay: 3 },
  { key: 'qui', label: 'Qui', full: 'Quinta',  jsDay: 4 },
  { key: 'sex', label: 'Sex', full: 'Sexta',   jsDay: 5 },
  { key: 'sab', label: 'Sab', full: 'Sábado',  jsDay: 6 },
  { key: 'dom', label: 'Dom', full: 'Domingo', jsDay: 0 }
];

const AGENDA_CATEGORIES = {
  Faculdade: { cls: 'bg-indigo-500/15 border-indigo-400/35 text-indigo-200', dot: 'bg-indigo-400' },
  Estágio:   { cls: 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200',       dot: 'bg-cyan-400' },
  Estudo:    { cls: 'bg-blue-500/15 border-blue-400/35 text-blue-200',       dot: 'bg-blue-400' },
  Treino:    { cls: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200', dot: 'bg-emerald-400' },
  Freela:    { cls: 'bg-amber-500/15 border-amber-400/35 text-amber-200',    dot: 'bg-amber-400' },
  Pessoal:   { cls: 'bg-slate-700/40 border-slate-500/40 text-slate-200',    dot: 'bg-slate-400' }
};

const AGENDA_TYPES = {
  event:     { label: 'Evento',    badge: 'bg-purple-500/15 border-purple-400/35 text-purple-200' },
  task:      { label: 'Tarefa',    badge: 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200' },
  checklist: { label: 'Checklist', badge: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200' }
};

const AGENDA_REPEAT_LABELS = {
  once: 'Só na data',
  weekdays: 'Seg–Sex',
  daily: 'Todos os dias'
};

let agendaViewMode = 'grid'; // 'grid' | 'week'
let agendaCalDate = new Date();
let agendaSelectedISO = getLocalISO();
let agendaSelectedCategory = 'Todas';
let agendaSelectedType = 'all';
let agendaUndoStack = [];

function getDayKeyFromISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const jsDay = new Date(y, m - 1, d).getDay();
  return (AGENDA_DAYS.find(w => w.jsDay === jsDay) || AGENDA_DAYS[0]).key;
}

function getTodayISOAgenda() {
  return getLocalISO();
}

function ensureAgendaState() {
  if (!Array.isArray(appState.agenda)) appState.agenda = [];
  const todayISO = getTodayISOAgenda();
  const todayKey = getDayKeyFromISO(todayISO);
  appState.agenda.forEach(item => {
    if (!item.type || !AGENDA_TYPES[item.type]) item.type = 'task';
    if (!item.category || !AGENDA_CATEGORIES[item.category]) item.category = 'Pessoal';
    if (!item.repeat) item.repeat = 'once';
    if (!item.date) item.date = todayISO;
    if (!item.dayKey) item.dayKey = getDayKeyFromISO(item.date || todayISO) || todayKey;
    if (!item.priority) item.priority = 'normal';
    if (!item.notes) item.notes = '';
    if (!Array.isArray(item.checklist)) item.checklist = [];
    if (typeof item.done !== 'boolean') item.done = false;
    // Campos reservados para futura integração com Google Agenda
    if (item.externalId === undefined) item.externalId = null;
    if (item.syncWithGoogle === undefined) item.syncWithGoogle = false;
    if (item.syncedAt === undefined) item.syncedAt = null;
  });
}

function pushAgendaUndo(reason) {
  agendaUndoStack.push({
    reason,
    snapshot: JSON.parse(JSON.stringify(appState.agenda))
  });
  if (agendaUndoStack.length > 15) agendaUndoStack.shift();
}

function undoAgendaChange() {
  if (!agendaUndoStack.length) {
    showToast('Nada para desfazer na agenda.');
    return;
  }
  const snap = agendaUndoStack.pop();
  appState.agenda = snap.snapshot;
  saveState();
  renderAgenda();
  showToast(`Desfeito: ${snap.reason}.`);
}

function matchesAgendaISO(item, iso) {
  const dk = getDayKeyFromISO(iso);
  if (item.repeat === 'daily') return true;
  if (item.repeat === 'weekdays') return ['seg', 'ter', 'qua', 'qui', 'sex'].includes(dk);
  return item.date === iso;
}

function setAgendaView(mode) {
  agendaViewMode = mode;
  renderAgenda();
}

function shiftAgendaMonth(delta) {
  agendaCalDate = new Date(agendaCalDate.getFullYear(), agendaCalDate.getMonth() + delta, 1);
  renderAgenda();
}

function selectAgendaDate(iso) {
  agendaSelectedISO = iso;
  const [y, m] = iso.split('-').map(Number);
  agendaCalDate = new Date(y, m - 1, 1);
  renderAgenda();
}

function selectAgendaCategory(cat) {
  agendaSelectedCategory = cat;
  renderAgenda();
}

function selectAgendaTypeFilter(type) {
  agendaSelectedType = type;
  renderAgenda();
}

function getIntegratedModulesForISO(iso) {
  const dk = getDayKeyFromISO(iso);
  const ws = appState.workoutSystem;
  let workout = null;
  if (ws?.schedule && ['seg', 'ter', 'qua', 'qui', 'sex'].includes(dk)) {
    const split = ws.schedule[dk] || 'OFF';
    const meta = (typeof SPLIT_META !== 'undefined' && SPLIT_META[split]) ? SPLIT_META[split].title : '';
    workout = {
      split,
      meta,
      isDone: Array.isArray(ws.doneDays) && ws.doneDays.includes(dk),
      isMissed: Array.isArray(ws.missedDays) && ws.missedDays.includes(dk)
    };
  }

  const totalMin = (appState.studies || []).reduce((acc, s) => acc + Number(s.minutes || 0), 0);
  const studiesCount = (appState.studies || []).length;

  const totalKcal = (appState.diet?.meals || []).reduce((acc, m) => acc + Number(m.kcal || 0), 0);
  const totalProt = (appState.diet?.meals || []).reduce((acc, m) => acc + Number(m.protein || 0), 0);
  const kcalGoal = Number(appState.diet?.goal || 2400);

  return { workout, totalMin, studiesCount, totalKcal, totalProt, kcalGoal };
}

function buildAgendaUI() {
  const sec = document.getElementById('tab-agenda');
  if (!sec) return;

  sec.innerHTML = `
    <!-- Painel Nuclear Integrado + Controles -->
    <div class="glass-panel hud-corners rounded-2xl p-5 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 class="font-hud text-base font-semibold text-white">Agenda Nuclear (Eventos, Tarefas & Checklists)</h3>
          <p id="agenda-day-summary" class="text-xs text-cyan-300/85 mt-0.5"></p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button id="agenda-view-grid-btn" onclick="setAgendaView('grid')" class="min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition">Grade Mensal</button>
          <button id="agenda-view-week-btn" onclick="setAgendaView('week')" class="min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition">Semana</button>
          <button id="agenda-undo-btn" onclick="undoAgendaChange()" class="hidden min-h-[34px] px-3 rounded-xl text-xs font-semibold bg-slate-800 border border-cyan-400/35 text-cyan-200 hover:bg-slate-700 transition">↩ Desfazer</button>
          <button onclick="clearDoneAgendaItems()" class="min-h-[34px] px-3 rounded-xl text-xs font-semibold bg-slate-800/70 border border-slate-700 text-slate-300 hover:text-white transition">Limpar feitas</button>
        </div>
      </div>

      <!-- Resumo sincronizado dos outros módulos -->
      <div id="agenda-hub-cards" class="grid grid-cols-1 md:grid-cols-3 gap-2.5"></div>

      <!-- Calendário quadrado (mês) ou semana -->
      <div id="agenda-calendar-wrapper" class="space-y-2.5"></div>
    </div>

    <!-- Formulário Novo Item -->
    <div class="glass-panel hud-corners rounded-2xl p-5 space-y-4">
      <h3 class="font-hud text-base font-semibold text-white">Adicionar na Data Selecionada</h3>
      <form id="agenda-form-v2" class="grid grid-cols-1 md:grid-cols-12 gap-3">
        <select id="agenda-v2-type" class="hud-input rounded-xl px-3 py-2.5 text-sm md:col-span-2" onchange="toggleChecklistInputRow()">
          <option value="task">Tarefa</option>
          <option value="event">Evento</option>
          <option value="checklist">Checklist</option>
        </select>
        <input id="agenda-v2-title" type="text" placeholder="Título do evento, tarefa ou checklist" class="hud-input rounded-xl px-4 py-2.5 text-sm md:col-span-4" required />
        <input id="agenda-v2-time" type="time" class="hud-input rounded-xl px-3 py-2.5 text-sm md:col-span-2" />
        <select id="agenda-v2-category" class="hud-input rounded-xl px-3 py-2.5 text-sm md:col-span-2">
          ${Object.keys(AGENDA_CATEGORIES).map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
        <select id="agenda-v2-repeat" class="hud-input rounded-xl px-3 py-2.5 text-sm md:col-span-2">
          <option value="once">Só na data</option>
          <option value="weekdays">Seg–Sex</option>
          <option value="daily">Todos os dias</option>
        </select>

        <div id="agenda-checklist-row" class="hidden md:col-span-12">
          <input id="agenda-v2-checklist" type="text" placeholder="Itens do checklist separados por vírgula (ex: Ler cap. 3, Fazer resumo, Revisar Súmulas)" class="hud-input w-full rounded-xl px-4 py-2.5 text-sm" />
        </div>

        <input id="agenda-v2-notes" type="text" placeholder="Nota opcional (local, link, observação...)" class="hud-input rounded-xl px-4 py-2.5 text-sm md:col-span-7" />
        <select id="agenda-v2-priority" class="hud-input rounded-xl px-3 py-2.5 text-sm md:col-span-2">
          <option value="normal">Prioridade: Normal</option>
          <option value="high">Prioridade: Alta</option>
        </select>
        <button type="submit" class="btn-neon rounded-xl px-4 py-2.5 text-sm md:col-span-3">Adicionar</button>
      </form>
    </div>

    <!-- Lista detalhada do dia selecionado -->
    <div class="glass-panel rounded-2xl p-5 space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <h3 id="agenda-list-title" class="font-hud text-base font-semibold text-white">Itens do Dia</h3>
        <div class="flex flex-wrap items-center gap-1.5" id="agenda-type-filters"></div>
      </div>
      <div class="flex flex-wrap gap-1.5" id="agenda-cat-filters"></div>
      <div id="agenda-list" class="space-y-2.5"></div>
    </div>
  `;

  const form = document.getElementById('agenda-form-v2');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('agenda-v2-title').value.trim();
      if (!title) return;
      const type = document.getElementById('agenda-v2-type').value || 'task';
      const rawCl = document.getElementById('agenda-v2-checklist')?.value || '';
      const checklist = type === 'checklist'
        ? rawCl.split(',').map(s => s.trim()).filter(Boolean).map((txt, idx) => ({ id: `ci_${Date.now()}_${idx}`, text: txt, done: false }))
        : [];

      const item = {
        id: `a_${Date.now()}`,
        type,
        title,
        time: document.getElementById('agenda-v2-time').value || '',
        category: document.getElementById('agenda-v2-category').value || 'Pessoal',
        repeat: document.getElementById('agenda-v2-repeat').value || 'once',
        priority: document.getElementById('agenda-v2-priority').value || 'normal',
        notes: document.getElementById('agenda-v2-notes').value.trim(),
        date: agendaSelectedISO,
        dayKey: getDayKeyFromISO(agendaSelectedISO),
        checklist,
        done: false,
        externalId: null,
        syncWithGoogle: false,
        syncedAt: null,
        createdAt: getTodayISOAgenda()
      };

      appState.agenda.unshift(item);
      form.reset();
      toggleChecklistInputRow();
      saveState();
      renderAgenda();
      if (window.CoreBus) CoreBus.emit('agenda:changed', item);
      showToast(`${AGENDA_TYPES[type].label} adicionado(a).`);
    });
  }
}

function toggleChecklistInputRow() {
  const type = document.getElementById('agenda-v2-type')?.value;
  const row = document.getElementById('agenda-checklist-row');
  if (row) row.classList.toggle('hidden', type !== 'checklist');
}

function toggleAgendaItem(id) {
  const item = appState.agenda.find(a => a.id === id);
  if (!item) return;
  item.done = !item.done;
  saveState();
  renderAgenda();
  if (window.CoreBus) CoreBus.emit('agenda:changed', item);
}

function toggleChecklistSubItem(itemId, subId) {
  const item = appState.agenda.find(a => a.id === itemId);
  if (!item || !Array.isArray(item.checklist)) return;
  const sub = item.checklist.find(c => c.id === subId);
  if (!sub) return;
  sub.done = !sub.done;
  item.done = item.checklist.length > 0 && item.checklist.every(c => c.done);
  saveState();
  renderAgenda();
  if (window.CoreBus) CoreBus.emit('agenda:changed', item);
}

function addChecklistSubItem(itemId) {
  const input = document.getElementById(`cl-add-${itemId}`);
  const txt = input?.value?.trim();
  if (!txt) return;
  const item = appState.agenda.find(a => a.id === itemId);
  if (!item) return;
  if (!Array.isArray(item.checklist)) item.checklist = [];
  item.checklist.push({ id: `ci_${Date.now()}`, text: txt, done: false });
  item.done = false;
  saveState();
  renderAgenda();
  if (window.CoreBus) CoreBus.emit('agenda:changed', item);
}

function deleteAgendaItem(id) {
  const target = appState.agenda.find(a => a.id === id);
  if (!target) return;
  pushAgendaUndo(`Excluir "${target.title}"`);
  appState.agenda = appState.agenda.filter(a => a.id !== id);
  saveState();
  renderAgenda();
  if (window.CoreBus) CoreBus.emit('agenda:changed');
  showToast('Item removido. Clique em "↩ Desfazer" se precisar.');
}

function clearDoneAgendaItems() {
  const doneInDay = appState.agenda.filter(a => a.done && matchesAgendaISO(a, agendaSelectedISO));
  if (!doneInDay.length) {
    showToast('Nenhum item concluído nesta data.');
    return;
  }
  pushAgendaUndo('Limpar concluídas');
  appState.agenda = appState.agenda.filter(a => !(a.done && matchesAgendaISO(a, agendaSelectedISO)));
  saveState();
  renderAgenda();
  if (window.CoreBus) CoreBus.emit('agenda:changed');
  showToast(`${doneInDay.length} item(ns) concluído(s) removido(s).`);
}

function renderAgendaCalendarGrid() {
  const wrap = document.getElementById('agenda-calendar-wrapper');
  if (!wrap) return;
  const todayISO = getTodayISOAgenda();

  if (agendaViewMode === 'week') {
    const [sy, sm, sd] = agendaSelectedISO.split('-').map(Number);
    const selDate = new Date(sy, sm - 1, sd);
    const mondayOffset = (selDate.getDay() + 6) % 7;
    const monday = new Date(selDate);
    monday.setDate(selDate.getDate() - mondayOffset);

    const cells = Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(monday);
      dt.setDate(monday.getDate() + i);
      const iso = getLocalISO(dt);
      const dayItems = appState.agenda.filter(a => matchesAgendaISO(a, iso));
      const pending = dayItems.filter(a => !a.done).length;
      const isSelected = iso === agendaSelectedISO;
      const isToday = iso === todayISO;
      const dk = AGENDA_DAYS[i].key;
      const wSplit = ['seg','ter','qua','qui','sex'].includes(dk) ? appState.workoutSystem?.schedule?.[dk] : null;
      return `
        <button onclick="selectAgendaDate('${iso}')" class="rounded-xl border p-2.5 text-left transition min-h-[88px] flex flex-col justify-between ${isSelected ? 'bg-cyan-500/20 border-cyan-400/70 ring-1 ring-cyan-400/60' : 'bg-slate-900/60 border-slate-700/70 hover:border-cyan-500/35'}">
          <div class="flex items-center justify-between w-full">
            <span class="font-monoHud text-[11px] uppercase font-bold ${isToday ? 'text-cyan-300' : 'text-slate-300'}">${AGENDA_DAYS[i].label}</span>
            <span class="font-monoHud text-xs ${isToday ? 'px-1.5 py-0.5 rounded bg-cyan-400 text-[#030712] font-bold' : 'text-slate-400'}">${dt.getDate()}</span>
          </div>
          <div class="space-y-1 mt-1">
            ${wSplit && wSplit !== 'OFF' ? `<div class="text-[10px] text-emerald-300 truncate font-monoHud">Treino ${wSplit}</div>` : ''}
            <div class="text-[10px] ${pending ? 'text-cyan-200 font-semibold' : 'text-slate-500'}">${pending ? `${pending} pendente(s)` : 'Livre'}</div>
          </div>
        </button>`;
    }).join('');
    wrap.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">${cells}</div>`;
    return;
  }

  // Grade mensal quadrada (7 colunas)
  const year = agendaCalDate.getFullYear();
  const month = agendaCalDate.getMonth();
  const monthLabel = agendaCalDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // começa na segunda
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const header = `
    <div class="flex items-center justify-between">
      <button onclick="shiftAgendaMonth(-1)" class="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 hover:bg-slate-700">◀</button>
      <span class="font-hud text-sm font-semibold text-white capitalize">${monthLabel}</span>
      <button onclick="shiftAgendaMonth(1)" class="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 hover:bg-slate-700">▶</button>
    </div>
    <div class="grid grid-cols-7 gap-1.5 text-center font-monoHud text-[10px] uppercase text-slate-400">
      ${['Seg','Ter','Qua','Qui','Sex','Sab','Dom'].map(l => `<div>${l}</div>`).join('')}
    </div>
  `;

  const blanks = Array.from({ length: startOffset }, () => `<div class="aspect-square rounded-xl bg-slate-950/20"></div>`).join('');
  const dayCells = Array.from({ length: daysInMonth }, (_, idx) => {
    const dayNum = idx + 1;
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const dayItems = appState.agenda.filter(a => matchesAgendaISO(a, iso));
    const pending = dayItems.filter(a => !a.done).length;
    const eventsCount = dayItems.filter(a => a.type === 'event').length;
    const checkCount = dayItems.filter(a => a.type === 'checklist').length;
    const isSelected = iso === agendaSelectedISO;
    const isToday = iso === todayISO;

    const cellStyle = isSelected
      ? 'bg-cyan-500/20 border-cyan-400/75 ring-1 ring-cyan-400/60'
      : isToday
        ? 'bg-blue-500/15 border-cyan-400/40'
        : 'bg-slate-900/55 border-slate-700/60 hover:border-cyan-500/35';

    return `
      <button onclick="selectAgendaDate('${iso}')" class="aspect-square rounded-xl border p-1.5 sm:p-2 flex flex-col justify-between text-left transition overflow-hidden ${cellStyle}">
        <span class="font-monoHud text-xs font-bold ${isToday ? 'text-cyan-300' : 'text-slate-200'}">${dayNum}</span>
        <div class="flex flex-wrap gap-0.5 sm:gap-1 items-center">
          ${pending > 0 ? `<span class="px-1 rounded bg-cyan-500/25 text-cyan-200 text-[9px] font-monoHud leading-tight">${pending}</span>` : ''}
          ${eventsCount > 0 ? `<span class="w-1.5 h-1.5 rounded-full bg-purple-400" title="Evento"></span>` : ''}
          ${checkCount > 0 ? `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Checklist"></span>` : ''}
        </div>
      </button>`;
  }).join('');

  wrap.innerHTML = `${header}<div class="grid grid-cols-7 gap-1.5">${blanks}${dayCells}</div>`;
}

function renderAgenda() {
  ensureAgendaState();

  const undoBtn = document.getElementById('agenda-undo-btn');
  if (undoBtn) {
    undoBtn.classList.toggle('hidden', !agendaUndoStack.length);
    undoBtn.textContent = `↩ Desfazer (${agendaUndoStack.length})`;
  }

  const gBtn = document.getElementById('agenda-view-grid-btn');
  const wBtn = document.getElementById('agenda-view-week-btn');
  if (gBtn && wBtn) {
    gBtn.className = agendaViewMode === 'grid'
      ? 'min-h-[34px] px-3 rounded-xl text-xs font-semibold border bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
      : 'min-h-[34px] px-3 rounded-xl text-xs font-semibold border bg-slate-800/70 border-slate-700 text-slate-300';
    wBtn.className = agendaViewMode === 'week'
      ? 'min-h-[34px] px-3 rounded-xl text-xs font-semibold border bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
      : 'min-h-[34px] px-3 rounded-xl text-xs font-semibold border bg-slate-800/70 border-slate-700 text-slate-300';
  }

  // Cards integrados (Treino, Estudos, Dieta)
  const hub = document.getElementById('agenda-hub-cards');
  if (hub) {
    const info = getIntegratedModulesForISO(agendaSelectedISO);
    const wText = !info.workout
      ? 'Fim de semana (OFF)'
      : info.workout.split === 'OFF'
        ? (info.workout.isMissed ? 'Falta registrada' : 'Descanso / OFF')
        : `Ficha ${info.workout.split} — ${info.workout.meta}${info.workout.isDone ? ' ✓' : ''}`;
    hub.innerHTML = `
      <button onclick="switchTab('workout')" class="p-3 rounded-xl bg-[#030712]/55 border border-emerald-400/25 hover:border-emerald-400/55 text-left transition">
        <span class="font-monoHud text-[10px] uppercase text-emerald-300 block">Treino do Dia</span>
        <span class="text-xs font-semibold text-white">${wText}</span>
      </button>
      <button onclick="switchTab('studies')" class="p-3 rounded-xl bg-[#030712]/55 border border-blue-400/25 hover:border-blue-400/55 text-left transition">
        <span class="font-monoHud text-[10px] uppercase text-blue-300 block">Estudos</span>
        <span class="text-xs font-semibold text-white">${(info.totalMin / 60).toFixed(1)}h • ${info.studiesCount} sessões</span>
      </button>
      <button onclick="switchTab('diet')" class="p-3 rounded-xl bg-[#030712]/55 border border-cyan-400/25 hover:border-cyan-400/55 text-left transition">
        <span class="font-monoHud text-[10px] uppercase text-cyan-300 block">Dieta Hoje</span>
        <span class="text-xs font-semibold text-white">${info.totalKcal} / ${info.kcalGoal} kcal • ${info.totalProt}g P</span>
      </button>
    `;
  }

  renderAgendaCalendarGrid();

  // Filtros de tipo e categoria
  const typeBox = document.getElementById('agenda-type-filters');
  if (typeBox) {
    const types = [['all', 'Todos'], ['event', 'Eventos'], ['task', 'Tarefas'], ['checklist', 'Checklists']];
    typeBox.innerHTML = types.map(([k, lbl]) => `
      <button onclick="selectAgendaTypeFilter('${k}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${agendaSelectedType === k ? 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200' : 'bg-slate-800/70 border-slate-700 text-slate-300'}">${lbl}</button>
    `).join('');
  }

  const catBox = document.getElementById('agenda-cat-filters');
  if (catBox) {
    const cats = ['Todas', ...Object.keys(AGENDA_CATEGORIES)];
    catBox.innerHTML = cats.map(c => `
      <button onclick="selectAgendaCategory('${c}')" class="px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${agendaSelectedCategory === c ? 'bg-cyan-500/20 border-cyan-400/45 text-cyan-200' : 'bg-slate-800/70 border-slate-700 text-slate-300'}">${c}</button>
    `).join('');
  }

  const [y, m, d] = agendaSelectedISO.split('-').map(Number);
  const formattedDate = new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });

  const items = appState.agenda
    .filter(a => matchesAgendaISO(a, agendaSelectedISO))
    .filter(a => agendaSelectedType === 'all' || a.type === agendaSelectedType)
    .filter(a => agendaSelectedCategory === 'Todas' || a.category === agendaSelectedCategory)
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if ((a.priority === 'high') !== (b.priority === 'high')) return a.priority === 'high' ? -1 : 1;
      return (a.time || '99:99').localeCompare(b.time || '99:99');
    });

  const pendingCount = items.filter(a => !a.done).length;
  const doneCount = items.filter(a => a.done).length;

  const summaryEl = document.getElementById('agenda-day-summary');
  if (summaryEl) summaryEl.textContent = `${formattedDate} • ${pendingCount} pendente(s) • ${doneCount} concluído(s)`;

  const titleEl = document.getElementById('agenda-list-title');
  if (titleEl) titleEl.textContent = `Itens de ${formattedDate}`;

  const list = document.getElementById('agenda-list');
  if (!list) return;

  if (!items.length) {
    list.innerHTML = `<p class="text-sm text-slate-400">Nenhum item para esta data com os filtros atuais.</p>`;
    return;
  }

  list.innerHTML = items.map(item => {
    const cat = AGENDA_CATEGORIES[item.category] || AGENDA_CATEGORIES.Pessoal;
    const tp = AGENDA_TYPES[item.type] || AGENDA_TYPES.task;
    const isHigh = item.priority === 'high' && !item.done;
    const borderCls = isHigh ? 'border-rose-400/45' : 'border-cyan-500/15';

    const checklistHtml = item.type === 'checklist' ? `
      <div class="mt-2.5 pl-6 space-y-1.5 border-l border-emerald-400/25">
        ${(item.checklist || []).map(sub => `
          <button onclick="toggleChecklistSubItem('${item.id}', '${sub.id}')" class="flex items-center gap-2 text-xs text-left w-full">
            <span class="w-3.5 h-3.5 rounded border ${sub.done ? 'bg-emerald-400 border-emerald-400' : 'border-emerald-400/50'} shrink-0"></span>
            <span class="${sub.done ? 'line-through text-slate-500' : 'text-slate-200'}">${sub.text}</span>
          </button>`).join('')}
        <div class="flex items-center gap-1.5 pt-1">
          <input id="cl-add-${item.id}" type="text" placeholder="Novo item..." class="hud-input rounded-lg px-2 py-1 text-xs flex-1" onkeydown="if(event.key==='Enter'){event.preventDefault();addChecklistSubItem('${item.id}');}" />
          <button onclick="addChecklistSubItem('${item.id}')" class="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-xs font-semibold">+</button>
        </div>
      </div>` : '';

    return `
      <div class="p-3.5 rounded-xl bg-[#030712]/50 border ${borderCls}">
        <div class="flex items-start justify-between gap-3">
          <button onclick="toggleAgendaItem('${item.id}')" class="flex items-start gap-3 text-left flex-1 min-w-0">
            <span class="mt-0.5 w-4 h-4 rounded border ${item.done ? 'bg-cyan-400 border-cyan-400' : 'border-cyan-400/50'} shrink-0"></span>
            <div class="min-w-0 space-y-1">
              <p class="text-sm ${item.done ? 'line-through text-slate-500' : 'text-slate-100 font-medium'} break-words">${item.title}</p>
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="px-1.5 py-0.5 rounded border text-[10px] font-monoHud uppercase ${tp.badge}">${tp.label}</span>
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold ${cat.cls}">
                  <span class="w-1.5 h-1.5 rounded-full ${cat.dot}"></span>${item.category}
                </span>
                ${isHigh ? `<span class="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-400/40 text-[10px] text-rose-200 font-monoHud uppercase">Alta</span>` : ''}
                ${item.repeat !== 'once' ? `<span class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-slate-300 font-monoHud">${AGENDA_REPEAT_LABELS[item.repeat]}</span>` : ''}
              </div>
              ${item.notes ? `<p class="text-xs text-slate-400 break-words">${item.notes}</p>` : ''}
            </div>
          </button>
          <div class="flex flex-col items-end gap-2 shrink-0">
            ${item.time ? `<span class="font-monoHud text-xs font-bold text-cyan-300">${item.time}</span>` : ''}
            <button onclick="deleteAgendaItem('${item.id}')" class="text-slate-500 hover:text-rose-400 text-xs">Excluir</button>
          </div>
        </div>
        ${checklistHtml}
      </div>`;
  }).join('');
}

window.addEventListener('DOMContentLoaded', () => {
  buildAgendaUI();
  renderAgenda();
  if (window.CoreBus) {
    CoreBus.on('study:updated', () => renderAgenda());
    CoreBus.on('diet:updated', () => renderAgenda());
    CoreBus.on('workout:updated', () => renderAgenda());
  }
});



// ===== MENU DE CONTEXTO PERSONALIZADO (BOTÃO DIREITO NA AGENDA) =====
function getAgendaContextMenuEl() {
  let menu = document.getElementById('agenda-context-menu');
  if (!menu) {
    menu = document.createElement('div');
    menu.id = 'agenda-context-menu';
    menu.className = 'hidden';
    document.body.appendChild(menu);
  }
  return menu;
}

function hideAgendaContextMenu() {
  const menu = document.getElementById('agenda-context-menu');
  if (menu) menu.classList.add('hidden');
}

function openAgendaContextMenu(x, y, headerText, actions) {
  const menu = getAgendaContextMenuEl();
  const esc = typeof escapeHtml === 'function' ? escapeHtml : (s => String(s ?? ''));

  menu.innerHTML = `
    <div class="ctx-header">${esc(headerText)}</div>
    ${actions.map((act, idx) => {
      if (act.sep) return '<div class="ctx-sep"></div>';
      const cls = act.danger ? 'ctx-item ctx-danger' : 'ctx-item';
      return `<button type="button" class="${cls}" data-ctx-idx="${idx}">${act.icon ? `<span>${act.icon}</span>` : ''}<span>${esc(act.label)}</span></button>`;
    }).join('')}
  `;

  menu.querySelectorAll('[data-ctx-idx]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const act = actions[Number(btn.getAttribute('data-ctx-idx'))];
      hideAgendaContextMenu();
      if (act && typeof act.onClick === 'function') act.onClick();
    });
  });

  menu.classList.remove('hidden');
  const rect = menu.getBoundingClientRect();
  const left = (x + rect.width > window.innerWidth - 8) ? Math.max(8, window.innerWidth - rect.width - 8) : x;
  const top = (y + rect.height > window.innerHeight - 8) ? Math.max(8, window.innerHeight - rect.height - 8) : y;
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

function quickCreateFromContext(iso, type) {
  selectAgendaDate(iso);
  const typeSel = document.getElementById('agenda-v2-type');
  const titleInput = document.getElementById('agenda-v2-title');
  if (typeSel) {
    typeSel.value = type;
    if (typeof toggleChecklistInputRow === 'function') toggleChecklistInputRow();
  }
  if (titleInput) {
    titleInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => titleInput.focus(), 180);
  }
}

function duplicateAgendaItemTomorrow(id) {
  const src = appState.agenda.find(a => a.id === id);
  if (!src) return;
  const [y, m, d] = (src.date || getLocalISO()).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + 1);
  const nextISO = typeof getLocalISO === 'function' ? getLocalISO(dt) : dt.toISOString().slice(0, 10);

  const copy = JSON.parse(JSON.stringify(src));
  copy.id = `a_${Date.now()}`;
  copy.date = nextISO;
  copy.dayKey = getDayKeyFromISO(nextISO);
  copy.done = false;
  copy.externalId = null;
  copy.syncWithGoogle = false;
  copy.syncedAt = null;
  copy.createdAt = typeof getLocalISO === 'function' ? getLocalISO() : nextISO;
  if (Array.isArray(copy.checklist)) {
    copy.checklist = copy.checklist.map((c, i) => ({ ...c, id: `ci_${Date.now()}_${i}`, done: false }));
  }

  appState.agenda.unshift(copy);
  saveState();
  renderAgenda();
  if (window.CoreBus) CoreBus.emit('agenda:changed', copy);
  showToast(`Duplicado para ${nextISO}.`);
}

function toggleAgendaPriority(id) {
  const item = appState.agenda.find(a => a.id === id);
  if (!item) return;
  item.priority = item.priority === 'high' ? 'normal' : 'high';
  saveState();
  renderAgenda();
  if (window.CoreBus) CoreBus.emit('agenda:changed', item);
}

// Intercepta o botão direito apenas dentro da aba Agenda
document.addEventListener('contextmenu', (e) => {
  const tabAgenda = document.getElementById('tab-agenda');
  if (!tabAgenda || tabAgenda.classList.contains('hidden') || !tabAgenda.contains(e.target)) return;

  // 1. Clique direito em uma célula de dia (grade mensal ou semanal)
  const dayBtn = e.target.closest('#agenda-calendar-wrapper button[onclick*="selectAgendaDate"]');
  if (dayBtn) {
    const match = (dayBtn.getAttribute('onclick') || '').match(/selectAgendaDate\('(\d{4}-\d{2}-\d{2})'\)/);
    if (!match) return;
    e.preventDefault();
    const iso = match[1];
    const [y, m, d] = iso.split('-').map(Number);
    const labelDate = new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });

    openAgendaContextMenu(e.clientX, e.clientY, labelDate, [
      { icon: '☑', label: 'Nova Tarefa', onClick: () => quickCreateFromContext(iso, 'task') },
      { icon: '📅', label: 'Novo Evento', onClick: () => quickCreateFromContext(iso, 'event') },
      { icon: '☰', label: 'Novo Checklist', onClick: () => quickCreateFromContext(iso, 'checklist') },
      { sep: true },
      { icon: '👁', label: 'Abrir este dia', onClick: () => selectAgendaDate(iso) },
      { icon: '↻', label: 'Sincronizar Google Agenda', onClick: () => {
        if (typeof syncWithGoogleCalendar === 'function') syncWithGoogleCalendar();
        else showToast('Módulo Google Agenda não carregado.');
      }},
      { sep: true },
      { icon: '⌫', label: 'Limpar concluídas do dia', danger: true, onClick: () => {
        selectAgendaDate(iso);
        clearDoneAgendaItems();
      }}
    ]);
    return;
  }

  // 2. Clique direito em um item da lista do dia
  const listEl = e.target.closest('#agenda-list > div');
  if (listEl) {
    const toggleBtn = listEl.querySelector('button[onclick*="toggleAgendaItem"]');
    const match = (toggleBtn?.getAttribute('onclick') || '').match(/toggleAgendaItem\('([^']+)'\)/);
    if (!match) return;
    const itemId = match[1];
    const item = appState.agenda.find(a => a.id === itemId);
    if (!item) return;

    e.preventDefault();
    openAgendaContextMenu(e.clientX, e.clientY, item.title, [
      { icon: item.done ? '↩' : '✓', label: item.done ? 'Marcar como pendente' : 'Marcar como concluída', onClick: () => toggleAgendaItem(itemId) },
      { icon: '!', label: item.priority === 'high' ? 'Mudar para Prioridade Normal' : 'Marcar como Prioridade Alta', onClick: () => toggleAgendaPriority(itemId) },
      { icon: '⧉', label: 'Duplicar para o dia seguinte', onClick: () => duplicateAgendaItemTomorrow(itemId) },
      { sep: true },
      { icon: '↻', label: 'Sincronizar com Google Agenda', onClick: () => {
        if (typeof syncWithGoogleCalendar === 'function') syncWithGoogleCalendar();
        else showToast('Módulo Google Agenda não carregado.');
      }},
      { sep: true },
      { icon: '✕', label: 'Excluir item', danger: true, onClick: () => deleteAgendaItem(itemId) }
    ]);
  }
});

// Fecha o menu ao clicar fora, rolar ou apertar ESC
document.addEventListener('click', hideAgendaContextMenu);
document.addEventListener('scroll', hideAgendaContextMenu, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideAgendaContextMenu();
});
