// Banco local PT-BR (joao-gugel/exercicios-bd-ptbr)
(function () {
  var db = [];
  var loaded = false;

  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  fetch('./data/exercicios-ptbr.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      db = Array.isArray(data) ? data : [];
      loaded = true;
      window.EXERCICIOS_PTBR = db;
    })
    .catch(function () {
      db = [];
    });

  window.findExercicioPtBr = function (name) {
    if (!loaded || !name) return null;
    var q = norm(name);
    var exact = db.find(function (e) { return norm(e.name) === q; });
    if (exact) return exact;
    return db.find(function (e) { return norm(e.name).indexOf(q) !== -1 || q.indexOf(norm(e.name)) !== -1; }) || null;
  };

  window.searchExerciciosPtBr = function (query, limit) {
    if (!loaded || !query) return [];
    var q = norm(query);
    return db.filter(function (e) {
      return norm(e.name).indexOf(q) !== -1 ||
        (e.primaryMuscles || []).some(function (m) { return norm(m).indexOf(q) !== -1; }) ||
        norm(e.equipment || '').indexOf(q) !== -1;
    }).slice(0, limit || 12);
  };

  // Adiciona metadados e passo a passo em PT-BR no modal quando houver correspondencia
  if (typeof window.renderModalVisual === 'function') {
    var _origRender = window.renderModalVisual;
    window.renderModalVisual = function (ex) {
      _origRender(ex);
      var animBox = document.getElementById('modal-ex-anim');
      if (!animBox || !ex) return;
      var info = window.findExercicioPtBr(ex.name);
      if (!info) return;

      var oldExtra = document.getElementById('modal-ptbr-info');
      if (oldExtra) oldExtra.remove();

      var meta = [info.level, info.equipment, (info.primaryMuscles || []).join(', ')].filter(Boolean).join(' | ');
      var steps = (info.instructions || []).slice(0, 4).map(function (st, i) {
        return '<li>' + (i + 1) + '. ' + st + '</li>';
      }).join('');

      var box = document.createElement('div');
      box.id = 'modal-ptbr-info';
      box.className = 'w-full mt-2 p-2.5 rounded-xl bg-[#030712]/75 border border-cyan-500/20 text-[11px] text-slate-300 space-y-1 text-left max-h-36 overflow-y-auto';
      box.innerHTML =
        (meta ? '<div class="font-monoHud text-[10px] text-cyan-300 uppercase">' + meta + '</div>' : '') +
        (steps ? '<ul class="space-y-0.5 text-slate-200">' + steps + '</ul>' : '');
      animBox.appendChild(box);
    };
  }
})();

