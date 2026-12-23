// Sincroniza appState.workoutSystem.quarterlyPlan -> core_os_ficha_hibrida_v1
(function () {
  var STORAGE_KEY = 'core_os_ficha_hibrida_v1';
  var DAY_KEYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'];
  var DAY_MAP = {
    seg: 'Seg', segunda: 'Seg',
    ter: 'Ter', terca: 'Ter', 'terça': 'Ter',
    qua: 'Qua', quarta: 'Qua',
    qui: 'Qui', quinta: 'Qui',
    sex: 'Sex', sexta: 'Sex',
    sab: 'Sab', sabado: 'Sab', 'sábado': 'Sab',
    dom: 'Dom', domingo: 'Dom'
  };

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }

  function pickDayKey(label, index) {
    var n = norm(label);
    var keys = Object.keys(DAY_MAP);
    for (var i = 0; i < keys.length; i++) {
      if (n.indexOf(keys[i]) !== -1) return DAY_MAP[keys[i]];
    }
    // Se vier como "Treino A", "Dia 1", etc., distribui em Seg, Ter, Qua...
    return DAY_KEYS[index % DAY_KEYS.length];
  }

  function loadFicha() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.days) return parsed;
      }
    } catch (e) {}
    return {
      activeDay: 'Seg',
      restSec: 60,
      days: {
        Seg: { title: 'Peito e Triceps', items: [] },
        Ter: { title: 'Costas e Biceps', items: [] },
        Qua: { title: 'Pernas', items: [] },
        Qui: { title: 'Ombros e Core', items: [] },
        Sex: { title: 'Superior / Full Body', items: [] },
        Sab: { title: 'Cardio / Mobilidade', items: [] },
        Dom: { title: 'Descanso', items: [] }
      }
    };
  }

  function goalDefaults(goal) {
    if (goal === 'strength') return { sets: 4, reps: '5-8', restSec: 120 };
    if (goal === 'conditioning' || goal === 'endurance') return { sets: 3, reps: '12-15', restSec: 45 };
    return { sets: 3, reps: '8-12', restSec: 60 };
  }

  window.syncQuarterlyToFicha = function (skipConfirm) {
    var plan = window.appState && appState.workoutSystem && appState.workoutSystem.quarterlyPlan;
    if (!plan || !Array.isArray(plan.splits) || !plan.splits.length) {
      if (typeof showToast === 'function') showToast('Gere um Plano 12 Semanas primeiro.');
      return false;
    }

    if (!skipConfirm) {
      var ok = confirm(
        'Aplicar o Plano 12 Semanas no Treino de Hoje?\n\n' +
        'Isso vai atualizar os dias correspondentes (Seg a Dom) na sua Ficha Semanal Hibrida. ' +
        'Cargas em kg de exercicios com o mesmo nome serao mantidas.'
      );
      if (!ok) return false;
    }

    var ficha = loadFicha();
    var defs = goalDefaults(plan.goal);

    // Guarda cargas antigas por nome normalizado
    var oldKg = {};
    DAY_KEYS.forEach(function (dk) {
      var list = (ficha.days[dk] && ficha.days[dk].items) || [];
      list.forEach(function (it) {
        if (it.kg) oldKg[norm(it.name)] = it.kg;
      });
    });

    ficha.restSec = defs.restSec;

    plan.splits.forEach(function (sp, idx) {
      var dk = pickDayKey(sp.day, idx);
      var exs = Array.isArray(sp.exs) ? sp.exs : [];
      ficha.days[dk] = {
        title: sp.focus || sp.day || ('Treino ' + dk),
        items: exs.map(function (exName, exIdx) {
          return {
            id: 'qp_' + dk + '_' + exIdx + '_' + Date.now(),
            name: String(exName),
            sets: defs.sets,
            reps: defs.reps,
            kg: oldKg[norm(exName)] || '',
            done: false
          };
        })
      };
    });

    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(ficha)); } catch (e) {}
    if (typeof showToast === 'function') showToast('Plano aplicado no Treino de Hoje!');
    setTimeout(function () { location.reload(); }, 350);
    return true;
  };

  function injectSyncButton() {
    var card = document.getElementById('quarterly-plan-card');
    if (!card || document.getElementById('qp-sync-ficha-btn')) return;

    var bar = document.createElement('div');
    bar.id = 'qp-sync-ficha-bar';
    bar.className = 'flex flex-wrap items-center justify-between gap-2 pt-2 mt-2 border-t border-cyan-500/20';
    bar.innerHTML =
      '<span class="text-[11px] text-slate-400">Envie esta divisao para a aba <strong>Treino de Hoje</strong> (mantem suas cargas em kg).</span>' +
      '<button type="button" id="qp-sync-ficha-btn" onclick="window.syncQuarterlyToFicha(false)" ' +
        'class="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-medium cursor-pointer">' +
        'Aplicar no Treino de Hoje' +
      '</button>';
    card.appendChild(bar);
  }

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(injectSyncButton, 450);
    if (window.CoreBus) {
      CoreBus.on('workout:updated', function () { setTimeout(injectSyncButton, 120); });
    }
  });
})();
