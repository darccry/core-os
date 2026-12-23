// Organiza a aba Treino & Corpo: foco em Treino de Hoje e Biblioteca;
// Plano 12 Semanas fica recolhido com explicacao e confirmacao extra.
(function () {
  var ACTIVE_KEY = 'core_os_workout_subtab';
  var planConfirmed = false;

  function applySubtab(tab) {
    var ficha = document.getElementById('ficha-hibrida-card');
    var search = document.getElementById('ptbr-search-card');
    var quarterly = document.getElementById('quarterly-plan-card');
    var shareDetails = document.getElementById('share-preset-details');
    var gate = document.getElementById('quarterly-gate-box');

    if (ficha) ficha.style.display = (tab === 'today') ? '' : 'none';
    if (search) search.style.display = (tab === 'library') ? '' : 'none';
    if (shareDetails) shareDetails.style.display = (tab === 'today' || tab === 'plan') ? '' : 'none';

    if (tab === 'plan') {
      if (gate) gate.style.display = planConfirmed ? 'none' : '';
      if (quarterly) quarterly.style.display = planConfirmed ? '' : 'none';
    } else {
      if (gate) gate.style.display = 'none';
      if (quarterly) quarterly.style.display = 'none';
    }

    var btns = document.querySelectorAll('.wo-subtab-btn');
    btns.forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-wo-tab') === tab);
    });

    try { localStorage.setItem(ACTIVE_KEY, tab === 'plan' ? 'today' : tab); } catch (e) {}
  }

  function wrapShareBar() {
    var bar = document.getElementById('share-preset-bar');
    if (!bar || document.getElementById('share-preset-details')) return;

    var details = document.createElement('details');
    details.id = 'share-preset-details';

    var summary = document.createElement('summary');
    summary.innerHTML = '<span>Compartilhar ou importar ficha (Link / JSON / Gist)</span><span style="font-size:10px;opacity:0.7;">Abrir / Fechar</span>';

    bar.parentNode.insertBefore(details, bar);
    details.appendChild(summary);
    details.appendChild(bar);
  }

  function injectQuarterlyGate(sec) {
    if (document.getElementById('quarterly-gate-box')) return;
    var gate = document.createElement('div');
    gate.id = 'quarterly-gate-box';
    gate.style.display = 'none';
    gate.className = 'glass-panel rounded-2xl p-5 space-y-3 border border-amber-500/30';
    gate.innerHTML =
      '<div class="space-y-1.5">' +
        '<h3 class="font-hud text-sm font-semibold text-amber-300">Plano Trimestral (12 Semanas) — Modo Isolado</h3>' +
        '<p class="text-xs text-slate-300 leading-relaxed">' +
          'Este gerador cria um <strong>planejamento de referencia para 12 semanas</strong> com base em restricoes e divisao de treino. ' +
          '<strong>Atencao:</strong> ele <u>nao altera automaticamente</u> o <strong>Treino de Hoje</strong> ao ser gerado — depois de conferir a divisao, voce escolhe se quer clicar em <strong>Aplicar no Treino de Hoje</strong> (com confirmacao e mantendo suas cargas em kg).' +
        '</p>' +
        '<p class="text-[11px] text-slate-400">Use esta ferramenta apenas se quiser consultar sugestoes de divisao para montar sua ficha manualmente.</p>' +
      '</div>' +
      '<div class="flex flex-wrap gap-2 pt-1">' +
        '<button type="button" id="wo-confirm-open-plan" class="px-3.5 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-medium cursor-pointer">' +
          'Entendi, abrir Plano 12 Semanas' +
        '</button>' +
        '<button type="button" id="wo-cancel-open-plan" class="px-3.5 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 text-xs cursor-pointer">' +
          'Voltar para Treino de Hoje' +
        '</button>' +
      '</div>';

    var quarterly = document.getElementById('quarterly-plan-card');
    if (quarterly && quarterly.parentNode === sec) {
      sec.insertBefore(gate, quarterly);
    } else {
      sec.appendChild(gate);
    }

    var confirmBtn = document.getElementById('wo-confirm-open-plan');
    var cancelBtn = document.getElementById('wo-cancel-open-plan');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', function () {
        planConfirmed = true;
        applySubtab('plan');
      });
    }
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        applySubtab('today');
      });
    }
  }

  function injectSubtabs() {
    var sec = document.getElementById('tab-workout');
    if (!sec || document.getElementById('workout-subtabs-bar')) return;

    wrapShareBar();
    injectQuarterlyGate(sec);

    var nav = document.createElement('div');
    nav.id = 'workout-subtabs-bar';
    nav.innerHTML =
      '<div class="flex flex-wrap gap-1.5">' +
        '<button type="button" class="wo-subtab-btn" data-wo-tab="today">Treino de Hoje</button>' +
        '<button type="button" class="wo-subtab-btn" data-wo-tab="library">Biblioteca (800+)</button>' +
      '</div>' +
      '<button type="button" id="wo-advanced-plan-btn" class="text-[11px] text-slate-500 hover:text-amber-300 underline px-2 cursor-pointer transition">' +
        'Avancado: Plano 12 Semanas' +
      '</button>';

    sec.prepend(nav);

    nav.querySelectorAll('.wo-subtab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applySubtab(btn.getAttribute('data-wo-tab'));
      });
    });

    var advBtn = document.getElementById('wo-advanced-plan-btn');
    if (advBtn) {
      advBtn.addEventListener('click', function () {
        planConfirmed = false;
        applySubtab('plan');
      });
    }

    var saved = 'today';
    try { saved = localStorage.getItem(ACTIVE_KEY) || 'today'; } catch (e) {}
    if (saved !== 'today' && saved !== 'library') saved = 'today';
    applySubtab(saved);
  }

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(injectSubtabs, 350);
  });
})();




// Remove selos/textos de status desnecessarios (SYNC LOCAL, backup ligado, etc.)
(function cleanStatusBadges() {
  var terms = ['sync local', 'backup ligado', 'salvo local', 'modo limpo ativo'];
  function run() {
    document.querySelectorAll('span, div, p, small, badge').forEach(function (el) {
      if (el.children.length > 1) return;
      var txt = (el.textContent || '').trim().toLowerCase();
      if (!txt || txt.length > 40) return;
      if (terms.some(function (t) { return txt.indexOf(t) !== -1; })) {
        el.remove();
      }
    });
  }
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', function () { setTimeout(run, 400); });
  } else {
    setTimeout(run, 400);
  }
})();

