(function () {
  "use strict";

  var TAGS_KEY = "painel_financas_tags_v1";
  var DEFAULT_TAGS = [
    "Alimentação",
    "Transporte",
    "Essenciais",
    "Saúde/Treino",
    "Estudos",
    "Lazer",
    "Investimentos",
    "Outros"
  ];
  var COLOR_MAP = {
    "Alimentação": "#f97316",
    "Transporte": "#38bdf8",
    "Essenciais": "#a78bfa",
    "Saúde/Treino": "#10b981",
    "Estudos": "#22d3ee",
    "Lazer": "#fb7185",
    "Investimentos": "#34d399",
    "Outros": "#94a3b8"
  };
  var PALETTE = ["#22d3ee", "#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#fb7185", "#f97316", "#10b981", "#818cf8", "#ec4899"];

  function toast(msg) {
    if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  function loadTags() {
    try {
      var raw = localStorage.getItem(TAGS_KEY);
      if (!raw) return DEFAULT_TAGS.slice();
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(function (t) { return typeof t === "string" && t.trim().length > 0; });
      }
    } catch (e) {
      // Fallback silencioso para nao quebrar a aba em caso de JSON corrompido
    }
    return DEFAULT_TAGS.slice();
  }

  function saveTags(tags) {
    try {
      localStorage.setItem(TAGS_KEY, JSON.stringify(tags));
    } catch (e) {
      toast("Não foi possível salvar as tags (armazenamento cheio ou bloqueado).");
    }
  }

  function getTagColor(tag) {
    if (COLOR_MAP[tag]) return COLOR_MAP[tag];
    var hash = 0;
    for (var i = 0; i < tag.length; i++) {
      hash = tag.charCodeAt(i) + ((hash << 5) - hash);
    }
    return PALETTE[Math.abs(hash) % PALETTE.length];
  }

  function syncSelectOptions(tags, forceSelect) {
    var sel = document.getElementById("fin-cat");
    if (!sel) return;
    var prev = sel.value;
    sel.innerHTML = "";
    tags.forEach(function (t) {
      var opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t;
      sel.appendChild(opt);
    });
    if (forceSelect && tags.indexOf(forceSelect) !== -1) {
      sel.value = forceSelect;
    } else if (tags.indexOf(prev) !== -1) {
      sel.value = prev;
    }
  }

  // Modal de confirmacao proprio do Painel (substitui confirm() nativo)
  function openConfirmModal(tagName, onConfirm) {
    var existing = document.getElementById("fin-tag-confirm-modal");
    if (existing) existing.remove();

    var overlay = document.createElement("div");
    overlay.id = "fin-tag-confirm-modal";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;" +
      "background:rgba(2,6,23,0.72);backdrop-filter:blur(4px);padding:16px;";

    var card = document.createElement("div");
    card.style.cssText =
      "width:100%;max-width:360px;background:#0f172a;border:1px solid rgba(148,163,184,0.28);" +
      "border-radius:14px;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,0.45);color:#e2e8f0;";

    var title = document.createElement("h4");
    title.textContent = "Remover categoria?";
    title.style.cssText = "margin:0 0 8px 0;font-size:15px;font-weight:700;color:#f8fafc;";

    var desc = document.createElement("p");
    desc.style.cssText = "margin:0 0 16px 0;font-size:13px;line-height:1.45;color:#cbd5e1;";
    desc.appendChild(document.createTextNode("Tem certeza que deseja excluir a tag "));
    var strong = document.createElement("strong");
    strong.textContent = '"' + tagName + '"';
    strong.style.color = "#22d3ee";
    desc.appendChild(strong);
    desc.appendChild(document.createTextNode("? Os lançamentos já salvos continuam intactos."));

    var actions = document.createElement("div");
    actions.style.cssText = "display:flex;justify-content:flex-end;gap:8px;";

    var btnCancel = document.createElement("button");
    btnCancel.type = "button";
    btnCancel.textContent = "Cancelar";
    btnCancel.style.cssText =
      "padding:7px 14px;border-radius:9px;border:1px solid rgba(148,163,184,0.3);" +
      "background:#1e293b;color:#cbd5e1;font-size:12px;font-weight:600;cursor:pointer;";

    var btnConfirm = document.createElement("button");
    btnConfirm.type = "button";
    btnConfirm.textContent = "Excluir tag";
    btnConfirm.style.cssText =
      "padding:7px 14px;border-radius:9px;border:0;" +
      "background:#ef4444;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer;";

    function close() {
      document.removeEventListener("keydown", onKey);
      overlay.remove();
    }

    function onKey(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Enter") {
        e.preventDefault();
        close();
        onConfirm();
      }
    }

    btnCancel.addEventListener("click", close);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close();
    });
    btnConfirm.addEventListener("click", function () {
      close();
      onConfirm();
    });

    actions.appendChild(btnCancel);
    actions.appendChild(btnConfirm);
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(actions);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    document.addEventListener("keydown", onKey);
    btnCancel.focus();
  }

  function renderTagsList() {
    var list = document.getElementById("fin-tags-list");
    if (!list) return;
    var tags = loadTags();
    list.innerHTML = "";

    tags.forEach(function (t) {
      var col = getTagColor(t);
      var chip = document.createElement("span");
      chip.style.cssText =
        "display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;" +
        "font-size:11px;background:rgba(30,41,59,0.92);border:1px solid " + col + "66;color:#e2e8f0;";

      var dot = document.createElement("span");
      dot.style.cssText = "width:7px;height:7px;border-radius:50%;background:" + col + ";flex-shrink:0;";

      var label = document.createElement("span");
      label.textContent = t;

      var del = document.createElement("button");
      del.type = "button";
      del.textContent = "×";
      del.setAttribute("aria-label", "Remover tag " + t);
      del.title = "Remover " + t;
      del.style.cssText =
        "background:transparent;border:0;color:#94a3b8;cursor:pointer;font-size:14px;" +
        "line-height:1;padding:0 1px;margin-left:2px;";
      del.addEventListener("mouseenter", function () { del.style.color = "#f87171"; });
      del.addEventListener("mouseleave", function () { del.style.color = "#94a3b8"; });
      del.addEventListener("click", function () {
        var cur = loadTags();
        if (cur.length <= 1) {
          toast("Mantenha pelo menos 1 tag ativa.");
          return;
        }
        openConfirmModal(t, function () {
          var updated = loadTags().filter(function (x) { return x !== t; });
          saveTags(updated);
          syncSelectOptions(updated);
          renderTagsList();
          toast('Tag "' + t + '" removida.');
        });
      });

      chip.appendChild(dot);
      chip.appendChild(label);
      chip.appendChild(del);
      list.appendChild(chip);
    });
  }

  function handleAddTag() {
    var input = document.getElementById("fin-new-tag");
    if (!input) return;
    var val = input.value.replace(/\s+/g, " ").trim();
    if (!val) {
      toast("Digite um nome para a nova tag.");
      input.focus();
      return;
    }
    if (val.length > 28) {
      toast("Use até 28 caracteres no nome da tag.");
      return;
    }
    var cur = loadTags();
    var exists = cur.some(function (t) { return t.toLowerCase() === val.toLowerCase(); });
    if (exists) {
      toast('A tag "' + val + '" já existe.');
      input.select();
      return;
    }
    cur.push(val);
    saveTags(cur);
    input.value = "";
    syncSelectOptions(cur, val);
    renderTagsList();
    toast('Tag "' + val + '" adicionada!');
  }

  function mountPanel() {
    var catSel = document.getElementById("fin-cat");
    if (!catSel) return;
    if (document.getElementById("fin-tags-manager")) {
      syncSelectOptions(loadTags());
      return;
    }

    var formRow = catSel.closest("form, .fin-row") || catSel.parentElement;
    if (!formRow || !formRow.parentElement) return;

    var box = document.createElement("div");
    box.id = "fin-tags-manager";
    box.style.cssText =
      "margin-top:12px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.16);";

    var heading = document.createElement("div");
    heading.textContent = "Tags / Categorias";
    heading.style.cssText =
      "font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#94a3b8;margin-bottom:8px;font-weight:600;";

    var list = document.createElement("div");
    list.id = "fin-tags-list";
    list.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;";

    var controls = document.createElement("div");
    controls.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center;";

    var input = document.createElement("input");
    input.type = "text";
    input.id = "fin-new-tag";
    input.className = "fin-input";
    input.maxLength = 28;
    input.placeholder = "Nova tag (ex: Assinaturas, Carro)";
    input.style.cssText = "width:230px;padding:6px 10px;font-size:12px;";
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        handleAddTag();
      }
    });

    var addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.id = "fin-add-tag-btn";
    addBtn.className = "fin-btn fin-btn-sec";
    addBtn.textContent = "+ Adicionar tag";
    addBtn.style.cssText = "padding:6px 12px;font-size:12px;cursor:pointer;";
    addBtn.addEventListener("click", handleAddTag);

    controls.appendChild(input);
    controls.appendChild(addBtn);
    box.appendChild(heading);
    box.appendChild(list);
    box.appendChild(controls);

    formRow.parentElement.insertBefore(box, formRow.nextSibling);
    syncSelectOptions(loadTags());
    renderTagsList();
  }

  function init() {
    mountPanel();
    var obs = new MutationObserver(function () {
      if (document.getElementById("fin-cat") && !document.getElementById("fin-tags-manager")) {
        mountPanel();
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();