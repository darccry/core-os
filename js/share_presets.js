// Compartilhamento de fichas via URL (?preset=) ou GitHub Gist raw JSON
(function () {
  function encodePreset(obj) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
  }
  function decodePreset(str) {
    return JSON.parse(decodeURIComponent(escape(atob(str))));
  }

  function applyImportedPlan(plan) {
    if (!plan || !plan.splits) {
      if (typeof showToast === 'function') showToast('JSON invalido para ficha.');
      return;
    }
    if (!appState.workoutSystem) appState.workoutSystem = {};
    appState.workoutSystem.quarterlyPlan = plan;
    appState.workoutSystem._showWizard = false;
    if (typeof saveState === 'function') saveState();
    if (typeof renderQuarterlyPanel === 'function') renderQuarterlyPanel();
    if (typeof showToast === 'function') showToast('Ficha importada com sucesso!');
  }

  window.copyPresetLink = function () {
    var plan = appState.workoutSystem && appState.workoutSystem.quarterlyPlan;
    if (!plan) {
      if (typeof showToast === 'function') showToast('Gere um plano trimestral primeiro.');
      return;
    }
    var url = location.origin + location.pathname + '?preset=' + encodeURIComponent(encodePreset(plan));
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(function () {
        if (typeof showToast === 'function') showToast('Link da ficha copiado!');
      });
    } else {
      prompt('Copie o link da ficha:', url);
    }
  };

  window.exportPresetJson = function () {
    var plan = appState.workoutSystem && appState.workoutSystem.quarterlyPlan;
    if (!plan) return;
    var blob = new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ficha-core-os.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  window.importFromGist = function () {
    var input = document.getElementById('gist-import-url');
    var url = input ? input.value.trim() : '';
    if (!url) return;
    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) { applyImportedPlan(data); })
      .catch(function () {
        if (typeof showToast === 'function') showToast('Erro ao ler Gist. Use a URL raw.');
      });
  };

  function injectShareBar() {
    var sec = document.getElementById('tab-workout');
    if (!sec || document.getElementById('share-preset-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'share-preset-bar';
    bar.className = 'glass-panel rounded-xl p-3 flex flex-col md:flex-row md:items-center gap-2 text-xs';
    bar.innerHTML =
      '<div class="flex flex-wrap gap-2">' +
        '<button type="button" onclick="copyPresetLink()" class="px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-200">Copiar Link da Ficha</button>' +
        '<button type="button" onclick="exportPresetJson()" class="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">Baixar JSON (Gist)</button>' +
      '</div>' +
      '<div class="flex flex-1 gap-2">' +
        '<input id="gist-import-url" type="text" placeholder="URL raw do GitHub Gist..." class="hud-input flex-1 rounded-lg px-2.5 py-1.5 text-xs" />' +
        '<button type="button" onclick="importFromGist()" class="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-200">Importar</button>' +
      '</div>';
    sec.prepend(bar);
  }

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(injectShareBar, 180);
    var params = new URLSearchParams(location.search);
    var raw = params.get('preset');
    if (raw) {
      try {
        var plan = decodePreset(decodeURIComponent(raw));
        setTimeout(function () { applyImportedPlan(plan); }, 300);
      } catch (e) {}
    }
  });
})();
