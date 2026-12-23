function renderStudies() {
  const list = document.getElementById('study-list');
  if (!list) return;
  if (!appState.studies.length) {
    list.innerHTML = '<p class="text-sm text-slate-400">Nenhuma sessão registrada.</p>';
    return;
  }
  list.innerHTML = appState.studies.map(s => `
    <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#030712]/50 border border-cyan-500/15">
      <div>
        <p class="text-sm font-semibold text-white">${s.subject} <span class="text-slate-400 font-normal">• ${s.topic}</span></p>
      </div>
      <div class="flex items-center gap-3">
        <span class="font-monoHud text-xs px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300">${s.minutes} min</span>
        <button onclick="deleteStudySession('${s.id}')" class="text-slate-500 hover:text-rose-400 text-xs">Excluir</button>
      </div>
    </div>
  `).join('');
}

function deleteStudySession(id) {
  appState.studies = appState.studies.filter(s => s.id !== id);
  saveState(); renderStudies(); if (window.CoreBus) CoreBus.emit('study:updated');
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('study-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const subject = document.getElementById('study-subject').value.trim();
    const topic = document.getElementById('study-topic').value.trim();
    const minutes = Number(document.getElementById('study-minutes').value);
    if (!subject || !topic || minutes <= 0) return;
    appState.studies.unshift({ id: `s_${Date.now()}`, subject, topic, minutes });
    form.reset();
    saveState(); renderStudies(); if (window.CoreBus) CoreBus.emit('study:updated');
    showToast('Sessão de estudo registrada.');
  });
});

