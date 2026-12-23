(function () {
  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  function findCardByHeading(keywords) {
    var headings = Array.from(document.querySelectorAll("h2, h3, h4"));
    for (var i = 0; i < headings.length; i++) {
      var t = norm(headings[i].textContent);
      for (var k = 0; k < keywords.length; k++) {
        if (t.indexOf(keywords[k]) !== -1) {
          return headings[i].closest("section, .card, .rounded-xl, .rounded-2xl, div.border") || headings[i].parentElement;
        }
      }
    }
    return null;
  }

  function injectApplyButton(planoCard) {
    if (!planoCard || document.getElementById("btn-apply-plano-ficha")) return;
    var wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;justify-content:flex-end;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(148,163,184,0.18);";
    wrap.innerHTML =
      '<button type="button" id="btn-apply-plano-ficha" style="background:#22d3ee;color:#0f172a;border:0;border-radius:10px;padding:9px 16px;font-weight:700;font-size:13px;cursor:pointer;">' +
      '✓ Incluir Plano na Ficha' +
      '</button>';
    planoCard.appendChild(wrap);

    document.getElementById("btn-apply-plano-ficha").onclick = function () {
      var syncFns = ["syncPlanoParaFicha", "aplicarPlanoNaFicha", "applyPlanToSheet", "ptApplyToFicha", "ptSyncFicha"];
      for (var i = 0; i < syncFns.length; i++) {
        if (typeof window[syncFns[i]] === "function") {
          window[syncFns[i]]();
          if (typeof showToast === "function") showToast("Plano trimestral incluído na ficha!");
          return;
        }
      }
      var existing = planoCard.querySelector("button[onclick*='sync'], button[onclick*='ficha'], button[onclick*='Ficha'], button[onclick*='Apply']");
      if (existing) {
        existing.click();
        return;
      }
      if (typeof showToast === "function") showToast("Gere o plano primeiro ou conecte a função de sync.");
      else alert("Conecte a função de sincronização do sync_plano_ficha.js.");
    };
  }

  function initCleanTreino() {
    if (document.getElementById("treino-clean-tabs")) return;
    var fichaCard = findCardByHeading(["rotina adaptativa", "ficha semanal hibrida"]);
    if (!fichaCard || !fichaCard.parentElement) return;

    var bar = document.createElement("div");
    bar.id = "treino-clean-tabs";
    bar.innerHTML =
      '<button type="button" class="treino-clean-tab-btn is-active" data-mode="hoje">Treino de Hoje</button>' +
      '<button type="button" class="treino-clean-tab-btn" data-mode="corpo">Corpo &amp; Progresso</button>' +
      '<button type="button" class="treino-clean-tab-btn" data-mode="extras">Biblioteca &amp; Extras</button>' +
      '<button type="button" class="treino-clean-tab-btn" data-mode="plano">Plano 12 Semanas</button>';
    fichaCard.parentElement.insertBefore(bar, fichaCard);

    var planoCard = findCardByHeading(["plano trimestral", "plano 12 semanas", "12 semanas"]);
    injectApplyButton(planoCard);

    var groups = {
      hoje: [
        findCardByHeading(["rotina adaptativa"]),
        findCardByHeading(["mapa de fadiga"]),
        findCardByHeading(["quarta", "terca", "segunda", "quinta", "sexta", "ficha a", "ficha b", "ficha c", "ficha d", "ficha e"])
      ],
      corpo: [
        findCardByHeading(["evolucao das medidas"]),
        findCardByHeading(["peso vs. repeticoes"]),
        findCardByHeading(["minhas medidas corporais"])
      ],
      extras: [
        findCardByHeading(["ficha semanal hibrida"]),
        findCardByHeading(["treinos coringas"]),
        findCardByHeading(["compartilhar ou importar"])
      ],
      plano: [planoCard]
    };

    function applyMode(mode) {
      Object.keys(groups).forEach(function (k) {
        groups[k].forEach(function (el) {
          if (!el) return;
          if (k === mode) el.classList.remove("clean-hidden-section");
          else el.classList.add("clean-hidden-section");
        });
      });
      bar.querySelectorAll(".treino-clean-tab-btn").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-mode") === mode);
      });
    }

    bar.querySelectorAll(".treino-clean-tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { applyMode(btn.getAttribute("data-mode")); });
    });

    applyMode("hoje");
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", function () { setTimeout(initCleanTreino, 350); });
  } else {
    setTimeout(initCleanTreino, 350);
  }
})();