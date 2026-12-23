// Mapeamento exato de midia por chave normalizada (EXERCISE_MEDIA)
(function () {
  var EXERCISE_MEDIA = {
    // Peito
    supino_reto_barra: { target: 'Peitoral', pattern: 'push_horizontal', label: 'Empurrar Horizontal' },
    supino_reto_com_halteres: { target: 'Peitoral', pattern: 'push_horizontal', label: 'Empurrar Horizontal' },
    supino_neutro_com_halteres: { target: 'Peitoral', pattern: 'push_horizontal', label: 'Empurrar Horizontal' },
    supino_inclinado_halteres: { target: 'Peitoral Superior', pattern: 'push_horizontal', label: 'Empurrar Inclinado' },
    crucifixo_polia: { target: 'Peitoral', pattern: 'fly', label: 'Aducao Horizontal' },
    crucifixo_com_halteres: { target: 'Peitoral', pattern: 'fly', label: 'Aducao Horizontal' },
    peck_deck: { target: 'Peitoral', pattern: 'fly', label: 'Aducao Horizontal' },

    // Costas
    puxada_frontal: { target: 'Dorsais', pattern: 'pull_vertical', label: 'Puxar Vertical' },
    pulldown_corda: { target: 'Dorsais', pattern: 'pull_vertical', label: 'Extensao de Ombro' },
    pullover_com_halteres: { target: 'Dorsais', pattern: 'pull_vertical', label: 'Extensao de Ombro' },
    remada_curvada: { target: 'Costas / Dorsal', pattern: 'pull_horizontal', label: 'Puxar Horizontal' },
    remada_baixa_polia: { target: 'Costas / Dorsal', pattern: 'pull_horizontal', label: 'Puxar Horizontal' },
    remada_serrote: { target: 'Costas / Dorsal', pattern: 'pull_horizontal', label: 'Puxar Unilateral' },
    remada_serrote_com_halteres: { target: 'Costas / Dorsal', pattern: 'pull_horizontal', label: 'Puxar Unilateral' },
    remada_apoiada_no_banco_ou_maquina: { target: 'Costas / Dorsal', pattern: 'pull_horizontal', label: 'Puxar Apoiado' },
    face_pull: { target: 'Deltoide Posterior', pattern: 'pull_horizontal', label: 'Rotacao / Puxada' },

    // Pernas
    agachamento_livre: { target: 'Quadriceps', pattern: 'squat', label: 'Agachamento' },
    agachamento_goblet_com_halter: { target: 'Quadriceps', pattern: 'squat', label: 'Agachamento' },
    leg_press: { target: 'Quadriceps', pattern: 'squat', label: 'Empurrar Pernas' },
    leg_press_45_amplitude_confortavel: { target: 'Quadriceps', pattern: 'squat', label: 'Empurrar Pernas' },
    leg_press_45_lombar_apoiada: { target: 'Quadriceps', pattern: 'squat', label: 'Empurrar Pernas' },
    leg_press_45_ou_hack_machine: { target: 'Quadriceps', pattern: 'squat', label: 'Empurrar Pernas' },
    afundo_bulgaro: { target: 'Quadriceps / Gluteo', pattern: 'squat', label: 'Unilateral' },
    afundo_com_halteres: { target: 'Quadriceps / Gluteo', pattern: 'squat', label: 'Unilateral' },
    cadeira_extensora: { target: 'Quadriceps', pattern: 'isolation', label: 'Extensao de Joelho' },
    isometria_de_quadriceps_cadeira_extensora_curta: { target: 'Quadriceps', pattern: 'isolation', label: 'Isometria' },
    mesa_flexora: { target: 'Posterior de Coxa', pattern: 'hinge', label: 'Flexao de Joelho' },
    cadeira_flexora: { target: 'Posterior de Coxa', pattern: 'hinge', label: 'Flexao de Joelho' },
    levantamento_terra_romeno: { target: 'Posterior / Gluteo', pattern: 'hinge', label: 'Dobradica de Quadril' },
    stiff_halteres: { target: 'Posterior / Gluteo', pattern: 'hinge', label: 'Dobradica de Quadril' },
    stiff_com_halteres: { target: 'Posterior / Gluteo', pattern: 'hinge', label: 'Dobradica de Quadril' },
    elevacao_pelvica_hip_thrust: { target: 'Gluteos', pattern: 'hinge', label: 'Extensao de Quadril' },
    abdutora: { target: 'Gluteo Medio', pattern: 'isolation', label: 'Abducao de Quadril' },
    panturrilha_em_pe: { target: 'Panturrilhas', pattern: 'isolation', label: 'Flexao Plantar' },

    // Ombros
    desenvolvimento_barra: { target: 'Ombros', pattern: 'push_vertical', label: 'Empurrar Vertical' },
    desenvolvimento_halteres: { target: 'Ombros', pattern: 'push_vertical', label: 'Empurrar Vertical' },
    desenvolvimento_com_halteres: { target: 'Ombros', pattern: 'push_vertical', label: 'Empurrar Vertical' },
    desenvolvimento_com_halteres_pegada_neutra: { target: 'Ombros', pattern: 'push_vertical', label: 'Empurrar Vertical' },
    elevacao_lateral: { target: 'Deltoide Lateral', pattern: 'isolation', label: 'Abducao de Ombro' },
    elevacao_lateral_polia: { target: 'Deltoide Lateral', pattern: 'isolation', label: 'Abducao de Ombro' },
    elevacao_lateral_com_halteres: { target: 'Deltoide Lateral', pattern: 'isolation', label: 'Abducao de Ombro' },
    crucifixo_inverso: { target: 'Deltoide Posterior', pattern: 'fly', label: 'Aducao Posterior' },
    crucifixo_inverso_com_halteres: { target: 'Deltoide Posterior', pattern: 'fly', label: 'Aducao Posterior' },
    encolhimento: { target: 'Trapezio', pattern: 'isolation', label: 'Elevacao Escapular' },

    // Bracos e Core
    rosca_direta: { target: 'Biceps', pattern: 'arms', label: 'Flexao de Cotovelo' },
    rosca_barra_w: { target: 'Biceps', pattern: 'arms', label: 'Flexao de Cotovelo' },
    rosca_alternada_com_halteres: { target: 'Biceps', pattern: 'arms', label: 'Flexao de Cotovelo' },
    rosca_martelo: { target: 'Biceps / Braquial', pattern: 'arms', label: 'Flexao Neutra' },
    triceps_corda: { target: 'Triceps', pattern: 'arms', label: 'Extensao de Cotovelo' },
    triceps_corda_na_polia: { target: 'Triceps', pattern: 'arms', label: 'Extensao de Cotovelo' },
    triceps_testa: { target: 'Triceps', pattern: 'arms', label: 'Extensao de Cotovelo' },
    triceps_frances: { target: 'Triceps', pattern: 'arms', label: 'Extensao de Cotovelo' },
    triceps_frances_com_halteres: { target: 'Triceps', pattern: 'arms', label: 'Extensao de Cotovelo' },
    triceps_pulley: { target: 'Triceps', pattern: 'arms', label: 'Extensao de Cotovelo' },
    triceps_coice_com_halteres: { target: 'Triceps', pattern: 'arms', label: 'Extensao de Cotovelo' },
    prancha_abdominal: { target: 'Core / Abdome', pattern: 'core', label: 'Isometria' },
    abdominal_infra: { target: 'Core / Abdome', pattern: 'core', label: 'Flexao de Quadril' }
  };

  function normalizeExerciseKey(name) {
    return String(name || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function getPatternSvg(pattern) {
    var icons = {
      push_horizontal: '<line x1="12" y1="22" x2="36" y2="22" stroke="#22d3ee" stroke-width="2.5"/><circle cx="14" cy="22" r="4" fill="#0e7490" stroke="#22d3ee"/><circle cx="34" cy="22" r="4" fill="#0e7490" stroke="#22d3ee"/><path d="M18 32 L24 22 L30 32" stroke="#34d399" stroke-width="2" fill="none"/>',
      push_vertical: '<line x1="12" y1="14" x2="36" y2="14" stroke="#22d3ee" stroke-width="2.5"/><path d="M24 36 L24 18 M19 23 L24 18 L29 23" stroke="#34d399" stroke-width="2" fill="none"/>',
      pull_vertical: '<line x1="12" y1="12" x2="36" y2="12" stroke="#22d3ee" stroke-width="2.5"/><path d="M24 16 L24 34 M19 29 L24 34 L29 29" stroke="#34d399" stroke-width="2" fill="none"/>',
      pull_horizontal: '<path d="M36 24 L14 24 M19 19 L14 24 L19 29" stroke="#22d3ee" stroke-width="2.5" fill="none"/><line x1="36" y1="14" x2="36" y2="34" stroke="#34d399" stroke-width="2"/>',
      squat: '<circle cx="24" cy="11" r="3" fill="#22d3ee"/><path d="M24 14 L24 24 L16 32 L18 38 M24 24 L32 32 L30 38" stroke="#34d399" stroke-width="2.2" fill="none"/>',
      hinge: '<circle cx="31" cy="15" r="3" fill="#22d3ee"/><path d="M29 17 L20 24 L20 37 M20 24 L30 31" stroke="#34d399" stroke-width="2.2" fill="none"/>',
      fly: '<path d="M12 28 Q24 10 36 28" stroke="#22d3ee" stroke-width="2" fill="none" stroke-dasharray="3 2"/><circle cx="12" cy="28" r="3" fill="#34d399"/><circle cx="36" cy="28" r="3" fill="#34d399"/>',
      arms: '<path d="M16 32 L24 32 L30 18" stroke="#22d3ee" stroke-width="2.5" fill="none"/><circle cx="31" cy="16" r="3.5" fill="#34d399"/>',
      core: '<line x1="10" y1="26" x2="38" y2="26" stroke="#22d3ee" stroke-width="3"/><line x1="14" y1="26" x2="14" y2="34" stroke="#34d399" stroke-width="2"/><line x1="34" y1="26" x2="34" y2="34" stroke="#34d399" stroke-width="2"/>',
      isolation: '<circle cx="24" cy="24" r="9" stroke="#22d3ee" stroke-width="2" fill="none"/><circle cx="24" cy="24" r="3" fill="#34d399"/>'
    };
    return '<svg viewBox="0 0 48 48" class="w-9 h-9 shrink-0 rounded-lg bg-[#030712] border border-cyan-500/25 p-1">' +
      (icons[pattern] || icons.isolation) +
    '</svg>';
  }

  window.EXERCISE_MEDIA = EXERCISE_MEDIA;
  window.normalizeExerciseKey = normalizeExerciseKey;

  window.getExerciseMedia = function (name, fallbackTarget) {
    var key = normalizeExerciseKey(name);
    var entry = EXERCISE_MEDIA[key];
    if (entry) {
      return { mapped: true, key: key, target: entry.target, pattern: entry.pattern, label: entry.label };
    }
    return {
      mapped: false,
      key: key,
      target: fallbackTarget || 'Musculo alvo nao mapeado',
      pattern: 'isolation',
      label: 'Fallback'
    };
  };

  window.renderExerciseMediaRow = function (name, fallbackTarget) {
    var m = window.getExerciseMedia(name, fallbackTarget);
    var badge = m.mapped
      ? '<span class="text-[10px] font-monoHud text-cyan-300">' + m.target + ' | ' + m.label + '</span>'
      : '<span class="text-[10px] font-monoHud text-amber-300">Fallback | ' + m.target + '</span>';

    return '<div class="flex items-center gap-2.5 p-2 rounded-lg bg-[#030712]/55 border ' + (m.mapped ? 'border-cyan-500/15' : 'border-amber-500/25') + '">' +
      getPatternSvg(m.pattern) +
      '<div class="min-w-0">' +
        '<div class="text-xs font-medium text-slate-100 truncate">' + String(name || '') + '</div>' +
        badge +
      '</div>' +
    '</div>';
  };
})();
