// ==========================================================
// Painel — Módulo de Finanças Pessoais (localStorage + CSV)
// ==========================================================
(function () {
  var STORAGE_KEY = "painel_financas_v1";
  var BUDGET_KEY = "painel_financas_orcamento_v1";
  var TAGS_KEY = "painel_financas_tags_v1";
  var PRIVACY_KEY = "painel_financas_privacy_v1";
  var CATEGORIES = ["Essenciais", "Transporte", "Alimentação", "Estudos", "Saúde/Treino", "Lazer", "Investimentos", "Outros"];
  var CAT_COLORS = {
    "Essenciais": "#22d3ee",
    "Transporte": "#38bdf8",
    "Alimentação": "#fbbf24",
    "Estudos": "#a78bfa",
    "Saúde/Treino": "#34d399",
    "Lazer": "#fb7185",
    "Investimentos": "#10b981",
    "Outros": "#94a3b8"
  };

  var chartCat = null;
  var chartFlow = null;
  var activeMonth = new Date().toISOString().slice(0, 7);

    function loadTags() {
    try {
      var saved = JSON.parse(localStorage.getItem(TAGS_KEY) || "null");
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (e) {}
    return CATEGORIES.slice();
  }
  function saveTags(tags) {
    localStorage.setItem(TAGS_KEY, JSON.stringify(tags));
  }
  function getTagColor(tag) {
    if (CAT_COLORS[tag]) return CAT_COLORS[tag];
    var palette = ["#22d3ee","#38bdf8","#a78bfa","#34d399","#fbbf24","#fb7185","#f97316","#10b981","#818cf8","#ec4899"];
    var h = 0;
    for (var i = 0; i < tag.length; i++) h = tag.charCodeAt(i) + ((h << 5) - h);
    return palette[Math.abs(h) % palette.length];
  }
  function refreshTagsUI() {
    var tags = loadTags();
    var sel = document.getElementById("fin-cat");
    if (sel) {
      var prev = sel.value;
      sel.innerHTML = tags.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join("");
      if (tags.indexOf(prev) !== -1) sel.value = prev;
    }
    var list = document.getElementById("fin-tags-list");
    if (list) {
      list.innerHTML = tags.map(function (t) {
        var col = getTagColor(t);
        return '<span style="display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;font-size:11px;background:rgba(30,41,59,0.9);border:1px solid ' + col + '66;color:#e2e8f0;">' +
          '<span style="width:7px;height:7px;border-radius:50%;background:' + col + ';"></span>' + t +
          '<button type="button" data-del-tag="' + t + '" title="Remover tag" style="background:transparent;border:0;color:#94a3b8;cursor:pointer;font-size:13px;line-height:1;padding:0;">×</button>' +
          '</span>';
      }).join("");
      list.querySelectorAll("[data-del-tag]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var target = btn.getAttribute("data-del-tag");
          var cur = loadTags();
          if (cur.length <= 1) {
            if (typeof showToast === "function") showToast("Mantenha pelo menos 1 tag.");
            return;
          }
          saveTags(cur.filter(function (x) { return x !== target; }));
          refreshTagsUI();
          if (typeof showToast === "function") showToast('Tag "' + target + '" removida.');
        });
      });
    }
  }
    function isPrivate() {
    return localStorage.getItem(PRIVACY_KEY) === "1";
  }
  function eyeSvg(hidden) {
    if (hidden) {
      return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="m1 1 22 22"/></svg>';
    }
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  }
  function updatePrivacyBtn() {
    var btn = document.getElementById("fin-privacy-btn");
    if (!btn) return;
    var priv = isPrivate();
    btn.innerHTML = eyeSvg(priv) + ' <span>' + (priv ? 'Mostrar' : 'Ocultar') + '</span>';
    btn.title = priv ? "Mostrar valores" : "Ocultar valores";
  }
  function loadItems() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
    catch (e) { return []; }
  }
  function saveItems(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }
  function fmtBRL(val) {
    return (Number(val) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  function parseBRNumber(str) {
    if (typeof str === "number") return str;
    var s = String(str || "").replace(/R\$/gi, "").replace(/\s/g, "").trim();
    if (!s) return 0;
    if (s.indexOf(",") !== -1 && s.indexOf(".") !== -1) {
      s = s.replace(/\./g, "").replace(",", ".");
    } else if (s.indexOf(",") !== -1) {
      s = s.replace(",", ".");
    }
    var n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  }
  function ensureChartJs(cb) {
    if (window.Chart) return cb();
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js";
    s.onload = cb;
    document.head.appendChild(s);
  }

  function injectStyles() {
    if (document.getElementById("financas-styles")) return;
    var st = document.createElement("style");
    st.id = "financas-styles";
    st.textContent = [
      "#tab-financas { display: none; padding: 16px; color: #f1f5f9; }",
      "#tab-financas.active-fin { display: block; }",
      ".fin-grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 16px; }",
      ".fin-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; margin-bottom: 16px; }",
      ".fin-card { background: rgba(15, 23, 42, 0.72); border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 14px; padding: 16px; }",
      ".fin-kpi-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; margin-bottom: 6px; }",
      ".fin-kpi-val { font-size: 22px; font-weight: 700; }",
      ".fin-pos { color: #34d399; } .fin-neg { color: #fb7185; } .fin-neu { color: #22d3ee; }",
      ".fin-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }",
      ".fin-input, .fin-select { background: #0f172a; border: 1px solid rgba(148, 163, 184, 0.25); color: #f1f5f9; border-radius: 8px; padding: 8px 10px; font-size: 13px; }",
      ".fin-btn { background: #0891b2; color: #fff; border: none; border-radius: 8px; padding: 8px 14px; font-size: 13px; font-weight: 600; cursor: pointer; }",
      ".fin-btn:hover { background: #06b6d4; }",
      ".fin-btn-sec { background: rgba(148,163,184,0.14); color: #e2e8f0; border: 1px solid rgba(148,163,184,0.22); }",
      ".fin-table-wrap { overflow-x: auto; }",
      ".fin-table { width: 100%; border-collapse: collapse; font-size: 13px; }",
      ".fin-table th, .fin-table td { padding: 10px 8px; border-bottom: 1px solid rgba(148,163,184,0.12); text-align: left; }",
      ".fin-table th { color: #94a3b8; font-weight: 600; font-size: 11px; text-transform: uppercase; }",
      ".fin-badge { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: rgba(148,163,184,0.16); }",
      ".fin-del { background: transparent; border: none; color: #fb7185; cursor: pointer; font-weight: 700; }",
      ".fin-chart-box { position: relative; height: 240px; width: 100%; }", ".fin-blur { filter: blur(6px); user-select: none; transition: filter 0.15s ease; }"
    ].join("\n");
    document.head.appendChild(st);
  }

  function buildUI() {
    if (document.getElementById("tab-financas")) return;
    var container = document.querySelector("main") || document.body;
    var sec = document.createElement("section");
    sec.id = "tab-financas";
    sec.innerHTML = [
      "<div class=\"fin-row\" style=\"justify-content:space-between;\">",
      "  <div><h2 style=\"margin:0;font-size:20px;\">Finanças Pessoais</h2><small style=\"color:#94a3b8;\">Controle mensal, importação de planilha (CSV) e gráficos</small></div>",
      "  <div class=\"fin-row\" style=\"margin:0;\">",
      "    <button type=\"button\" id=\"fin-privacy-btn\" class=\"fin-btn fin-btn-sec\" style=\"display:inline-flex;align-items:center;gap:6px;\"></button><input type=\"month\" id=\"fin-month\" class=\"fin-input\" value=\"" + activeMonth + "\" />",
      "    <label class=\"fin-btn fin-btn-sec\" style=\"cursor:pointer;\">Importar CSV<input type=\"file\" id=\"fin-csv-input\" accept=\".csv,.txt\" style=\"display:none;\"/></label>",
      "    <button class=\"fin-btn fin-btn-sec\" id=\"fin-export-csv\">Exportar CSV</button>",
      "  </div>",
      "</div>",
      "<div class=\"fin-grid-4\">",
      "  <div class=\"fin-card\"><div class=\"fin-kpi-label\">Entradas (Mês)</div><div class=\"fin-kpi-val fin-pos\" id=\"fin-kpi-in\">R$ 0,00</div></div>",
      "  <div class=\"fin-card\"><div class=\"fin-kpi-label\">Saídas (Mês)</div><div class=\"fin-kpi-val fin-neg\" id=\"fin-kpi-out\">R$ 0,00</div></div>",
      "  <div class=\"fin-card\"><div class=\"fin-kpi-label\">Saldo do Mês</div><div class=\"fin-kpi-val fin-neu\" id=\"fin-kpi-bal\">R$ 0,00</div></div>",
      "  <div class=\"fin-card\"><div class=\"fin-kpi-label\">Taxa de Poupança</div><div class=\"fin-kpi-val\" id=\"fin-kpi-save\">0%</div></div>",
      "</div>",
      "<div class=\"fin-grid-2\">",
      "  <div class=\"fin-card\"><div class=\"fin-kpi-label\">Gastos por Categoria</div><div class=\"fin-chart-box\"><canvas id=\"fin-chart-cat\"></canvas></div></div>",
      "  <div class=\"fin-card\"><div class=\"fin-kpi-label\">Entradas vs. Saídas (Meses)</div><div class=\"fin-chart-box\"><canvas id=\"fin-chart-flow\"></canvas></div></div>",
      "</div>",
      "<div class=\"fin-card\" style=\"margin-bottom:16px;\">",
      "  <div class=\"fin-kpi-label\">Novo Lançamento Rápido</div>",
      "  <form id=\"fin-form\" class=\"fin-row\" style=\"margin:0;\">",
      "    <input type=\"date\" id=\"fin-date\" class=\"fin-input\" required value=\"" + new Date().toISOString().slice(0, 10) + "\" />",
      "    <input type=\"text\" id=\"fin-desc\" class=\"fin-input\" placeholder=\"Descrição (ex: Mercado, Combustível)\" required style=\"flex:1;min-width:180px;\" />",
      "    <select id=\"fin-type\" class=\"fin-select\"><option value=\"despesa\">Saída</option><option value=\"receita\">Entrada</option></select>",
      "    <select id=\"fin-cat\" class=\"fin-select\">" + CATEGORIES.map(function (c) { return "<option value=\"" + c + "\">" + c + "</option>"; }).join("") + "</select>",
      "    <input type=\"text\" id=\"fin-val\" class=\"fin-input\" placeholder=\"Valor (ex: 120,50)\" required style=\"width:130px;\" />",
      "    <button type=\"submit\" class=\"fin-btn\">Adicionar</button>",
      "  </form>",
      "  <div style=\"margin-top:12px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.14);\"><div class=\"fin-kpi-label\" style=\"margin-bottom:6px;\">Tags / Categorias</div><div id=\"fin-tags-list\" style=\"display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;\"></div><div class=\"fin-row\" style=\"margin:0;\"><input type=\"text\" id=\"fin-new-tag\" class=\"fin-input\" placeholder=\"Nova tag (ex: Assinaturas, Carro)\" style=\"width:220px;padding:6px 9px;font-size:12px;\" /><button type=\"button\" id=\"fin-add-tag-btn\" class=\"fin-btn fin-btn-sec\" style=\"padding:6px 12px;font-size:12px;\">+ Adicionar tag</button></div></div>
  <small style=\"color:#64748b;display:block;margin-top:8px;\">Dica CSV: cabeçalho esperado <code>data;descricao;categoria;tipo;valor</code> (ou separado por vírgula). Valores como <code>150,00</code> são aceitos automaticamente.</small>",
      "</div>",
      "<div class=\"fin-card\">",
      "  <div class=\"fin-kpi-label\">Lançamentos do Mês</div>",
      "  <div class=\"fin-table-wrap\"><table class=\"fin-table\"><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Tipo</th><th>Valor</th><th></th></tr></thead><tbody id=\"fin-tbody\"></tbody></table></div>",
      "</div>"
    ].join("\n");
    container.appendChild(sec);

    document.getElementById("fin-month").addEventListener("change", function (e) {
      activeMonth = e.target.value;
      render();
    });
    document.getElementById("fin-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var items = loadItems();
      items.push({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        data: document.getElementById("fin-date").value,
        descricao: document.getElementById("fin-desc").value.trim(),
        tipo: document.getElementById("fin-type").value,
        categoria: document.getElementById("fin-cat").value,
        valor: Math.abs(parseBRNumber(document.getElementById("fin-val").value))
      });
      saveItems(items);
      e.target.reset();
      document.getElementById("fin-date").value = new Date().toISOString().slice(0, 10);
      render();
    });
    document.getElementById("fin-csv-input").addEventListener("change", handleCSVImport);
    document.getElementById("fin-export-csv").addEventListener("click", handleCSVExport);
    var privBtn = document.getElementById("fin-privacy-btn");
    if (privBtn) {
      privBtn.addEventListener("click", function () {
        localStorage.setItem(PRIVACY_KEY, isPrivate() ? "0" : "1");
        updatePrivacyBtn();
        render();
      });
    }
    updatePrivacyBtn();
    var addTagBtn = document.getElementById("fin-add-tag-btn");
    var newTagInput = document.getElementById("fin-new-tag");
    function handleAddTag() {
      var val = (newTagInput && newTagInput.value || "").trim();
      if (!val) return;
      var cur = loadTags();
      if (cur.some(function (t) { return t.toLowerCase() === val.toLowerCase(); })) {
        if (typeof showToast === "function") showToast("Essa tag já existe.");
        return;
      }
      cur.push(val);
      saveTags(cur);
      newTagInput.value = "";
      refreshTagsUI();
      var sel = document.getElementById("fin-cat");
      if (sel) sel.value = val;
      if (typeof showToast === "function") showToast('Tag "' + val + '" adicionada!');
    }
    if (addTagBtn) addTagBtn.addEventListener("click", handleAddTag);
    if (newTagInput) newTagInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); handleAddTag(); } });
    refreshTagsUI();
  }

  function handleCSVImport(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var text = String(ev.target.result || "").replace(/^\uFEFF/, "");
      var lines = text.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
      if (lines.length < 2) return (typeof showToast === "function" ? showToast("Planilha vazia ou sem linhas de dados.") : null);
      var sep = (lines[0].indexOf(";") !== -1) ? ";" : ",";
      var items = loadItems();
      var added = 0;
      for (var i = 1; i < lines.length; i++) {
        var cols = lines[i].split(sep).map(function (c) { return c.replace(/^"|"$/g, "").trim(); });
        if (cols.length < 3) continue;
        var rawDate = cols[0];
        var isoDate = rawDate;
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)) {
          var p = rawDate.split("/"); isoDate = p[2] + "-" + p[1] + "-" + p[0];
        }
        var desc = cols[1] || "Sem descrição";
        var cat = cols[2] || "Outros";
        var tipoRaw = (cols[3] || "despesa").toLowerCase();
        var tipo = (tipoRaw.indexOf("rec") !== -1 || tipoRaw.indexOf("ent") !== -1) ? "receita" : "despesa";
        var val = parseBRNumber(cols[4] !== undefined ? cols[4] : cols[3]);
        if (cols.length === 4 && !isNaN(parseBRNumber(cols[3]))) {
          val = parseBRNumber(cols[3]);
          tipo = val >= 0 ? "receita" : "despesa";
        }
        items.push({
          id: Date.now().toString(36) + i + Math.random().toString(36).slice(2, 5),
          data: isoDate,
          descricao: desc,
          categoria: cat,
          tipo: tipo,
          valor: Math.abs(val)
        });
        added++;
      }
      saveItems(items);
      render();
      (typeof showToast === "function" && showToast(added + " lançamentos importados com sucesso!"));
      e.target.value = "";
    };
    reader.readAsText(file, "UTF-8");
  }

  function handleCSVExport() {
    var items = loadItems();
    var rows = ["data;descricao;categoria;tipo;valor"];
    items.forEach(function (it) {
      rows.push([it.data, it.descricao, it.categoria, it.tipo, String(it.valor).replace(".", ",")].join(";"));
    });
    var blob = new Blob(["\uFEFF" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "painel-financas.csv";
    a.click();
  }

  function renderCharts(monthItems, allItems) {
    ensureChartJs(function () {
      var catTotals = {};
      monthItems.filter(function (i) { return i.tipo === "despesa"; }).forEach(function (i) {
        catTotals[i.categoria] = (catTotals[i.categoria] || 0) + Number(i.valor || 0);
      });
      var labelsCat = Object.keys(catTotals);
      var dataCat = labelsCat.map(function (k) { return catTotals[k]; });
      var colorsCat = labelsCat.map(function (k) { return getTagColor(k); });
      var ctx1 = document.getElementById("fin-chart-cat");
      if (ctx1) {
        if (chartCat) chartCat.destroy();
        chartCat = new Chart(ctx1, {
          type: "doughnut",
          data: { labels: labelsCat.length ? labelsCat : ["Sem dados"], datasets: [{ data: dataCat.length ? dataCat : [1], backgroundColor: dataCat.length ? colorsCat : ["#1e293b"], borderWidth: 0 }] },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "right", labels: { color: "#cbd5e1", font: { size: 11 } } } } }
        });
      }
      var monthMap = {};
      allItems.forEach(function (i) {
        var m = (i.data || "").slice(0, 7);
        if (!m) return;
        if (!monthMap[m]) monthMap[m] = { in: 0, out: 0 };
        if (i.tipo === "receita") monthMap[m].in += Number(i.valor || 0);
        else monthMap[m].out += Number(i.valor || 0);
      });
      var months = Object.keys(monthMap).sort().slice(-6);
      var ctx2 = document.getElementById("fin-chart-flow");
      if (ctx2) {
        if (chartFlow) chartFlow.destroy();
        chartFlow = new Chart(ctx2, {
          type: "bar",
          data: {
            labels: months.length ? months : [activeMonth],
            datasets: [
              { label: "Entradas", data: months.length ? months.map(function (m) { return monthMap[m].in; }) : [0], backgroundColor: "#34d399", borderRadius: 6 },
              { label: "Saídas", data: months.length ? months.map(function (m) { return monthMap[m].out; }) : [0], backgroundColor: "#fb7185", borderRadius: 6 }
            ]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            scales: { x: { ticks: { color: "#94a3b8" }, grid: { display: false } }, y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } } },
            plugins: { legend: { labels: { color: "#cbd5e1", font: { size: 11 } } } }
          }
        });
      }
    });
  }

  function render() {
    var all = loadItems();
    var filtered = all.filter(function (i) { return (i.data || "").slice(0, 7) === activeMonth; }).sort(function (a, b) { return (b.data || "").localeCompare(a.data || ""); });
    var totIn = 0, totOut = 0;
    filtered.forEach(function (i) { if (i.tipo === "receita") totIn += Number(i.valor || 0); else totOut += Number(i.valor || 0); });
    var bal = totIn - totOut;
    var saveRate = totIn > 0 ? Math.round(((totIn - totOut) / totIn) * 100) : 0;

    document.getElementById("fin-kpi-in").textContent = isPrivate() ? "R$ ••••••" : fmtBRL(totIn);
    document.getElementById("fin-kpi-out").textContent = isPrivate() ? "R$ ••••••" : fmtBRL(totOut);
    var elBal = document.getElementById("fin-kpi-bal");
    elBal.textContent = isPrivate() ? "R$ ••••••" : fmtBRL(bal);
    elBal.className = "fin-kpi-val " + (bal >= 0 ? "fin-pos" : "fin-neg");
    document.getElementById("fin-kpi-save").textContent = isPrivate() ? "••%" : (saveRate + "%");

    var tbody = document.getElementById("fin-tbody");
    if (!filtered.length) {
      tbody.innerHTML = "<tr><td colspan=\"6\" style=\"color:#64748b;text-align:center;padding:18px;\">Nenhum lançamento neste mês. Adicione acima ou importe um CSV.</td></tr>";
    } else {
      tbody.innerHTML = filtered.map(function (i) {
        var cls = i.tipo === "receita" ? "fin-pos" : "fin-neg";
        var sign = i.tipo === "receita" ? "+ " : "- ";
        return "<tr><td>" + i.data + "</td><td>" + i.descricao + "</td><td><span class=\"fin-badge\">" + i.categoria + "</span></td><td>" + (i.tipo === "receita" ? "Entrada" : "Saída") + "</td><td class=\"" + cls + (isPrivate() ? " fin-blur" : "") + "\">" + (isPrivate() ? "R$ •••••" : (sign + fmtBRL(i.valor))) + "</td><td><button class=\"fin-del\" data-id=\"" + i.id + "\" title=\"Excluir\">✕</button></td></tr>";
      }).join("");
      tbody.querySelectorAll(".fin-del").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-id");
          saveItems(loadItems().filter(function (x) { return x.id !== id; }));
          render();
        });
      });
    }
    renderCharts(filtered, all);
  }

  function injectNavButton() {
    if (document.getElementById("nav-btn-financas")) return;
    var nav = document.querySelector("aside nav") || document.querySelector("nav");
    if (!nav) return;
    var refBtn = nav.querySelector("button, a");
    var btn = document.createElement("button");
    btn.id = "nav-btn-financas";
    btn.type = "button";
    btn.className = refBtn ? refBtn.className.replace(/active|selected|bg-cyan[^\s]*/g, "") : "";
    btn.style.cssText = "width:100%;text-align:left;cursor:pointer;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;background:transparent;border:none;color:#94a3b8;font-size:14px;gap:10px;";
    btn.innerHTML = "<svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex-shrink:0;opacity:0.85;\"><path d=\"M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1\"/><path d=\"M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4\"/></svg><span>Finanças</span>";
    nav.appendChild(btn);

    btn.addEventListener("click", function () {
      document.querySelectorAll("main > section, main > div").forEach(function (el) {
        if (el.id !== "tab-financas") el.style.display = "none";
      });
      var fin = document.getElementById("tab-financas");
      if (fin) { fin.style.display = "block"; fin.classList.add("active-fin"); }
      render();
    });

    nav.querySelectorAll("button, a").forEach(function (other) {
      if (other.id === "nav-btn-financas") return;
      other.addEventListener("click", function () {
        var fin = document.getElementById("tab-financas");
        if (fin) { fin.style.display = "none"; fin.classList.remove("active-fin"); }
      });
    });
  }

  function init() {
    injectStyles();
    buildUI();
    injectNavButton();
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", function () { setTimeout(init, 200); });
  } else {
    setTimeout(init, 200);
  }
})();




