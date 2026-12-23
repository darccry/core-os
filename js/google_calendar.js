const GCAL_CONFIG_KEY = 'core_os_gcal_client_id';
const GCAL_SCOPE = 'https://www.googleapis.com/auth/calendar.events';

let gcalTokenClient = null;
let gcalAccessToken = null;

function getGcalClientId() {
  return localStorage.getItem(GCAL_CONFIG_KEY) || '';
}

function setGcalClientId() {
  const current = getGcalClientId();
  const next = prompt('Cole o seu Google Client ID (.apps.googleusercontent.com):', current);
  if (next === null) return;
  localStorage.setItem(GCAL_CONFIG_KEY, next.trim());
  gcalTokenClient = null;
  updateGcalStatusUI();
  showToast('Client ID salvo.');
}

function initGcalTokenClient() {
  const clientId = getGcalClientId();
  if (!clientId) {
    setGcalClientId();
    return false;
  }
  if (!window.google?.accounts?.oauth2) {
    showToast('SDK do Google ainda carregando. Tente novamente em 2 segundos.');
    return false;
  }
  if (!gcalTokenClient) {
    gcalTokenClient = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: GCAL_SCOPE,
      callback: (resp) => {
        if (resp.error) {
          showToast('Erro ao vincular Google Agenda.');
          return;
        }
        gcalAccessToken = resp.access_token;
        updateGcalStatusUI();
        showToast('Google Agenda vinculado! Sincronizando...');
        syncWithGoogleCalendar();
      }
    });
  }
  return true;
}

function connectGoogleCalendar() {
  if (!initGcalTokenClient()) return;
  gcalTokenClient.requestAccessToken({ prompt: gcalAccessToken ? '' : 'consent' });
}

function disconnectGoogleCalendar() {
  if (gcalAccessToken && window.google?.accounts?.oauth2) {
    google.accounts.oauth2.revoke(gcalAccessToken);
  }
  gcalAccessToken = null;
  updateGcalStatusUI();
  showToast('Google Agenda desconectado desta sessão.');
}

function toRFC3339Local(dateISO, timeStr) {
  const t = timeStr && /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '08:00';
  return `${dateISO}T${t}:00-03:00`;
}

async function gcalFetch(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: {
      Authorization: `Bearer ${gcalAccessToken}`,
      'Content-Type': 'application/json',
      ...(opts.headers || {})
    }
  });
  if (res.status === 401) {
    gcalAccessToken = null;
    updateGcalStatusUI();
    throw new Error('Sessão Google expirada. Clique em Vincular novamente.');
  }
  if (!res.ok) throw new Error(`Erro Google API (${res.status})`);
  return res.json();
}

async function syncWithGoogleCalendar() {
  if (!gcalAccessToken) {
    connectGoogleCalendar();
    return;
  }
  try {
    ensureAgendaState();

    // 1. Envia eventos/tarefas locais sem externalId para o Google Agenda
    const locals = appState.agenda.filter(a => a.type === 'event' && !a.externalId && a.date);
    let pushed = 0;
    for (const item of locals) {
      const startISO = toRFC3339Local(item.date, item.time);
      const startDt = new Date(startISO);
      const endDt = new Date(startDt.getTime() + 60 * 60 * 1000);

      const created = await gcalFetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        body: JSON.stringify({
          summary: item.title,
          description: `[CORE OS • ${item.category}] ${item.notes || ''}`.trim(),
          start: { dateTime: startISO },
          end: { dateTime: endDt.toISOString() }
        })
      });
      item.externalId = created.id;
      item.syncWithGoogle = true;
      item.syncedAt = getLocalISO();
      pushed++;
    }

    // 2. Puxa próximos 30 dias do Google Agenda para dentro do CORE OS
    const now = new Date();
    const max = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const data = await gcalFetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&timeMin=${encodeURIComponent(now.toISOString())}&timeMax=${encodeURIComponent(max.toISOString())}`
    );

    let pulled = 0;
    (data.items || []).forEach(ev => {
      if (!ev.id || !ev.summary) return;
      if (appState.agenda.some(a => a.externalId === ev.id)) return;
      const startRaw = ev.start?.dateTime || ev.start?.date;
      if (!startRaw) return;
      const dateISO = startRaw.slice(0, 10);
      const timeStr = startRaw.includes('T') ? startRaw.slice(11, 16) : '';

      appState.agenda.push({
        id: `g_${ev.id.slice(0, 10)}_${Date.now()}`,
        type: 'event',
        title: ev.summary,
        time: timeStr,
        category: 'Pessoal',
        repeat: 'once',
        priority: 'normal',
        notes: ev.description || 'Importado do Google Agenda',
        date: dateISO,
        dayKey: getDayKeyFromISO(dateISO),
        checklist: [],
        done: false,
        externalId: ev.id,
        syncWithGoogle: true,
        syncedAt: getLocalISO(),
        createdAt: getLocalISO()
      });
      pulled++;
    });

    saveState();
    renderAgenda();
    if (window.CoreBus) CoreBus.emit('agenda:changed');
    showToast(`Sync OK: ${pushed} enviado(s), ${pulled} importado(s).`);
  } catch (err) {
    showToast(err.message || 'Falha ao sincronizar com Google Agenda.');
  }
}

function injectGcalBar() {
  const summary = document.getElementById('agenda-day-summary');
  if (!summary || document.getElementById('gcal-control-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'gcal-control-bar';
  bar.className = 'flex flex-wrap items-center gap-2 pt-2';
  bar.innerHTML = `
    <button id="gcal-connect-btn" onclick="connectGoogleCalendar()" class="min-h-[34px] px-3 rounded-xl text-xs font-semibold bg-white/10 border border-cyan-400/40 text-white hover:bg-white/20 transition">
      Vincular ao Google Agenda
    </button>
    <button id="gcal-sync-btn" onclick="syncWithGoogleCalendar()" class="hidden min-h-[34px] px-3 rounded-xl text-xs font-semibold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30 transition">
      Sincronizar agora
    </button>
    <button onclick="setGcalClientId()" class="min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold bg-slate-800/70 border border-slate-700 text-slate-300 hover:text-white transition">
      Config. Client ID
    </button>
    <span id="gcal-status-badge" class="font-monoHud text-[11px] text-slate-400"></span>
  `;
  summary.parentElement.appendChild(bar);
  updateGcalStatusUI();
}

function updateGcalStatusUI() {
  const btn = document.getElementById('gcal-connect-btn');
  const syncBtn = document.getElementById('gcal-sync-btn');
  const badge = document.getElementById('gcal-status-badge');
  const hasId = Boolean(getGcalClientId());

  if (!btn || !syncBtn || !badge) return;
  if (gcalAccessToken) {
    btn.textContent = 'Desvincular';
    btn.onclick = disconnectGoogleCalendar;
    syncBtn.classList.remove('hidden');
    badge.textContent = '• Conectado ao Google Agenda';
    badge.className = 'font-monoHud text-[11px] text-emerald-300';
  } else {
    btn.textContent = 'Vincular ao Google Agenda';
    btn.onclick = connectGoogleCalendar;
    syncBtn.classList.add('hidden');
    badge.textContent = hasId ? '• Pronto para vincular' : '• Configure o Client ID';
    badge.className = 'font-monoHud text-[11px] text-slate-400';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(injectGcalBar, 150);
  if (window.CoreBus) {
    CoreBus.on('agenda:changed', () => setTimeout(injectGcalBar, 50));
  }
});
