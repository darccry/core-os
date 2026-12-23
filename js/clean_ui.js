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

  function initCleanTreino() {
    if (document.getElementById("treino-clean-tabs")) return;
    var fichaCard = findCardByHeading(["rotina adaptativa", "ficha semanal hibrida"]);
    if (!fichaCard || !fichaCard.parentElement) return;

    var bar = document.createElement("div");
    bar.id = "treino-clean-tabs";
    bar.innerHTML = [
      "<button type=\"button\" class=\"treino-clean-tab-btn is-active\" data-mode=\"hoje\">Treino de Hoje</button>",
      "<button type=\"button\" class=\"treino-clean-tab-btn\" data-mode=\"corpo\">Corpo &amp; Progresso</button>",
      "<button type=\"button\" class=\"treino-clean-tab-btn\" data-mode=\"extras\">Biblioteca &amp; Extras</button>",
      "<button type=\"button\" class=\"btn-toggle-plano-12\" id=\"btn-toggle-plano-12\">+ Plano 12 Semanas</button>"
    ].join("");
    fichaCard.parentElement.insertBefore(bar, fichaCard);

    var planoCard = findCardByHeading(["plano trimestral", "plano 12 semanas", "12 semanas"]);
    if (planoCard) planoCard.classList.add("clean-hidden-section");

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
      ]
    };

    function applyMode(mode) {
      Object.keys(groups).forEach(function (k) {
        groups[k].forEach(function (el) {
          if (!el) return;
          if (k === mode) el.classList.remove("clean-hidden-section");
          else el.classList.add("clean-hidden-section");
        });
      });
      if (planoCard) planoCard.classList.add("clean-hidden-section");
      bar.querySelectorAll(".treino-clean-tab-btn").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.getAttribute("data-mode") === mode);
      });
    }

    bar.querySelectorAll(".treino-clean-tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { applyMode(btn.getAttribute("data-mode")); });
    });

    var btnPlano = document.getElementById("btn-toggle-plano-12");
    if (btnPlano) {
      btnPlano.addEventListener("click", function () {
        if (!planoCard) return;
        var isHidden = planoCard.classList.contains("clean-hidden-section");
        planoCard.classList.toggle("clean-hidden-section", !isHidden);
        btnPlano.textContent = isHidden ? "Ocultar Plano 12 Semanas" : "+ Plano 12 Semanas";
        if (isHidden) planoCard.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    applyMode("hoje");
  }

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", function () { setTimeout(initCleanTreino, 350); });
  } else {
    setTimeout(initCleanTreino, 350);
  }
})();
