function renderDiet() {
  const list = document.getElementById('meal-list');
  const summary = document.getElementById('diet-summary');
  const goalInput = document.getElementById('calorie-goal-input');
  if (goalInput) goalInput.value = appState.diet.goal || 2400;

  const totals = appState.diet.meals.reduce((acc, m) => ({
    kcal: acc.kcal + Number(m.kcal || 0),
    p: acc.p + Number(m.protein || 0),
    c: acc.c + Number(m.carbs || 0),
    g: acc.g + Number(m.fat || 0)
  }), { kcal: 0, p: 0, c: 0, g: 0 });

  if (summary) summary.textContent = `${totals.kcal} / ${appState.diet.goal} kcal • ${totals.p}g P • ${totals.c}g C • ${totals.g}g G`;
  if (!list) return;

  if (!appState.diet.meals.length) {
    list.innerHTML = '<p class="text-sm text-slate-400">Nenhuma refeição registrada hoje.</p>';
    return;
  }

  list.innerHTML = appState.diet.meals.map(m => `
    <div class="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#030712]/50 border border-cyan-500/15">
      <div>
        <p class="text-sm font-semibold text-white">${m.name}</p>
        <p class="font-monoHud text-xs text-slate-400 mt-0.5">${m.protein || 0}g P • ${m.carbs || 0}g C • ${m.fat || 0}g G</p>
      </div>
      <div class="flex items-center gap-3">
        <span class="font-monoHud text-sm font-bold text-cyan-300">${m.kcal} kcal</span>
        <button onclick="deleteMeal('${m.id}')" class="text-slate-500 hover:text-rose-400 text-xs">Excluir</button>
      </div>
    </div>
  `).join('');
}

function updateCalorieGoal() {
  const val = Number(document.getElementById('calorie-goal-input').value);
  if (val >= 1000) {
    appState.diet.goal = val;
    saveState(); renderDiet(); if (window.CoreBus) CoreBus.emit('diet:updated');
    showToast('Meta calórica atualizada.');
  }
}

function deleteMeal(id) {
  appState.diet.meals = appState.diet.meals.filter(m => m.id !== id);
  saveState(); renderDiet(); if (window.CoreBus) CoreBus.emit('diet:updated');
}

function openMealModal() {
  const m = document.getElementById('meal-modal');
  m.classList.remove('hidden'); m.classList.add('flex');
}

function closeMealModal() {
  const m = document.getElementById('meal-modal');
  m.classList.add('hidden'); m.classList.remove('flex');
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('meal-form');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    appState.diet.meals.unshift({
      id: `m_${Date.now()}`,
      name: document.getElementById('meal-name').value.trim(),
      kcal: Number(document.getElementById('meal-kcal').value || 0),
      protein: Number(document.getElementById('meal-protein').value || 0),
      carbs: Number(document.getElementById('meal-carbs').value || 0),
      fat: Number(document.getElementById('meal-fat').value || 0)
    });
    form.reset();
    closeMealModal();
    saveState(); renderDiet(); if (window.CoreBus) CoreBus.emit('diet:updated');
    showToast('Refeição adicionada.');
  });
});

