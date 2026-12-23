// Plano Trimestral (12 semanas) + Analisador Automatico de Restricoes
(function () {
  var GOAL_LABELS = {
    hypertrophy: 'Hipertrofia',
    strength: 'Forca e Carga',
    recomp: 'Recomposicao Corporal',
    fat_loss: 'Definicao'
  };

  var LEVEL_LABELS = {
    beginner: 'Iniciante',
    intermediate: 'Intermediario',
    advanced: 'Avancado'
  };

  var GOAL_PRESETS = {
    hypertrophy: { setsMod: 0, repsBase: '8-12', rest: '75-90s' },
    strength:    { setsMod: 1, repsBase: '4-6',  rest: '120-180s' },
    recomp:      { setsMod: 0, repsBase: '8-10', rest: '60-90s' },
    fat_loss:    { setsMod: 0, repsBase: '10-15', rest: '45-60s' }
  };

  var SPLIT_TEMPLATES = {
    '3': [
      { day: 'Treino A', focus: 'Peito, Ombros e Triceps', exs: ['Supino reto barra', 'Supino inclinado halteres', 'Desenvolvimento halteres', 'Elevacao lateral', 'Triceps corda'] },
      { day: 'Treino B', focus: 'Costas e Biceps', exs: ['Puxada frontal', 'Remada curvada', 'Remada baixa polia', 'Face pull', 'Rosca direta'] },
      { day: 'Treino C', focus: 'Pernas e Core', exs: ['Agachamento livre', 'Leg press', 'Mesa flexora', 'Panturrilha em pe', 'Prancha abdominal'] }
    ],
    '4': [
      { day: 'Upper A', focus: 'Superiores (Foco Forca)', exs: ['Supino reto barra', 'Remada curvada', 'Desenvolvimento barra', 'Puxada frontal', 'Triceps testa', 'Rosca direta'] },
      { day: 'Lower A', focus: 'Inferiores (Quadriceps)', exs: ['Agachamento livre', 'Leg press', 'Cadeira extensora', 'Mesa flexora', 'Panturrilha em pe'] },
      { day: 'Upper B', focus: 'Superiores (Volume)', exs: ['Supino inclinado halteres', 'Remada baixa polia', 'Elevacao lateral', 'Crucifixo polia', 'Rosca martelo', 'Triceps corda'] },
      { day: 'Lower B', focus: 'Inferiores (Posterior)', exs: ['Levantamento terra romeno', 'Afundo / Bulgaro', 'Cadeira flexora', 'Abdutora', 'Abdominal infra'] }
    ],
    '5': [
      { day: 'Treino A', focus: 'Peito', exs: ['Supino reto barra', 'Supino inclinado halteres', 'Crucifixo polia', 'Peck deck', 'Triceps corda'] },
      { day: 'Treino B', focus: 'Costas', exs: ['Puxada frontal', 'Remada curvada', 'Remada serrote', 'Pulldown corda', 'Rosca direta'] },
      { day: 'Treino C', focus: 'Pernas (Completo)', exs: ['Agachamento livre', 'Leg press', 'Mesa flexora', 'Cadeira extensora', 'Panturrilha em pe'] },
      { day: 'Treino D', focus: 'Ombros e Core', exs: ['Desenvolvimento halteres', 'Elevacao lateral polia', 'Crucifixo inverso', 'Encolhimento', 'Prancha abdominal'] },
      { day: 'Treino E', focus: 'Bracos e Posteriores', exs: ['Rosca barra W', 'Rosca martelo', 'Triceps frances', 'Triceps pulley', 'Stiff halteres'] }
    ]
  };

  // Regras locais de substituicao automatica
  var RESTRICTION_RULES = [
    {
      triggers: ['joelho', 'patela', 'menisco'],
      label: 'Protecao de joelho',
      swaps: {
        'Agachamento livre': 'Leg press 45 (amplitude confortavel)',
        'Afundo / Bulgaro': 'Elevacao pelvica (Hip Thrust)',
        'Cadeira extensora': 'Isometria de quadriceps / Cadeira extensora curta'
      }
    },
    {
      triggers: ['lombar', 'coluna', 'costas baixa', 'hernia'],
      label: 'Protecao lombar',
      swaps: {
        'Agachamento livre': 'Leg press 45 (lombar apoiada)',
        'Remada curvada': 'Remada apoiada no banco ou maquina',
        'Levantamento terra romeno': 'Mesa flexora',
        'Stiff halteres': 'Cadeira flexora'
      }
    },
    {
      triggers: ['ombro', 'manguito', 'escapula'],
      label: 'Protecao de ombro',
      swaps: {
        'Supino reto barra': 'Supino neutro com halteres',
        'Desenvolvimento barra': 'Desenvolvimento com halteres (pegada neutra)',
        'Triceps testa': 'Triceps corda na polia'
      }
    },
    {
      triggers: ['sem agachamento', 'evitar agachamento'],
      label: 'Sem agachamento livre',
      swaps: {
        'Agachamento livre': 'Leg press 45 ou Hack machine'
      }
    },
    {
      triggers: ['sem barra', 'so halteres', 'apenas halteres'],
      label: 'Preferencia por halteres',
      swaps: {
        'Supino reto barra': 'Supino reto com halteres',
        'Desenvolvimento barra': 'Desenvolvimento com halteres',
        'Rosca barra W': 'Rosca alternada com halteres',
        'Remada curvada': 'Remada serrote com halteres'
      }
    },
    {
      triggers: ['sem polia', 'sem cabo'],
      label: 'Sem polia/cabo',
      swaps: {
        'Crucifixo polia': 'Crucifixo com halteres',
        'Remada baixa polia': 'Remada serrote com halteres',
        'Elevacao lateral polia': 'Elevacao lateral com halteres',
        'Triceps corda': 'Triceps frances com halteres',
        'Triceps pulley': 'Triceps coice com halteres',
        'Pulldown corda': 'Pullover com halteres',
        'Face pull': 'Crucifixo inverso com halteres'
      }
    },
    {
      triggers: ['sem leg press', 'sem maquina'],
      label: 'Substituir maquinas',
      swaps: {
        'Leg press': 'Agachamento goblet com halter',
        'Mesa flexora': 'Stiff com halteres',
        'Cadeira flexora': 'Levantamento terra romeno',
        'Cadeira extensora': 'Afundo com halteres',
        'Peck deck': 'Crucifixo com halteres'
      }
    }
  ];

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function applyRestrictions(baseSplits, notes) {
    var norm = normalizeText(notes);
    var splits = JSON.parse(JSON.stringify(baseSplits));
    var applied = [];

    if (!norm) return { splits: splits, applied: applied };

    RESTRICTION_RULES.forEach(function (rule) {
      var matched = rule.triggers.some(function (t) { return norm.indexOf(t) !== -1; });
      if (!matched) return;

      var count = 0;
      splits.forEach(function (sp) {
        sp.exs = sp.exs.map(function (ex) {
          if (rule.swaps[ex]) {
            count++;
            return rule.swaps[ex];
          }
          return ex;
        });
      });
      if (count > 0) {
        applied.push(rule.label + ' (' + count + ' troca' + (count > 1 ? 's' : '') + ')');
      }
    });

    return { splits: splits, applied: applied };
  }

  function ensureQuarterlyState() {
    if (!appState.workoutSystem) appState.workoutSystem = {};
    return appState.workoutSystem;
  }

  function buildPhases(goal) {
    var p = GOAL_PRESETS[goal] || GOAL_PRESETS.hypertrophy;
    return [
      { weeks: '1-4', name: 'Fase 1: Base e Tecnica', desc: 'Execucao limpa (' + p.repsBase + ' reps, descanso ' + p.rest + '). Deixe 2 reps na reserva.' },
      { weeks: '5-8', name: 'Fase 2: Progressao de Carga', desc: 'Tente subir +2.5 kg ou +1 rep por semana nos exercicios compostos.' },
      { weeks: '9-12', name: 'Fase 3: Intensificacao + Deload', desc: 'Semanas 9-11 no limite controlado (1 rep na reserva). Semana 12: reduza 30% da carga.' }
    ];
  }

  function getQuarterMetrics() {
    var ws = ensureQuarterlyState();
    var sessions = Array.isArray(ws.sessionHistory) ? ws.sessionHistory : [];
    var meas = Array.isArray(ws.measurements) ? ws.measurements : [];

    var weightDiff = null;
    if (meas.length >= 2) {
      var latest = parseFloat(meas[0].weight);
      var first = parseFloat(meas[meas.length - 1].weight);
      if (!isNaN(latest) && !isNaN(first)) weightDiff = (latest - first).toFixed(1);
    }

    var tonnageDiff = null;
    if (sessions.length >= 2) {
      var firstT = Number(sessions[0].tonnage || 0);
      var lastT = Number(sessions[sessions.length - 1].tonnage || 0);
      tonnageDiff = Math.round(lastT - firstT);
    }

    return { totalSessions: sessions.length, weightDiff: weightDiff, tonnageDiff: tonnageDiff };
  }

  window.toggleQuarterlyWizard = function (show) {
    var ws = ensureQuarterlyState();
    ws._showWizard = show;
    renderQuarterlyPanel();
  };

  window.shiftQuarterWeek = function (delta) {
    var ws = ensureQuarterlyState();
    if (!ws.quarterlyPlan) return;
    var next = (ws.quarterlyPlan.currentWeek || 1) + delta;
    ws.quarterlyPlan.currentWeek = Math.max(1, Math.min(12, next));
    saveState();
    renderQuarterlyPanel();
  };

  window.saveQuarterlyPlan = function (e) {
    e.preventDefault();
    var level = (document.getElementById('qp-level') || {}).value || 'intermediate';
    var goal = (document.getElementById('qp-goal') || {}).value || 'hypertrophy';
    var days = (document.getElementById('qp-days') || {}).value || '4';
    var notes = ((document.getElementById('qp-notes') || {}).value || '').trim();

    var adapted = applyRestrictions(SPLIT_TEMPLATES[days] || SPLIT_TEMPLATES['4'], notes);

    var ws = ensureQuarterlyState();
    ws.quarterlyPlan = {
      level: level,
      goal: goal,
      days: days,
      notes: notes,
      appliedRules: adapted.applied,
      currentWeek: 1,
      startDate: typeof getLocalISO === 'function' ? getLocalISO() : new Date().toISOString().slice(0, 10),
      splits: adapted.splits,
      phases: buildPhases(goal)
    };
    ws._showWizard = false;
    saveState();
    renderQuarterlyPanel();
    if (typeof showToast === 'function') {
      showToast(adapted.applied.length ? 'Plano gerado com ' + adapted.applied.length + ' ajuste(s) automatico(s)!' : 'Plano trimestral gerado!');
    }
  };

  function injectQuarterlyCard() {
    var sec = document.getElementById('tab-workout');
    if (!sec) return null;
    var existing = document.getElementById('quarterly-plan-card');
    if (existing) return existing;
    var card = document.createElement('div');
    card.id = 'quarterly-plan-card';
    card.className = 'glass-panel hud-corners rounded-2xl p-5 space-y-4';
    sec.prepend(card);
    return card;
  }

  window.renderQuarterlyPanel = function () {
    var card = injectQuarterlyCard();
    if (!card) return;
    var ws = ensureQuarterlyState();
    var plan = ws.quarterlyPlan;
    var showWizard = !plan || ws._showWizard;
    var esc = typeof escapeHtml === 'function' ? escapeHtml : function (s) { return String(s || ''); };

    if (showWizard) {
      card.innerHTML =
        '<div class="flex items-center justify-between gap-2">' +
          '<div>' +
            '<h3 class="font-hud text-base font-semibold text-white">Configurar Plano Trimestral (12 Semanas)</h3>' +
            '<p class="text-xs text-slate-400">Responda abaixo para gerar sua divisao de academia e adaptar exercicios automaticamente.</p>' +
          '</div>' +
          (plan ? '<button type="button" onclick="toggleQuarterlyWizard(false)" class="px-3 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-300">Cancelar</button>' : '') +
        '</div>' +
        '<form onsubmit="saveQuarterlyPlan(event)" class="grid grid-cols-1 md:grid-cols-3 gap-3">' +
          '<label class="space-y-1 text-xs text-slate-300">' +
            '<span class="font-monoHud text-[10px] uppercase text-cyan-300">Nivel atual</span>' +
            '<select id="qp-level" class="hud-input w-full rounded-xl px-3 py-2 text-xs">' +
              '<option value="beginner"' + (plan && plan.level === 'beginner' ? ' selected' : '') + '>Iniciante (menos de 1 ano)</option>' +
              '<option value="intermediate"' + (!plan || plan.level === 'intermediate' ? ' selected' : '') + '>Intermediario (1 a 3 anos)</option>' +
              '<option value="advanced"' + (plan && plan.level === 'advanced' ? ' selected' : '') + '>Avancado (+3 anos)</option>' +
            '</select>' +
          '</label>' +
          '<label class="space-y-1 text-xs text-slate-300">' +
            '<span class="font-monoHud text-[10px] uppercase text-cyan-300">Objetivo do trimestre</span>' +
            '<select id="qp-goal" class="hud-input w-full rounded-xl px-3 py-2 text-xs">' +
              '<option value="hypertrophy"' + (!plan || plan.goal === 'hypertrophy' ? ' selected' : '') + '>Hipertrofia</option>' +
              '<option value="strength"' + (plan && plan.goal === 'strength' ? ' selected' : '') + '>Forca e carga</option>' +
              '<option value="recomp"' + (plan && plan.goal === 'recomp' ? ' selected' : '') + '>Recomposicao corporal</option>' +
              '<option value="fat_loss"' + (plan && plan.goal === 'fat_loss' ? ' selected' : '') + '>Definicao</option>' +
            '</select>' +
          '</label>' +
          '<label class="space-y-1 text-xs text-slate-300">' +
            '<span class="font-monoHud text-[10px] uppercase text-cyan-300">Dias por semana</span>' +
            '<select id="qp-days" class="hud-input w-full rounded-xl px-3 py-2 text-xs">' +
              '<option value="3"' + (plan && plan.days === '3' ? ' selected' : '') + '>3 dias/semana (ABC)</option>' +
              '<option value="4"' + (!plan || plan.days === '4' ? ' selected' : '') + '>4 dias/semana (Upper/Lower)</option>' +
              '<option value="5"' + (plan && plan.days === '5' ? ' selected' : '') + '>5 dias/semana (ABCDE)</option>' +
            '</select>' +
          '</label>' +
          '<label class="space-y-1 text-xs text-slate-300 md:col-span-2">' +
            '<span class="font-monoHud text-[10px] uppercase text-cyan-300">Restricoes ou preferencias (analise automatica)</span>' +
            '<input id="qp-notes" type="text" value="' + esc(plan && plan.notes ? plan.notes : '') + '" placeholder="Ex.: joelho, lombar, ombro, sem barra, sem agachamento, sem polia..." class="hud-input w-full rounded-xl px-3 py-2 text-xs" />' +
          '</label>' +
          '<div class="flex items-end">' +
            '<button type="submit" class="btn-neon w-full rounded-xl px-4 py-2 text-xs font-semibold">Gerar Plano Trimestral</button>' +
          '</div>' +
        '</form>';
      return;
    }

    var p = GOAL_PRESETS[plan.goal] || GOAL_PRESETS.hypertrophy;
    var baseSets = plan.level === 'advanced' ? 4 : 3;
    var setsTxt = (baseSets + p.setsMod) + 'x' + p.repsBase;
    var cw = plan.currentWeek || 1;
    var pct = Math.round((cw / 12) * 100);
    var phaseIdx = cw <= 4 ? 0 : (cw <= 8 ? 1 : 2);
    var curPhase = plan.phases[phaseIdx];
    var m = getQuarterMetrics();

    var splitsHtml = plan.splits.map(function (sp) {
      var lis = sp.exs.map(function (ex) { return window.renderExerciseMediaRow ? window.renderExerciseMediaRow(ex, sp.focus) : ('<li>' + ex + '</li>'); }).join('');
      return '<div class="p-3 rounded-xl bg-[#030712]/50 border border-cyan-500/15 space-y-1.5">' +
        '<div class="flex items-center justify-between gap-2">' +
          '<span class="font-hud text-xs font-semibold text-white">' + sp.day + '</span>' +
          '<span class="font-monoHud text-[10px] text-cyan-300">' + setsTxt + '</span>' +
        '</div>' +
        '<p class="text-[11px] text-slate-400">' + sp.focus + '</p>' +
        '<div class="space-y-1.5">' + lis + '</div>' +
      '</div>';
    }).join('');

    var appliedHtml = (plan.appliedRules && plan.appliedRules.length)
      ? '<span class="block mt-1 text-emerald-300">Ajustes aplicados: ' + esc(plan.appliedRules.join(' | ')) + '</span>'
      : '';

    card.innerHTML =
      '<div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">' +
        '<div>' +
          '<h3 class="font-hud text-base font-semibold text-white">Plano Trimestral - ' + GOAL_LABELS[plan.goal] + ' (' + LEVEL_LABELS[plan.level] + ')</h3>' +
          '<p class="text-[11px] text-cyan-300/85">Inicio: ' + plan.startDate + ' | ' + plan.days + ' dias/semana | ' + curPhase.name + '</p>' +
        '</div>' +
        '<div class="flex items-center gap-2">' +
          '<button type="button" onclick="shiftQuarterWeek(-1)" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200">-</button>' +
          '<span class="font-monoHud text-xs text-white font-semibold">Sem ' + cw + '/12</span>' +
          '<button type="button" onclick="shiftQuarterWeek(1)" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200">+</button>' +
          '<button type="button" onclick="toggleQuarterlyWizard(true)" class="px-2.5 py-1 rounded-lg bg-slate-800 border border-cyan-400/35 text-[11px] text-cyan-200">Refazer</button>' +
        '</div>' +
      '</div>' +
      '<div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">' +
        '<div class="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all" style="width:' + pct + '%"></div>' +
      '</div>' +
      '<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">' +
        '<div class="p-2.5 rounded-xl bg-[#030712]/55 border border-cyan-500/20">' +
          '<span class="font-monoHud text-[10px] uppercase text-slate-400 block">Sessoes registradas</span>' +
          '<span class="font-hud text-sm font-bold text-white">' + m.totalSessions + '</span>' +
        '</div>' +
        '<div class="p-2.5 rounded-xl bg-[#030712]/55 border border-emerald-500/20">' +
          '<span class="font-monoHud text-[10px] uppercase text-slate-400 block">Variacao de peso</span>' +
          '<span class="font-hud text-sm font-bold text-emerald-300">' + (m.weightDiff !== null ? (Number(m.weightDiff) > 0 ? '+' : '') + m.weightDiff + ' kg' : 'Registre medidas') + '</span>' +
        '</div>' +
        '<div class="p-2.5 rounded-xl bg-[#030712]/55 border border-blue-500/20">' +
          '<span class="font-monoHud text-[10px] uppercase text-slate-400 block">Variacao de tonelagem</span>' +
          '<span class="font-hud text-sm font-bold text-blue-300">' + (m.tonnageDiff !== null ? (m.tonnageDiff > 0 ? '+' : '') + m.tonnageDiff + ' kg' : 'Registre treinos') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="p-3 rounded-xl bg-[#030712]/55 border border-slate-800 text-xs text-slate-300">' +
        '<strong class="text-cyan-200">' + curPhase.name + ' (Sem ' + curPhase.weeks + '):</strong> ' + curPhase.desc +
        (plan.notes ? '<span class="block mt-1 text-slate-400">Observacoes: ' + esc(plan.notes) + '</span>' : '') +
        appliedHtml +
      '</div>' +
      '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">' + splitsHtml + '</div>';
  };

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(renderQuarterlyPanel, 120);
    if (window.CoreBus) {
      CoreBus.on('workout:updated', function () { setTimeout(renderQuarterlyPanel, 50); });
    }
  });
})();

