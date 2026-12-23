(function () {
  var KEY = "painel_financas_privacy_v1";

  function isPrivate() {
    return localStorage.getItem(KEY) === "1";
  }

  function eyeSvg(hidden) {
    if (hidden) {
      return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="m1 1 22 22"/></svg>';
    }
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  function injectCss() {
    if (document.getElementById("fin-priv-css")) return;
    var st = document.createElement("style");
    st.id = "fin-priv-css";
    st.textContent =
      "body.fin-private #fin-kpi-in, body.fin-private #fin-kpi-out, body.fin-private #fin-kpi-bal, body.fin-private #fin-kpi-save," +
      "body.fin-private #fin-table-body td:nth-child(5), body.fin-private .fin-kpi-val {" +
      "  filter: blur(7px); user-select: none; transition: filter 0.15s ease;" +
      "}" +
      "body.fin-private #fin-kpi-in:hover, body.fin-private #fin-kpi-out:hover, body.fin-private #fin-kpi-bal:hover, body.fin-private #fin-kpi-save:hover {" +
      "  filter: blur(0);" +
      "}";
    document.head.appendChild(st);
  }

  function applyState() {
    var priv = isPrivate();
    document.body.classList.toggle("fin-private", priv);
    var btn = document.getElementById("fin-privacy-btn");
    if (btn) {
      btn.innerHTML = eyeSvg(priv) + ' <span>' + (priv ? "Mostrar" : "Ocultar") + '</span>';
      btn.title = priv ? "Mostrar valores" : "Ocultar valores";
    }
  }

  function mountButton() {
    var month = document.getElementById("fin-month");
    if (!month || document.getElementById("fin-privacy-btn")) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "fin-privacy-btn";
    btn.className = "fin-btn fin-btn-sec";
    btn.style.cssText = "display:inline-flex;align-items:center;gap:6px;margin-right:8px;cursor:pointer;";
    btn.addEventListener("click", function () {
      localStorage.setItem(KEY, isPrivate() ? "0" : "1");
      applyState();
    });
    month.parentNode.insertBefore(btn, month);
    applyState();
  }

  function init() {
    injectCss();
    mountButton();
    applyState();
    var obs = new MutationObserver(mountButton);
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();