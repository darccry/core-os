// Ficha Semanal Hibrida (organizacao por dia + controle de series/carga + cronometro)
(function () {
  var STORAGE_KEY = 'core_os_ficha_hibrida_v1';
  var DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'];
  var DAY_NAMES = {
    Seg: 'Segunda', Ter: 'Terca', Qua: 'Quarta',
    Qui: 'Quinta', Sex: 'Sexta', Sab: 'Sabado', Dom: 'Domingo'
  };

  function todayKey() {
    var map = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab'];
    return map[new Date().getDay()] || 'Seg';
  }

  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.days) return parsed;
      }
    } catch (e) {}
    return {
      activeDay: todayKey(),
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

  function saveData() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var state = loadData();
  var timerId = null;
  var remaining = state.restSec || 60;

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function beep() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(function () { osc.stop(); ctx.close(); }, 220);
    } catch (e) {}
  }

  function updateTimerUI() {
    var el = document.getElementById('fh-timer-display');
    if (el) el.textContent = formatTime(remaining);
  }

  window.fhStartTimer = function (seconds) {
    stopTimer();
    remaining = typeof seconds === 'number' ? seconds : (state.restSec || 60);
    updateTimerUI();
    timerId = setInterval(function () {
      remaining--;
      updateTimerUI();
      if (remaining <= 0) {
        stopTimer();
        remaining = state.restSec || 60;
        beep();
        if (typeof showToast === 'function') showToast('Descanso finalizado!');
      }
    }, 1000);
  };

  window.fhResetTimer = function () {
    stopTimer();
    remaining = state.restSec || 60;
    updateTimerUI();
  };

  window.fhSetRest = function (sec) {
    state.restSec = sec;
    saveData();
    window.fhResetTimer();
    render();
  };

  window.fhSelectDay = function (day) {
    state.activeDay = day;
    saveData();
    render();
  };

  window.fhRenameDay = function (val) {
    if (!state.days[state.activeDay]) return;
    state.days[state.activeDay].title = val;
    saveData();
  };

  window.fhAddItem = function () {
    var nameEl = document.getElementById('fh-add-name');
    var setsEl = document.getElementById('fh-add-sets');
    var repsEl = document.getElementById('fh-add-reps');
    var kgEl = document.getElementById('fh-add-kg');
    var name = nameEl ? nameEl.value.trim() : '';
    if (!name) return;

    state.days[state.activeDay].items.push({
      id: Date.now() + '_' + Math.floor(Math.random() * 999),
      name: name,
      sets: parseInt((setsEl && setsEl.value) || '3', 10) || 3,
      reps: (repsEl && repsEl.value.trim()) || '10-12',
      kg: (kgEl && kgEl.value.trim()) || '',
      done: false
    });
    saveData();
    if (nameEl) nameEl.value = '';
    var sug = document.getElementById('fh-suggest-box');
    if (sug) { sug.innerHTML = ''; sug.classList.add('hidden'); }
    render();
  };

  window.fhToggleDone = function (id) {
    var list = state.days[state.activeDay].items;
    var item = list.find(function (x) { return x.id === id; });
    if (!item) return;
    item.done = !item.done;
    saveData();
    if (item.done) window.fhStartTimer(state.restSec || 60);
    render();
  };

  window.fhUpdateField = function (id, field, val) {
    var list = state.days[state.activeDay].items;
    var item = list.find(function (x) { return x.id === id; });
    if (!item) return;
    item[field] = val;
    saveData();
  };

  window.fhRemoveItem = function (id) {
    var d = state.days[state.activeDay];
    d.items = d.items.filter(function (x) { return x.id !== id; });
    saveData();
    render();
  };

  window.fhClearDone = function () {
    state.days[state.activeDay].items.forEach(function (x) { x.done = false; });
    saveData();
    render();
  };

  window.fhPickSuggestion = function (name) {
    var nameEl = document.getElementById('fh-add-name');
    if (nameEl) nameEl.value = name;
    var sug = document.getElementById('fh-suggest-box');
    if (sug) { sug.innerHTML = ''; sug.classList.add('hidden'); }
  };

  window.fhOnSearchInput = function (val) {
    var sug = document.getElementById('fh-suggest-box');
    if (!sug) return;
    var q = String(val || '').trim();
    if (!q || typeof window.searchExerciciosPtBr !== 'function') {
      sug.innerHTML = '';
      sug.classList.add('hidden');
      return;
    }
    var list = window.searchExerciciosPtBr(q, 6);
    if (!list.length) {
      sug.innerHTML = '';
      sug.classList.add('hidden');
      return;
    }
    sug.classList.remove('hidden');
    sug.innerHTML = list.map(function (it) {
      var safe = esc(it.name).replace(/'/g, "\\'");
      return '<button type="button" onclick="fhPickSuggestion(\'' + safe + '\')" ' +
        'class="w-full text-left px-2.5 py-1.5 text-xs text-slate-200 hover:bg-cyan-500/15 border-b border-slate-800/80 last:border-b-0">' +
        esc(it.name) +
      '</button>';
    }).join('');
  };

  function render() {
    var card = document.getElementById('ficha-hibrida-card');
    if (!card) return;
    var day = state.activeDay;
    var data = state.days[day] || { title: '', items: [] };
    var doneCount = data.items.filter(function (x) { return x.done; }).length;
    var pct = data.items.length ? Math.round((doneCount / data.items.length) * 100) : 0;

    var tabsHtml = DAYS.map(function (d) {
      var active = d === day;
      var cnt = (state.days[d] && state.days[d].items.length) || 0;
      return '<button type="button" onclick="fhSelectDay(\'' + d + '\')" ' +
        'class="px-2.5 py-1.5 rounded-lg text-[11px] font-monoHud transition border ' +
        (active
          ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
          : 'bg-[#030712]/60 border-slate-800 text-slate-400 hover:text-slate-200') + '">' +
        d + (cnt ? ' <span class="opacity-70">(' + cnt + ')</span>' : '') +
      '</button>';
    }).join('');

    var rowsHtml = data.items.length
      ? data.items.map(function (it) {
          var media = window.getExerciseMedia ? window.getExerciseMedia(it.name, '') : { mapped: false };
          var thumb = (media.mapped && media.startUrl)
            ? '<img src="' + media.startUrl + '" alt="' + esc(it.name) + '" class="w-10 h-10 rounded-lg object-contain bg-white/95 p-0.5 border border-cyan-500/20 shrink-0" />'
            : '<div class="w-10 h-10 rounded-lg bg-[#030712] border border-slate-800 flex items-center justify-center text-[9px] font-monoHud text-slate-500 shrink-0">EX</div>';

          return '<div class="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2.5 rounded-xl bg-[#030712]/60 border ' +
            (it.done ? 'border-emerald-500/40 opacity-80' : 'border-cyan-500/15') + '">' +
            '<input type="checkbox" ' + (it.done ? 'checked' : '') + ' onchange="fhToggleDone(\'' + it.id + '\')" class="accent-cyan-400 w-4 h-4 shrink-0 cursor-pointer" />' +
            thumb +
            '<div class="min-w-0 flex-1">' +
              '<div class="text-xs font-medium ' + (it.done ? 'line-through text-slate-400' : 'text-slate-100') + ' truncate">' + esc(it.name) + '</div>' +
            '</div>' +
            '<div class="flex items-center gap-1 text-[11px]">' +
              '<input type="number" min="1" value="' + esc(it.sets) + '" onchange="fhUpdateField(\'' + it.id + '\',\'sets\',this.value)" class="hud-input w-11 rounded px-1.5 py-1 text-center text-[11px]" title="Series" />' +
              '<span class="text-slate-500">x</span>' +
              '<input type="text" value="' + esc(it.reps) + '" onchange="fhUpdateField(\'' + it.id + '\',\'reps\',this.value)" class="hud-input w-14 rounded px-1.5 py-1 text-center text-[11px]" title="Reps" />' +
              '<input type="text" value="' + esc(it.kg) + '" placeholder="kg" onchange="fhUpdateField(\'' + it.id + '\',\'kg\',this.value)" class="hud-input w-12 rounded px-1.5 py-1 text-center text-[11px]" title="Carga (kg)" />' +
              '<button type="button" onclick="fhRemoveItem(\'' + it.id + '\')" class="px-1.5 py-1 rounded text-rose-400 hover:bg-rose-500/15 text-xs" title="Remover">x</button>' +
            '</div>' +
          '</div>';
        }).join('')
      : '<div class="text-center text-xs text-slate-500 py-4 border border-dashed border-slate-800 rounded-xl">Nenhum exercicio cadastrado para ' + DAY_NAMES[day] + '.</div>';

    var restBtns = [45, 60, 90, 120].map(function (s) {
      return '<button type="button" onclick="fhSetRest(' + s + ')" class="px-2 py-0.5 rounded text-[10px] font-monoHud border ' +
        (state.restSec === s ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200' : 'bg-slate-900 border-slate-700 text-slate-400') + '">' +
        s + 's</button>';
    }).join('');

    card.innerHTML =
      '<div class="flex flex-col md:flex-row md:items-center justify-between gap-2">' +
        '<div>' +
          '<h3 class="font-hud text-sm font-semibold text-white tracking-wide">Ficha Semanal Hibrida</h3>' +
          '<p class="text-[11px] text-slate-400">Por dia da semana + controle de series/carga + cronometro</p>' +
        '</div>' +
        '<div class="flex items-center gap-2 bg-[#030712]/70 border border-cyan-500/25 rounded-xl px-2.5 py-1.5">' +
          '<span id="fh-timer-display" class="font-monoHud text-sm text-cyan-300 w-12">' + formatTime(remaining) + '</span>' +
          '<div class="flex gap-1">' + restBtns + '</div>' +
          '<button type="button" onclick="fhStartTimer()" class="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-monoHud">Play</button>' +
          '<button type="button" onclick="fhResetTimer()" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-monoHud">Zerar</button>' +
        '</div>' +
      '</div>' +

      '<div class="flex flex-wrap gap-1.5">' + tabsHtml + '</div>' +

      '<div class="flex items-center justify-between gap-2">' +
        '<input type="text" value="' + esc(data.title) + '" onchange="fhRenameDay(this.value)" placeholder="Foco do dia..." class="hud-input rounded-lg px-2.5 py-1.5 text-xs flex-1 max-w-xs" />' +
        '<div class="flex items-center gap-2">' +
          '<span class="font-monoHud text-[11px] text-cyan-300">' + doneCount + '/' + data.items.length + ' (' + pct + '%)</span>' +
          (doneCount ? '<button type="button" onclick="fhClearDone()" class="text-[10px] text-slate-400 hover:text-cyan-300 underline">Desmarcar</button>' : '') +
        '</div>' +
      '</div>' +

      '<div class="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">' +
        '<div class="h-full bg-cyan-400 transition-all" style="width:' + pct + '%"></div>' +
      '</div>' +

      '<div class="space-y-1.5">' + rowsHtml + '</div>' +

      '<div class="relative pt-1">' +
        '<div class="flex flex-wrap sm:flex-nowrap gap-1.5">' +
          '<input id="fh-add-name" type="text" oninput="fhOnSearchInput(this.value)" placeholder="Adicionar exercicio (ex.: Supino reto)..." class="hud-input flex-1 min-w-[160px] rounded-lg px-2.5 py-1.5 text-xs" />' +
          '<input id="fh-add-sets" type="number" min="1" value="3" placeholder="Ser" class="hud-input w-12 rounded-lg px-1.5 py-1.5 text-xs text-center" />' +
          '<input id="fh-add-reps" type="text" value="10-12" placeholder="Reps" class="hud-input w-16 rounded-lg px-1.5 py-1.5 text-xs text-center" />' +
          '<input id="fh-add-kg" type="text" placeholder="kg" class="hud-input w-14 rounded-lg px-1.5 py-1.5 text-xs text-center" />' +
          '<button type="button" onclick="fhAddItem()" class="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs font-medium">+ Adicionar</button>' +
        '</div>' +
        '<div id="fh-suggest-box" class="hidden mt-1 rounded-xl bg-[#030712] border border-cyan-500/30 overflow-hidden max-h-44 overflow-y-auto"></div>' +
      '</div>';
  }

  function mount() {
    var sec = document.getElementById('tab-workout');
    if (!sec || document.getElementById('ficha-hibrida-card')) return;
    var card = document.createElement('div');
    card.id = 'ficha-hibrida-card';
    card.className = 'glass-panel hud-corners rounded-2xl p-4 space-y-3';

    var searchCard = document.getElementById('ptbr-search-card');
    if (searchCard && searchCard.parentNode === sec) {
      sec.insertBefore(card, searchCard);
    } else {
      sec.prepend(card);
    }
    render();
  }

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(mount, 220);
  });
})();
