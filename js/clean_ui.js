// Organiza a aba Treino & Corpo em sub-abas limpas e gaveta de compartilhamento
(function () {
  var ACTIVE_KEY = 'core_os_workout_subtab';

  function applySubtab(tab) {
    var ficha = document.getElementById('ficha-hibrida-card');
    var search = document.getElementById('ptbr-search-card');
    var quarterly = document.getElementById('quarterly-plan-card');
    var shareDetails = document.getElementById('share-preset-details');

    if (ficha) ficha.style.display = (tab === 'today') ? '' : 'none';
    if (search) search.style.display = (tab === 'library') ? '' : 'none';
    if (quarterly) quarterly.style.display = (tab === 'plan') ? '' : 'none';
    if (shareDetails) shareDetails.style.display = (tab === 'plan' || tab === 'today') ? '' : 'none';

    var btns = document.querySelectorAll('.wo-subtab-btn');
    btns.forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-wo-tab') === tab);
    });

    try { localStorage.setItem(ACTIVE_KEY, tab); } catch (e) {}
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

  function injectSubtabs() {
    var sec = document.getElementById('tab-workout');
    if (!sec || document.getElementById('workout-subtabs-bar')) return;

    wrapShareBar();

    var nav = document.createElement('div');
    nav.id = 'workout-subtabs-bar';
    nav.innerHTML =
      '<div class="flex flex-wrap gap-1.5">' +
        '<button type="button" class="wo-subtab-btn" data-wo-tab="today">Treino de Hoje</button>' +
        '<button type="button" class="wo-subtab-btn" data-wo-tab="library">Biblioteca (800+)</button>' +
        '<button type="button" class="wo-subtab-btn" data-wo-tab="plan">Plano 12 Semanas</button>' +
      '</div>' +
      '<span class="text-[11px] text-slate-500 px-2 hidden sm:inline">Modo limpo ativo</span>';

    sec.prepend(nav);

    nav.querySelectorAll('.wo-subtab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applySubtab(btn.getAttribute('data-wo-tab'));
      });
    });

    var saved = 'today';
    try { saved = localStorage.getItem(ACTIVE_KEY) || 'today'; } catch (e) {}
    if (saved !== 'today' && saved !== 'library' && saved !== 'plan') saved = 'today';
    applySubtab(saved);
  }

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(injectSubtabs, 350);
  });
})();
