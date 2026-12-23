// Midia de exercicios via RepDB (512px WebP flat)
// Exercise data by RepDB (repdb.co)
(function () {
  var REPDB_CDN = 'https://cdn.jsdelivr.net/gh/RepDB/exercise-dataset@240f80216db18050f19d9cd8402ca126476d2b96/images/flat/';

  var EXERCISE_MEDIA = {
    // Peito
    supino_reto_barra: { target: 'Peitoral', slug: 'barbell-bench-press' },
    supino_reto_com_halteres: { target: 'Peitoral', slug: 'dumbbell-bench-press' },
    supino_neutro_com_halteres: { target: 'Peitoral', slug: 'dumbbell-bench-press' },
    supino_inclinado_halteres: { target: 'Peitoral Superior', slug: 'incline-dumbbell-bench-press' },
    crucifixo_polia: { target: 'Peitoral', slug: 'cable-crossover' },
    crucifixo_com_halteres: { target: 'Peitoral', slug: 'dumbbell-fly' },
    peck_deck: { target: 'Peitoral', slug: 'pec-deck-fly' },

    // Costas
    puxada_frontal: { target: 'Dorsais', slug: 'lat-pulldown' },
    pulldown_corda: { target: 'Dorsais', slug: 'straight-arm-pulldown' },
    pullover_com_halteres: { target: 'Dorsais', slug: 'dumbbell-pullover' },
    remada_curvada: { target: 'Costas / Dorsal', slug: 'barbell-bent-over-row' },
    remada_baixa_polia: { target: 'Costas / Dorsal', slug: 'seated-cable-row' },
    remada_serrote: { target: 'Costas / Dorsal', slug: 'dumbbell-single-arm-row' },
    remada_serrote_com_halteres: { target: 'Costas / Dorsal', slug: 'dumbbell-single-arm-row' },
    remada_apoiada_no_banco_ou_maquina: { target: 'Costas / Dorsal', slug: 'chest-supported-row' },
    face_pull: { target: 'Deltoide Posterior', slug: 'face-pull' },

    // Pernas
    agachamento_livre: { target: 'Quadriceps', slug: 'barbell-back-squat' },
    agachamento_goblet_com_halter: { target: 'Quadriceps', slug: 'goblet-squat' },
    leg_press: { target: 'Quadriceps', slug: 'leg-press' },
    leg_press_45_amplitude_confortavel: { target: 'Quadriceps', slug: 'leg-press' },
    leg_press_45_lombar_apoiada: { target: 'Quadriceps', slug: 'leg-press' },
    leg_press_45_ou_hack_machine: { target: 'Quadriceps', slug: 'leg-press' },
    afundo_bulgaro: { target: 'Quadriceps / Gluteo', slug: 'bulgarian-split-squat' },
    afundo_com_halteres: { target: 'Quadriceps / Gluteo', slug: 'dumbbell-lunge' },
    cadeira_extensora: { target: 'Quadriceps', slug: 'leg-extension' },
    isometria_de_quadriceps_cadeira_extensora_curta: { target: 'Quadriceps', slug: 'leg-extension' },
    mesa_flexora: { target: 'Posterior de Coxa', slug: 'lying-leg-curl' },
    cadeira_flexora: { target: 'Posterior de Coxa', slug: 'seated-leg-curl' },
    levantamento_terra_romeno: { target: 'Posterior / Gluteo', slug: 'romanian-deadlift' },
    stiff_halteres: { target: 'Posterior / Gluteo', slug: 'dumbbell-romanian-deadlift' },
    stiff_com_halteres: { target: 'Posterior / Gluteo', slug: 'dumbbell-romanian-deadlift' },
    elevacao_pelvica_hip_thrust: { target: 'Gluteos', slug: 'barbell-hip-thrust' },
    abdutora: { target: 'Gluteo Medio', slug: 'hip-abduction-machine' },
    panturrilha_em_pe: { target: 'Panturrilhas', slug: 'standing-calf-raise' },

    // Ombros
    desenvolvimento_barra: { target: 'Ombros', slug: 'overhead-press' },
    desenvolvimento_halteres: { target: 'Ombros', slug: 'dumbbell-shoulder-press' },
    desenvolvimento_com_halteres: { target: 'Ombros', slug: 'dumbbell-shoulder-press' },
    desenvolvimento_com_halteres_pegada_neutra: { target: 'Ombros', slug: 'dumbbell-shoulder-press' },
    elevacao_lateral: { target: 'Deltoide Lateral', slug: 'dumbbell-lateral-raise' },
    elevacao_lateral_polia: { target: 'Deltoide Lateral', slug: 'cable-lateral-raise' },
    elevacao_lateral_com_halteres: { target: 'Deltoide Lateral', slug: 'dumbbell-lateral-raise' },
    crucifixo_inverso: { target: 'Deltoide Posterior', slug: 'rear-delt-fly' },
    crucifixo_inverso_com_halteres: { target: 'Deltoide Posterior', slug: 'rear-delt-fly' },
    encolhimento: { target: 'Trapezio', slug: 'dumbbell-shrug' },

    // Bracos e Core
    rosca_direta: { target: 'Biceps', slug: 'barbell-curl' },
    rosca_barra_w: { target: 'Biceps', slug: 'ez-bar-curl' },
    rosca_alternada_com_halteres: { target: 'Biceps', slug: 'dumbbell-bicep-curl' },
    rosca_martelo: { target: 'Biceps / Braquial', slug: 'hammer-curl' },
    triceps_corda: { target: 'Triceps', slug: 'triceps-rope-pushdown' },
    triceps_corda_na_polia: { target: 'Triceps', slug: 'triceps-rope-pushdown' },
    triceps_testa: { target: 'Triceps', slug: 'skull-crusher' },
    triceps_frances: { target: 'Triceps', slug: 'overhead-tricep-extension' },
    triceps_frances_com_halteres: { target: 'Triceps', slug: 'overhead-tricep-extension' },
    triceps_pulley: { target: 'Triceps', slug: 'triceps-pushdown' },
    triceps_coice_com_halteres: { target: 'Triceps', slug: 'triceps-kickback' },
    prancha_abdominal: { target: 'Core / Abdome', slug: 'plank' },
    abdominal_infra: { target: 'Core / Abdome', slug: 'leg-raise' }
  };

  function normalizeExerciseKey(name) {
    return String(name || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  window.EXERCISE_MEDIA = EXERCISE_MEDIA;
  window.normalizeExerciseKey = normalizeExerciseKey;

  window.getExerciseMedia = function (name, fallbackTarget) {
    var key = normalizeExerciseKey(name);
    var entry = EXERCISE_MEDIA[key];
    if (entry && entry.slug) {
      return {
        mapped: true,
        key: key,
        target: entry.target,
        startUrl: REPDB_CDN + entry.slug + '-start.webp',
        peakUrl: REPDB_CDN + entry.slug + '-peak.webp'
      };
    }
    return {
      mapped: false,
      key: key,
      target: fallbackTarget || 'Musculo alvo',
      startUrl: '',
      peakUrl: ''
    };
  };

  window.toggleRepDbPose = function (imgEl) {
    if (!imgEl) return;
    var s = imgEl.getAttribute('data-start');
    var p = imgEl.getAttribute('data-peak');
    if (!s || !p) return;
    imgEl.src = imgEl.getAttribute('data-pose') === 'peak' ? s : p;
    imgEl.setAttribute('data-pose', imgEl.getAttribute('data-pose') === 'peak' ? 'start' : 'peak');
  };

  window.renderExerciseMediaRow = function (name, fallbackTarget) {
    var m = window.getExerciseMedia(name, fallbackTarget);
    var safeName = String(name || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var thumb;

    if (m.mapped) {
      thumb = '<img src="' + m.startUrl + '" data-start="' + m.startUrl + '" data-peak="' + m.peakUrl + '" data-pose="start" ' +
        'alt="' + safeName + '" loading="lazy" ' +
        'onmouseenter="toggleRepDbPose(this)" onmouseleave="toggleRepDbPose(this)" onclick="toggleRepDbPose(this)" ' +
        'onerror="this.style.display=\'none\'; if(this.nextElementSibling) this.nextElementSibling.style.display=\'flex\';" ' +
        'class="w-12 h-12 shrink-0 rounded-lg object-contain bg-white/95 p-0.5 border border-cyan-500/25 cursor-pointer" />' +
        '<div style="display:none" class="w-12 h-12 shrink-0 rounded-lg bg-[#030712] border border-slate-700 items-center justify-center text-[9px] font-monoHud text-slate-400">IMG</div>';
    } else {
      thumb = '<div class="w-12 h-12 shrink-0 rounded-lg bg-[#030712] border border-amber-500/25 flex items-center justify-center text-[9px] font-monoHud text-amber-300">N/A</div>';
    }

    var badge = m.mapped
      ? '<span class="text-[10px] font-monoHud text-cyan-300">' + m.target + ' | RepDB</span>'
      : '<span class="text-[10px] font-monoHud text-amber-300">Fallback | ' + m.target + '</span>';

    return '<div class="flex items-center gap-2.5 p-2 rounded-lg bg-[#030712]/55 border ' + (m.mapped ? 'border-cyan-500/15' : 'border-amber-500/25') + '">' +
      thumb +
      '<div class="min-w-0">' +
        '<div class="text-xs font-medium text-slate-100 truncate">' + safeName + '</div>' +
        badge +
      '</div>' +
    '</div>';
  };
})();

// Sobrescreve o modal do treino.js com timer isolado (RepDB start/peak)
(function () {
  var repDbTimer = null;
  var activeModalKey = null;

  function stopRepDbLoop() {
    if (repDbTimer !== null) {
      clearInterval(repDbTimer);
      repDbTimer = null;
    }
    activeModalKey = null;
  }

  if (typeof window.stopGhLoop === 'function') {
    var _origStopGhLoop = window.stopGhLoop;
    window.stopGhLoop = function () {
      stopRepDbLoop();
      _origStopGhLoop();
    };
  }

  window.renderModalVisual = function (ex) {
    stopRepDbLoop();
    if (typeof window.stopGhLoop === 'function') {
      try { clearInterval(window.ghLoopTimer); } catch (e) {}
    }

    var animBox = document.getElementById('modal-ex-anim');
    var toggleBtn = document.getElementById('modal-toggle-view-btn');
    if (!animBox || !ex) return;

    var media = window.getExerciseMedia ? window.getExerciseMedia(ex.name, ex.muscle) : { mapped: false };
    if (toggleBtn) toggleBtn.classList.add('hidden');

    if (media.mapped && media.startUrl && media.peakUrl) {
      var safeName = String(ex.name || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      var myKey = media.key || String(ex.name || '');
      var pose = 0;
      activeModalKey = myKey;

      animBox.innerHTML =
        '<div class="w-full flex flex-col items-center gap-2">' +
          '<div class="w-full max-w-[260px] h-44 rounded-xl overflow-hidden bg-white/95 border border-cyan-500/30 flex items-center justify-center p-2">' +
            '<img id="repdb-modal-img" src="' + media.startUrl + '" alt="' + safeName + '" class="w-full h-full object-contain cursor-pointer" ' +
              'onerror="this.parentElement.innerHTML=\'<p class=\\\'text-xs text-slate-600 px-3 text-center\\\'>Imagem nao encontrada no RepDB para este exercicio.</p>\';" />' +
          '</div>' +
          '<div class="flex items-center gap-2 text-[10px] font-monoHud text-cyan-300">' +
            '<span id="repdb-frame-label">Inicio</span>' +
            '<button type="button" id="repdb-btn-start" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">Inicio</button>' +
            '<button type="button" id="repdb-btn-peak" class="px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200">Pico</button>' +
          '</div>' +
          '<span class="text-[9px] text-slate-500">Exercise data by <a href="https://repdb.co" target="_blank" rel="noopener nofollow" class="underline hover:text-cyan-300">RepDB</a></span>' +
        '</div>';

      function setFrame(isPeak) {
        var img = document.getElementById('repdb-modal-img');
        var lbl = document.getElementById('repdb-frame-label');
        if (!img || activeModalKey !== myKey) {
          stopRepDbLoop();
          return;
        }
        img.src = isPeak ? media.peakUrl : media.startUrl;
        if (lbl) lbl.textContent = isPeak ? 'Pico' : 'Inicio';
      }

      var bStart = document.getElementById('repdb-btn-start');
      var bPeak = document.getElementById('repdb-btn-peak');
      if (bStart) bStart.onclick = function () { pose = 0; setFrame(false); };
      if (bPeak) bPeak.onclick = function () { pose = 1; setFrame(true); };

      repDbTimer = setInterval(function () {
        var modal = document.getElementById('exercise-modal');
        if (!modal || modal.classList.contains('hidden') || activeModalKey !== myKey) {
          stopRepDbLoop();
          return;
        }
        pose = pose === 0 ? 1 : 0;
        setFrame(pose === 1);
      }, 1100);
      return;
    }

    animBox.innerHTML =
      '<div class="w-full max-w-[260px] h-32 rounded-xl bg-[#030712] border border-amber-500/30 flex flex-col items-center justify-center gap-1 p-3 text-center">' +
        '<span class="font-monoHud text-[10px] uppercase text-amber-300">Sem imagem mapeada</span>' +
        '<span class="text-xs text-slate-300">' + String(ex.muscle || 'Musculo alvo') + '</span>' +
      '</div>';
  };
})();