// Campo de busca interativo (800+ exercicios em PT-BR)
(function () {
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectSearchBox() {
    var sec = document.getElementById('tab-workout');
    if (!sec || document.getElementById('ptbr-search-card')) return;

    var card = document.createElement('div');
    card.id = 'ptbr-search-card';
    card.className = 'glass-panel hud-corners rounded-2xl p-4 space-y-3';
    card.innerHTML =
      '<div class="flex flex-col sm:flex-row sm:items-center gap-2">' +
        '<div class="flex-1">' +
          '<input id="ptbr-search-input" type="search" placeholder="Buscar exercicio por nome, musculo ou equipamento (ex.: supino, peito, halter)..." ' +
            'class="hud-input w-full rounded-xl px-3 py-2 text-xs" />' +
        '</div>' +
        '<button type="button" id="ptbr-search-clear" class="hidden px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-slate-300">Limpar</button>' +
      '</div>' +
      '<div id="ptbr-search-results" class="hidden grid grid-cols-1 md:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1"></div>' +
      '<div id="ptbr-search-detail" class="hidden p-3 rounded-xl bg-[#030712]/75 border border-cyan-500/25 text-xs space-y-2"></div>';

    var qCard = document.getElementById('quarterly-plan-card');
    if (qCard && qCard.parentNode === sec) {
      sec.insertBefore(card, qCard);
    } else {
      sec.prepend(card);
    }

    var input = document.getElementById('ptbr-search-input');
    var clearBtn = document.getElementById('ptbr-search-clear');
    var resultsBox = document.getElementById('ptbr-search-results');
    var detailBox = document.getElementById('ptbr-search-detail');
    var debounceTimer = null;

    function showDetail(item) {
      if (!item || !detailBox) return;
      var meta = [item.level, item.equipment, (item.primaryMuscles || []).join(', ')].filter(Boolean).join(' | ');
      var steps = (item.instructions || []).map(function (st, idx) {
        return '<li><span class="text-cyan-300 font-monoHud">' + (idx + 1) + '.</span> ' + esc(st) + '</li>';
      }).join('');
      var media = window.getExerciseMedia ? window.getExerciseMedia(item.name, (item.primaryMuscles || [])[0]) : { mapped: false };
      var imgHtml = (media.mapped && media.startUrl)
        ? '<img src="' + media.startUrl + '" alt="' + esc(item.name) + '" class="w-20 h-20 rounded-xl object-contain bg-white/95 p-1 border border-cyan-500/25 shrink-0" />'
        : '';

      detailBox.classList.remove('hidden');
      detailBox.innerHTML =
        '<div class="flex items-start justify-between gap-2">' +
          '<div class="flex items-start gap-3">' +
            imgHtml +
            '<div>' +
              '<h4 class="font-hud text-sm font-semibold text-white">' + esc(item.name) + '</h4>' +
              (meta ? '<p class="font-monoHud text-[10px] uppercase text-cyan-300 mt-0.5">' + esc(meta) + '</p>' : '') +
            '</div>' +
          '</div>' +
          '<button type="button" id="ptbr-detail-close" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-300">Fechar</button>' +
        '</div>' +
        (steps ? '<ul class="space-y-1 text-slate-200 text-[11px] max-h-44 overflow-y-auto pr-1">' + steps + '</ul>' : '<p class="text-slate-400 text-[11px]">Sem instrucoes detalhadas para este item.</p>');

      var closeBtn = document.getElementById('ptbr-detail-close');
      if (closeBtn) closeBtn.onclick = function () { detailBox.classList.add('hidden'); };
    }

    function runSearch() {
      var q = input.value.trim();
      if (!q) {
        resultsBox.classList.add('hidden');
        resultsBox.innerHTML
resultsBox.innerHTML = '';
        clearBtn.classList.add('hidden');
        return;
      }

      clearBtn.classList.remove('hidden');
      var matches = window.searchExerciciosPtBr ? window.searchExerciciosPtBr(q, 12) : [];
      resultsBox.classList.remove('hidden');

      if (!matches.length) {
        resultsBox.innerHTML = '<div class="col-span-full text-center text-xs text-slate-400 py-3">Nenhum exercicio encontrado para "' + esc(q) + '".</div>';
        return;
      }

      resultsBox.innerHTML = '';
      matches.forEach(function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#030712]/55 border border-cyan-500/15 hover:border-cyan-400/50 text-left transition';
        var muscle = (item.primaryMuscles || [])[0] || '';
        btn.innerHTML =
          '<div class="min-w-0">' +
            '<div class="text-xs font-medium text-slate-100 truncate">' + esc(item.name) + '</div>' +
            '<div class="font-monoHud text-[10px] text-cyan-300 truncate">' + esc(muscle) + (item.equipment ? ' | ' + esc(item.equipment) : '') + '</div>' +
          '</div>' +
          '<span class="text-[10px] text-slate-400 shrink-0">Ver</span>';
        btn.onclick = function () { showDetail(item); };
        resultsBox.appendChild(btn);
      });
    }

    input.addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(runSearch, 180);
    });

    clearBtn.addEventListener('click', function () {
      input.value = '';
      runSearch();
      if (detailBox) detailBox.classList.add('hidden');
      input.focus();
    });
  }

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(injectSearchBox, 200);
  });
})();
