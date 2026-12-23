(function () {
  var rem = 0, tot = 60, iv = null, run = false;
  function beep() {
    try {
      var c = new (window.AudioContext || window.webkitAudioContext)();
      var o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880; g.gain.value = 0.08;
      o.connect(g); g.connect(c.destination); o.start();
      setTimeout(function () { o.stop(); c.close(); }, 300);
    } catch (e) {}
  }
  function fmt(s) {
    s = Math.max(0, Math.floor(s));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }
  function ui() {
    var d = document.getElementById("pt-display");
    var t = document.getElementById("pt-toggle");
    if (d) d.textContent = fmt(rem);
    if (t) t.textContent = run ? "Pausar" : (rem > 0 && rem < tot ? "Retomar" : "Iniciar");
  }
  function pause() { run = false; clearInterval(iv); iv = null; ui(); }
  function start(s) {
    init();
    var b = document.getElementById("painel-timer-bar");
    if (b) b.style.display = "flex";
    tot = s || tot || 60; rem = tot; pause(); run = true; ui();
    iv = setInterval(function () {
      rem--;
      if (rem <= 0) { rem = 0; pause(); beep(); } else { ui(); }
    }, 1000);
  }
  function init() {
    if (document.getElementById("painel-timer-bar")) return;
    var el = document.createElement("div");
    el.id = "painel-timer-bar";
    el.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:9999;display:none;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;border-radius:14px;background:rgba(15,23,42,0.95);border:1px solid rgba(34,211,238,0.4);box-shadow:0 10px 28px rgba(0,0,0,0.45);color:#f1f5f9;";
    el.innerHTML =
      '<span id="pt-display" style="font-size:22px;font-weight:700;color:#22d3ee;min-width:62px;text-align:center;">01:00</span>' +
      '<button id="pt-toggle" type="button" style="background:#22d3ee;color:#0f172a;border:0;border-radius:8px;padding:6px 10px;font-weight:700;cursor:pointer;">Iniciar</button>' +
      '<button id="pt-p15" type="button" style="background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:5px 8px;cursor:pointer;">+15s</button>' +
      '<button data-s="45" type="button" style="background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:5px 8px;cursor:pointer;">45s</button>' +
      '<button data-s="60" type="button" style="background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:5px 8px;cursor:pointer;">60s</button>' +
      '<button data-s="90" type="button" style="background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:8px;padding:5px 8px;cursor:pointer;">90s</button>' +
      '<button id="pt-x" type="button" style="background:transparent;color:#94a3b8;border:0;font-size:18px;cursor:pointer;">×</button>';
    document.body.appendChild(el);
    document.getElementById("pt-toggle").onclick = function () { run ? pause() : start(rem > 0 ? rem : tot); };
    document.getElementById("pt-p15").onclick = function () { rem += 15; ui(); };
    document.getElementById("pt-x").onclick = function () { pause(); el.style.display = "none"; };
    el.querySelectorAll("[data-s]").forEach(function (b) {
      b.onclick = function () { start(parseInt(b.getAttribute("data-s"), 10)); };
    });
  }
  window.PainelTimer = { start: start, pause: pause, open: function () { init(); document.getElementById("painel-timer-bar").style.display = "flex"; ui(); } };

  // Intercepta cliques em botoes de timer/cronometro em qualquer sub-aba (incluindo Ficha Semanal Hibrida)
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || b.closest("#painel-timer-bar")) return;
    var t = (b.textContent || "").toLowerCase().trim();
    var isTimerBtn =
      t.indexOf("cronometrar") !== -1 ||
      t.indexOf("cronometro") !== -1 ||
      t.indexOf("cronômetro") !== -1 ||
      t.indexOf("descanso") !== -1 ||
      t === "timer" ||
      t.indexOf("timer") !== -1 ||
      /^⏱/.test(t);
    if (isTimerBtn) {
      var m = t.match(/(\d+)\s*s/);
      e.preventDefault();
      e.stopPropagation();
      start(m ? parseInt(m[1], 10) : 60);
    }
  }, true);

  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", init);
  else init();
})();