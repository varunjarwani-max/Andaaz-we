/* Andaaz Se — frontend script 12 of 14: Views D and E - recipe page (video jump, scaler, questions)
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       12. VIEW D & E: RECIPE PAGE (Modes, Video Jump, Scaler, Inline Qs, Confidence)
       ========================================================================= */

    async function openRecipe(recipeId) {
      clearAllTimers();
      const recipe = await api.getRecipe(recipeId);
      if (!recipe) return;
      AppState.activeRecipeId = recipeId;
      AppState.selectedRelativeId = recipe.relativeId;
      AppState.view = "recipe";
      AppState.scaleMode = "base";
      const baseIng = (recipe.ingredients || []).find(i => i.id === recipe.baseIngredientId);
      AppState.scaleValue = recipe.baseAmountInVideo && recipe.baseAmountInVideo > 0
        ? recipe.baseAmountInVideo
        : (baseIng?.displayUnit === "ml" ? 500 : (baseIng?.displayUnit === "pcs" ? 4 : 1000));
      AppState.activeStepHighlight = null;
      renderAll();
    }

    function computeConfidence(recipe) {
      const remaining = (recipe.openQuestions || []).length;
      const base = remaining === 0 ? 0.96 : Math.max(0.55, 0.96 - remaining * 0.11);
      return Number(base.toFixed(2));
    }

    function playPetalBurst(anchorEl) {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
      const burst = document.createElement("div");
      burst.className = "petal-burst";
      burst.setAttribute("aria-hidden", "true");
      burst.style.left = `${rect ? rect.left + rect.width / 2 : window.innerWidth / 2}px`;
      burst.style.top = `${rect ? rect.top + rect.height / 2 : window.innerHeight / 2}px`;
      burst.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg;animation-delay:${(i % 3) * 40}ms"></i>`).join("");
      document.body.appendChild(burst);
      setTimeout(() => burst.remove(), 1400);
    }

    // Updates quantities without re-rendering, so video, timers and input focus survive.
    function applyScaledInPlace(root, scaled, recipe = null, rel = null) {
      scaled.ingredients.forEach(ing => {
        const el = root.querySelector(`[data-ing-amt="${CSS.escape(String(ing.id))}"]`);
        if (el) el.textContent = ing.formattedAmount;
      });
      const yieldEl = root.querySelector("#yieldText");
      if (yieldEl) yieldEl.textContent = scaled.formattedYield;
      const panEl = root.querySelector("#panHintText");
      if (panEl) panEl.textContent = scaled.panHint;
      root.querySelectorAll("[data-for-base]").forEach(el => { el.textContent = `(for ${scaled.formattedBase})`; });
      root.querySelectorAll(".scale-preset-btn").forEach(btn => {
        const active = AppState.scaleMode === "base" && Number(AppState.scaleValue) === Number(btn.dataset.preset);
        ["bg-saffron-500", "text-white", "border-saffron-500"].forEach(c => btn.classList.toggle(c, active));
        ["bg-white", "text-cocoa-800", "border-cream-300", "hover:bg-cream-200"].forEach(c => btn.classList.toggle(c, !active));
      });
      scaled.steps.forEach(st => {
        const btn = root.querySelector(`[data-timer-step="${st.n}"]`);
        if (!btn) return;
        btn.dataset.timerSec = st.scaledTimerSeconds;
        if (!AppState.activeTimers[st.n]) {
          const lbl = btn.querySelector("[data-timer-label]");
          if (lbl) lbl.textContent = `Timer: ${fmtDuration(st.scaledTimerSeconds)}`;
        }
      });
      const pamphletEl = root.querySelector("#inlinePamphletContainer");
      if (pamphletEl && recipe && rel) {
        pamphletEl.innerHTML = renderRecipePamphletHtml(recipe, rel, scaled);
      }
    }

    async function renderRecipeView() {
      const stage = document.getElementById("mainStage");
      const recipe = await api.getRecipe(AppState.activeRecipeId);
      if (!recipe) {
        AppState.view = "relative";
        return renderRelativeView();
      }
      const rel = currentAccount().relatives[recipe.relativeId];
      const yieldKnown = !!(recipe.yield && recipe.yield.statedInVideo && Number(recipe.yield.ratioToBase) > 0);
      if (!yieldKnown && AppState.scaleMode === "yield") AppState.scaleMode = "base";
      let scaled = scaleRecipe(recipe, AppState.scaleMode, AppState.scaleValue);
      const questions = (recipe.openQuestions || []).filter(q => q.field !== "yield");
      const confidencePct = Math.round((recipe.confidence || computeConfidence(recipe)) * 100);
      const confColor = confidencePct >= 88 ? "bg-emerald-600" : (confidencePct >= 70 ? "bg-marigold-500" : "bg-saffron-500");

      const basePresets = scaled.baseUnit === "ml"
        ? [250, 500, 1000]
        : (scaled.baseUnit === "pcs" ? [2, 4, 8] : [500, 1000, 1500]);
      const presetAmounts = recipe.baseAmountInVideo && !basePresets.includes(recipe.baseAmountInVideo)
        ? [recipe.baseAmountInVideo, ...basePresets.slice(0, 2)].sort((a, b) => a - b)
        : basePresets;
      const hasBoundVideo = Boolean(AppState.uploadedVideoUrl && AppState.uploadedVideoRecipeId === recipe.recipeId);
      const detectedTranscript = Array.isArray(recipe.transcript) && recipe.transcript.length > 0
        ? recipe.transcript
        : (recipe.steps || []).filter(s => s.originalQuote).map(s => ({ startSec: s.startSec, text: s.originalQuote }));
      const statedIngCount = (recipe.ingredients || []).filter(i => i.explicitInVideo).length;
      const openQFields = new Set(questions.map(q => q.field));

      stage.innerHTML = `
        <article class="max-w-4xl mx-auto space-y-6">
          <!-- Top Breadcrumb + Actions -->
          <div class="flex flex-wrap items-center justify-between gap-3">
            <button id="backToRelBtn" type="button" class="min-h-[44px] px-3 rounded-xl text-sm font-semibold text-cocoa-700 hover:bg-cream-200 transition flex items-center gap-1.5">
              ← ${esc(rel.name)}'s Cookbook
            </button>
            <div class="flex flex-wrap items-center gap-2">
              <button id="deleteRecipeAskBtn" type="button" class="min-h-[44px] px-3 rounded-xl border border-cream-300 bg-white hover:bg-red-50 hover:border-red-200 text-cocoa-700 hover:text-red-700 text-xs sm:text-sm font-semibold transition">
                Delete
              </button>
              <button id="openPdfPreviewBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white text-sm font-semibold shadow-sm transition flex items-center gap-2">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                Jump to pamphlet PDF
              </button>
            </div>
          </div>

          <div id="deleteConfirmBar" class="hidden rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-red-900">
            <span>Remove <strong>${esc(recipe.title)}</strong> from ${esc(rel.name)}'s cookbook?</span>
            <div class="flex items-center gap-2">
              <button id="cancelDeleteBtn" type="button" class="min-h-[40px] px-3 rounded-lg border border-red-200 bg-white text-xs font-semibold text-cocoa-800">Cancel</button>
              <button id="confirmDeleteBtn" type="button" class="min-h-[40px] px-3.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold">Yes, delete</button>
            </div>
          </div>

          <!-- Recipe Header Card -->
          <header class="rounded-2xl bg-cream-50 border border-cream-300 shadow-sm p-5 sm:p-6">
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div class="flex items-start gap-3.5">
                <img src="${rel.photo}" alt="${esc(rel.name)}" class="w-14 h-14 rounded-full object-cover border-2 border-marigold-400 shrink-0" />
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-xs font-bold uppercase tracking-wider text-saffron-600">As told by ${esc(rel.name)}</span>
                    ${recipe.dish ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-marigold-100 text-cocoa-900">${esc(recipe.dish)}</span>` : ""}
                  </div>
                  <h1 class="font-serif text-2xl sm:text-3xl font-bold text-cocoa-900 mt-0.5">${esc(recipe.title)}</h1>
                  <p class="font-hand text-base sm:text-lg text-cocoa-700 mt-1">“${esc(rel.quote)}”</p>
                </div>
              </div>

              <!-- Confidence Meter -->
              <div class="sm:text-right shrink-0 bg-cream-100 rounded-xl p-3 border border-cream-200 min-w-[180px]">
                <div class="flex items-center justify-between sm:justify-end gap-2 text-xs font-bold text-cocoa-800">
                  <span>Recipe clarity</span>
                  <span id="confidencePctText" class="text-saffron-700">${confidencePct}%</span>
                </div>
                <div class="w-full h-2 rounded-full bg-cream-300 mt-1.5 overflow-hidden" role="progressbar" aria-valuenow="${confidencePct}" aria-valuemin="0" aria-valuemax="100">
                  <div class="h-full ${confColor} transition-all duration-300" style="width:${confidencePct}%"></div>
                </div>
                <p class="text-[11px] text-cocoa-700/80 mt-1">
                  ${questions.length === 0
                    ? (statedIngCount > 0 ? `${statedIngCount} amounts detected · all clear` : "All clear — no extra notes needed")
                    : `${statedIngCount > 0 ? `${statedIngCount} detected · ` : ""}${questions.length} vague note${questions.length > 1 ? "s" : ""} below`}
                </p>
              </div>
            </div>

            <!-- Inline Video / Audio Clip Player for "Play her saying this" -->
            <div id="clipPlayerBox" class="mt-5 rounded-xl bg-cocoa-900 text-cream-50 p-3.5 sm:p-4">
              ${hasBoundVideo ? `
                <video id="realVideoPlayer" src="${AppState.uploadedVideoUrl}" controls class="w-full max-h-64 rounded-lg bg-black"></video>
              ` : `
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <button id="simPlayToggleBtn" type="button" class="min-h-[44px] min-w-[44px] w-11 h-11 rounded-full bg-saffron-500 hover:bg-saffron-600 text-white flex items-center justify-center shrink-0 transition" aria-label="Play or pause family recording">
                      <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                    </button>
                    <div class="min-w-0">
                      <div class="text-xs font-semibold text-marigold-400 flex items-center gap-2">
                        <span>${esc(rel.name)}'s original recording</span>
                        <span id="simTimestampBadge" class="font-mono bg-cocoa-800 px-1.5 py-0.5 rounded text-[11px]">${fmtTime(recipe.steps?.[0]?.startSec || 0)}</span>
                      </div>
                      <p id="simActiveQuote" class="font-hand text-base text-cream-50 truncate mt-0.5">“${esc(recipe.steps?.[0]?.originalQuote || "")}”</p>
                    </div>
                  </div>
                  <span class="text-[11px] text-cream-200/70 shrink-0">Tap “Play her saying this” on any step</span>
                </div>
              `}

              ${detectedTranscript.length > 0 ? `
                <details class="mt-3 pt-2.5 border-t border-cream-100/15">
                  <summary class="text-xs font-semibold text-marigold-400 cursor-pointer select-none min-h-[32px] flex items-center">
                    View transcript detected from this recipe (${detectedTranscript.length} lines)
                  </summary>
                  <div class="mt-2 max-h-44 overflow-y-auto space-y-1 text-xs pr-1">
                    ${detectedTranscript.map(seg => `
                      <div class="flex gap-2 py-1 border-b border-cream-100/10 last:border-0">
                        <span class="font-mono text-marigold-400 shrink-0">${fmtTime(seg.startSec)}</span>
                        <span class="text-cream-100/90">${highlightVagueText(seg.text)}</span>
                      </div>
                    `).join("")}
                  </div>
                </details>
              ` : ""}
            </div>
          </header>

          <!-- Inline Open Questions (ONLY genuinely vague/unstated scalable amounts) -->
          ${questions.length > 0 ? `
            <section class="rounded-2xl bg-amber-50 border border-amber-300 p-4 sm:p-5 space-y-3" aria-label="Quick clarifying questions">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <h2 class="text-sm font-bold text-cocoa-900">Quick kitchen check — only the vague amounts not stated in the video</h2>
                </div>
                ${statedIngCount > 0 ? `<span class="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">${statedIngCount} amount${statedIngCount > 1 ? "s" : ""} already detected</span>` : ""}
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                ${questions.map(q => {
                  const isYield = q.field === "yield";
                  const ingId = isYield ? null : q.field.replace("ingredient:", "");
                  const ing = ingId ? recipe.ingredients.find(i => i.id === ingId) : null;
                  const suggestedVal = isYield
                    ? ""
                    : Math.round(scaled.baseAmount * (ing?.suggestedRatio || 0.15));
                  const unit = isYield ? (recipe.yield?.unit || "g") : (ing?.displayUnit || "g");
                  return `
                    <form data-q-id="${esc(q.id)}" data-q-field="${esc(q.field)}" class="open-q-form bg-white rounded-xl p-3 border border-amber-200 flex flex-col gap-2">
                      <label class="text-xs font-bold text-cocoa-900">${esc(q.question)}</label>
                      ${ing?.vagueQuote ? `<span class="text-[11px] font-hand text-amber-800">She said: “${esc(ing.vagueQuote)}”</span>` : ""}
                      <div class="flex items-center gap-2">
                        <input type="number" step="any" min="1" name="answerVal" value="${suggestedVal}" ${isYield ? `placeholder="?" required` : ""}
                          class="w-24 min-h-[44px] px-2.5 rounded-lg border border-cream-300 text-sm font-semibold text-cocoa-900" aria-label="${esc(q.question)}" />
                        <span class="text-xs font-semibold text-cocoa-700">${esc(unit)} <span data-for-base class="font-normal text-cocoa-700/70">(for ${esc(scaled.formattedBase)})</span></span>
                        <button type="submit" class="ml-auto min-h-[44px] px-3 rounded-lg bg-saffron-500 hover:bg-saffron-600 text-white text-xs font-semibold">Save</button>
                      </div>
                    </form>
                  `;
                }).join("")}
              </div>
            </section>
          ` : ""}

          <!-- Ratio-Based Scaler ("Make it for" box) -->
          <section class="rounded-2xl bg-cream-50 border border-cream-300 shadow-sm p-4 sm:p-5">
            <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 class="text-xs font-bold uppercase tracking-wider text-saffron-600">Make it for</h2>
                <div class="mt-2 inline-flex rounded-xl bg-cream-200 p-1 gap-1" role="tablist" aria-label="Scale recipe by">
                  <button type="button" data-scale-mode="base" class="scale-mode-btn min-h-[40px] px-3 rounded-lg text-xs font-semibold transition ${AppState.scaleMode === "base" ? "bg-white text-cocoa-900 shadow-sm" : "text-cocoa-700"}">
                    Amount of ${esc(scaled.baseIngredientName.split(",")[0])}
                  </button>
                  <button type="button" data-scale-mode="yield" ${yieldKnown ? "" : `disabled aria-disabled="true" title="Add the yield first"`} class="scale-mode-btn min-h-[40px] px-3 rounded-lg text-xs font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${AppState.scaleMode === "yield" ? "bg-white text-cocoa-900 shadow-sm" : "text-cocoa-700"}">
                    Wanted final amount
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <label for="scaleValueInput" class="sr-only">Enter quantity</label>
                <input id="scaleValueInput" type="number" min="1" step="any" value="${AppState.scaleValue}"
                  class="w-28 min-h-[44px] px-3 rounded-xl border border-cream-300 bg-white text-base font-bold text-cocoa-900" />
                <span class="text-sm font-semibold text-cocoa-700">${esc(AppState.scaleMode === "base" ? scaled.baseUnit : scaled.yieldUnit)}</span>
                <div class="flex gap-1.5 ml-1">
                  ${presetAmounts.map(p => `
                    <button type="button" data-preset="${p}" class="scale-preset-btn min-h-[44px] px-2.5 rounded-lg text-xs font-semibold border transition ${
                      Number(AppState.scaleValue) === p && AppState.scaleMode === "base"
                        ? "bg-saffron-500 text-white border-saffron-500"
                        : "bg-white text-cocoa-800 border-cream-300 hover:bg-cream-200"
                    }">${p}${scaled.baseUnit === "pcs" ? "" : scaled.baseUnit}</button>
                  `).join("")}
                </div>
              </div>
            </div>

            <!-- Live Yield & Pan-Size Hint Bar -->
            <div class="mt-4 pt-3.5 border-t border-cream-200 flex flex-wrap items-center gap-3 text-xs">
              ${yieldKnown ? `
                <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-marigold-100/80 text-cocoa-900 font-semibold">
                  Makes ~<span id="yieldText">${esc(scaled.formattedYield)}</span> ${esc(recipe.dish)}
                </span>
              ` : `
                <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-200/80 text-cocoa-800 font-medium">
                  Yield not stated — scale by an ingredient
                </span>
              `}
              <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cream-200/80 text-cocoa-800 font-medium">
                Pan hint: <span id="panHintText">${esc(scaled.panHint)}</span>
              </span>
            </div>
          </section>

          <!-- Main Two-Column Recipe Layout -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <!-- Left: Ingredients + Look For This -->
            <div class="lg:col-span-5 space-y-5">
              <!-- Ingredients -->
              <section class="rounded-2xl bg-cream-50 border border-cream-300 p-5">
                <h2 class="font-serif text-xl font-bold text-cocoa-900 mb-3">Ingredients</h2>
                <ul class="divide-y divide-cream-200">
                  ${scaled.ingredients.map(ing => {
                    const needsCheck = openQFields.has(`ingredient:${ing.id}`);
                    return `
                    <li class="py-2.5 flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <div class="text-sm font-semibold text-cocoa-900 flex items-center gap-1.5 flex-wrap">
                          <span>${esc(ing.name)}</span>
                          ${ing.id === recipe.baseIngredientId ? `<span class="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-saffron-50 text-saffron-700">Base</span>` : ""}
                        </div>
                        ${ing.explicitInVideo && ing.statedAmountText ? `<p class="text-[11px] font-medium text-emerald-700 mt-0.5">From video: “${esc(ing.statedAmountText)}”</p>` : ""}
                        ${needsCheck ? `<p class="text-[11px] font-medium text-amber-700 mt-0.5">Vague in clip — refine in kitchen check above</p>` : ""}
                        ${ing.note ? `<p class="text-xs text-cocoa-700/80 mt-0.5">${esc(ing.note)}</p>` : ""}
                      </div>
                      <span data-ing-amt="${esc(ing.id)}" class="shrink-0 text-right text-sm font-bold ${ing.isTasteAsYouGo ? "text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg text-xs" : "text-cocoa-900"}">
                        ${esc(ing.formattedAmount)}
                      </span>
                    </li>
                  `;
                  }).join("")}
                </ul>
              </section>

              <!-- Look For This (Sensory Cues Box) -->
              <section class="rounded-2xl bg-saffron-50 border-2 border-saffron-500/35 p-5">
                <h2 class="font-serif text-lg font-bold text-saffron-700 flex items-center gap-2 mb-3">
                  <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                  </svg>
                  Look for this
                </h2>
                <ul class="space-y-2.5">
                  ${(recipe.lookForThis || []).map(item => `
                    <li class="flex items-start gap-2.5 text-sm text-cocoa-900">
                      <span class="shrink-0 mt-0.5 px-2 py-0.5 rounded-md bg-white border border-saffron-100 text-[11px] font-bold text-saffron-700">Step ${item.atStep}</span>
                      <span>${esc(item.cue)}</span>
                    </li>
                  `).join("")}
                </ul>
              </section>
            </div>

            <!-- Right: Steps with First-Timer vs Dadi's Words toggle -->
            <section class="lg:col-span-7 rounded-2xl bg-cream-50 border border-cream-300 p-5">
              <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 class="font-serif text-xl font-bold text-cocoa-900">Method</h2>
                <div class="inline-flex rounded-xl bg-cream-200 p-1 gap-1" role="tablist" aria-label="Step display mode">
                  <button type="button" data-step-mode="first-timer" class="step-mode-btn min-h-[40px] px-3 rounded-lg text-xs font-semibold transition ${AppState.recipeViewMode === "first-timer" ? "bg-white text-cocoa-900 shadow-sm" : "text-cocoa-700"}">
                    First-timer mode
                  </button>
                  <button type="button" data-step-mode="words" class="step-mode-btn min-h-[40px] px-3 rounded-lg text-xs font-semibold transition ${AppState.recipeViewMode === "words" ? "bg-white text-cocoa-900 shadow-sm" : "text-cocoa-700"}">
                    ${esc(rel.name)}'s words
                  </button>
                </div>
              </div>

              <ol class="space-y-4">
                ${scaled.steps.map(step => {
                  const isHighlighted = AppState.activeStepHighlight === step.n;
                  const tState = AppState.activeTimers[step.n];
                  const timerDisplay = tState ? fmtTime(tState.remaining) : fmtDuration(step.scaledTimerSeconds);
                  return `
                    <li class="p-4 rounded-xl border transition ${isHighlighted ? "bg-marigold-100/50 border-saffron-500 shadow-sm" : "bg-white border-cream-200"}">
                      <div class="flex items-start gap-3">
                        <span class="w-7 h-7 rounded-full bg-saffron-500 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">${step.n}</span>
                        <div class="flex-1 min-w-0">
                          ${AppState.recipeViewMode === "first-timer" ? `
                            <p class="text-sm sm:text-[15px] text-cocoa-900 leading-relaxed">${esc(step.text)}</p>
                            ${step.sensoryCue ? `<p class="text-xs text-saffron-700 mt-1.5 font-medium">Cue: ${esc(step.sensoryCue)}</p>` : ""}
                          ` : `
                            <p class="font-hand text-xl text-cocoa-900 leading-snug">“${esc(step.originalQuote)}”</p>
                            <p class="text-xs text-cocoa-700/80 mt-1.5">${esc(step.text)}</p>
                          `}

                          <div class="mt-3 flex flex-wrap items-center gap-2">
                            <button type="button" data-play-step="${step.n}" data-start-sec="${step.startSec}"
                              class="play-step-btn min-h-[40px] px-3 rounded-lg bg-cream-100 hover:bg-cream-200 border border-cream-300 text-xs font-semibold text-cocoa-900 flex items-center gap-1.5 transition">
                              <svg class="w-3.5 h-3.5 text-saffron-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
                              Play her saying this (${fmtTime(step.startSec)})
                            </button>

                            ${AppState.recipeViewMode === "first-timer" && step.scaledTimerSeconds > 0 ? `
                              <button type="button" data-timer-step="${step.n}" data-timer-sec="${step.scaledTimerSeconds}"
                                class="step-timer-btn min-h-[40px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition ${
                                  tState?.running ? "bg-saffron-500 text-white border-saffron-500" : "bg-amber-50 hover:bg-amber-100 text-cocoa-900 border-amber-300"
                                }">
                                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6" stroke-linecap="round"/></svg>
                                <span data-timer-label="${step.n}">${tState?.running ? `Pause ${timerDisplay}` : `Timer: ${timerDisplay}`}</span>
                              </button>
                            ` : ""}
                          </div>
                        </div>
                      </div>
                    </li>
                  `;
                }).join("")}
              </ol>
            </section>
          </div>
          <!-- Live Printable Recipe Pamphlet Demo & PDF Download -->
          <section id="pamphletPreviewSection" class="rounded-2xl bg-cream-50 border border-cream-300 shadow-sm p-5 sm:p-6 space-y-4" aria-label="Recipe pamphlet preview">
            <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
              <div class="min-w-0 flex-1">
                <span class="text-xs font-bold uppercase tracking-wider text-saffron-600">Live Keepsake Preview</span>
                <h2 class="font-serif text-xl sm:text-2xl font-bold text-cocoa-900 mt-0.5">Recipe Pamphlet Demo</h2>
                <p class="text-xs text-cocoa-700 mt-0.5">Updates live as you change the batch size or save a clarifying note — ready to print or share on WhatsApp.</p>
              </div>
              <div class="flex flex-wrap items-center gap-2 shrink-0">
                <button id="openPamphletModalBtn" type="button" class="min-h-[44px] px-3.5 rounded-xl border border-cream-300 bg-white hover:bg-cream-100 text-cocoa-900 text-xs sm:text-sm font-semibold transition">
                  Full-screen preview
                </button>
                <button id="downloadPamphletInlineBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white text-xs sm:text-sm font-semibold shadow-sm transition flex items-center gap-2">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                    <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  Download PDF Pamphlet
                </button>
              </div>
            </div>
            <div id="inlinePamphletContainer" class="bg-cream-200/50 rounded-xl p-3 sm:p-5 border border-cream-300/70">
              ${renderRecipePamphletHtml(recipe, rel, scaled)}
            </div>
          </section>
        </article>
      `;

      // Wire events
      document.getElementById("backToRelBtn").addEventListener("click", () => {
        clearAllTimers();
        AppState.view = "relative";
        renderAll();
      });

      document.getElementById("openPdfPreviewBtn").addEventListener("click", () => {
        document.getElementById("pamphletPreviewSection")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      document.getElementById("openPamphletModalBtn").addEventListener("click", () => openPdfPreview(recipe, rel, scaled));
      document.getElementById("downloadPamphletInlineBtn").addEventListener("click", () => downloadRecipePdf(recipe, rel, scaled));

      const deleteConfirmBar = document.getElementById("deleteConfirmBar");
      document.getElementById("deleteRecipeAskBtn").addEventListener("click", () => {
        deleteConfirmBar.classList.toggle("hidden");
      });
      document.getElementById("cancelDeleteBtn").addEventListener("click", () => {
        deleteConfirmBar.classList.add("hidden");
      });
      document.getElementById("confirmDeleteBtn").addEventListener("click", async () => {
        clearAllTimers();
        await api.deleteRecipe(recipe.recipeId);
        showToast(`Deleted ${recipe.title}`, "info");
        AppState.activeRecipeId = null;
        AppState.view = "relative";
        renderAll();
      });

      // Scaler mode tabs
      stage.querySelectorAll(".scale-mode-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const newMode = btn.dataset.scaleMode;
          if (newMode === AppState.scaleMode || btn.disabled) return;
          AppState.scaleMode = newMode;
          AppState.scaleValue = Math.round(newMode === "yield" ? scaled.estimatedYield : scaled.baseAmount);
          renderRecipeView();
        });
      });

      // Scaler numeric input: debounced, updated in place (no full re-render)
      const scaleInput = document.getElementById("scaleValueInput");
      let scaleDebounceId = null;
      const applyScale = (val) => {
        AppState.scaleValue = val;
        scaled = scaleRecipe(recipe, AppState.scaleMode, val);
        applyScaledInPlace(stage, scaled, recipe, rel);
      };
      scaleInput.addEventListener("input", () => {
        clearTimeout(scaleDebounceId);
        scaleDebounceId = setTimeout(() => {
          const val = parseFloat(scaleInput.value);
          if (val > 0) applyScale(val);
        }, 150);
      });

      // Scaler presets
      stage.querySelectorAll(".scale-preset-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const preset = Number(btn.dataset.preset);
          if (AppState.scaleMode !== "base") {
            AppState.scaleMode = "base";
            AppState.scaleValue = preset;
            renderRecipeView();
            return;
          }
          clearTimeout(scaleDebounceId);
          scaleInput.value = preset;
          applyScale(preset);
        });
      });

      // First-timer vs Dadi's words toggle
      stage.querySelectorAll(".step-mode-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          AppState.recipeViewMode = btn.dataset.stepMode;
          renderRecipeView();
        });
      });

      // Inline Open Questions save
      stage.querySelectorAll(".open-q-form").forEach(form => {
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const qId = form.dataset.qId;
          const field = form.dataset.qField;
          const val = parseFloat(form.querySelector('input[name="answerVal"]').value);
          if (!Number.isFinite(val) || val <= 0) {
            showToast("Please enter a positive number.", "error");
            return;
          }
          const updated = JSON.parse(JSON.stringify(recipe));
          if (field === "yield") {
            updated.yield = { unit: "g", ...(updated.yield || {}) };
            updated.yield.ratioToBase = Number((val / scaled.baseAmount).toFixed(4));
            updated.yield.statedInVideo = true;
          } else if (field.startsWith("ingredient:")) {
            const ingId = field.replace("ingredient:", "");
            const target = updated.ingredients.find(i => i.id === ingId);
            if (target) {
              target.ratioToBase = Number((val / scaled.baseAmount).toFixed(4));
              target.vague = false;
            }
          }
          updated.openQuestions = (updated.openQuestions || []).filter(q => q.id !== qId);
          updated.confidence = computeConfidence(updated);
          try {
            await api.saveRecipe(updated);
          } catch (err) {
            return; // real-mode failure already reported with step + HTTP status
          }
          playPetalBurst(form);
          showToast("Saved! Recipe quantities and clarity updated.", "success");
          renderRecipeView();
        });
      });

      // Play her saying this (timestamp jump)
      stage.querySelectorAll(".play-step-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const stepN = Number(btn.dataset.playStep);
          const startSec = Number(btn.dataset.startSec) || 0;
          const stepObj = recipe.steps.find(s => s.n === stepN);
          AppState.activeStepHighlight = stepN;

          const realVideo = document.getElementById("realVideoPlayer");
          if (realVideo) {
            realVideo.currentTime = startSec;
            realVideo.play().catch(() => {});
          } else {
            const badge = document.getElementById("simTimestampBadge");
            const quoteEl = document.getElementById("simActiveQuote");
            if (badge) badge.textContent = fmtTime(startSec);
            if (quoteEl && stepObj) quoteEl.textContent = `“${stepObj.originalQuote}”`;
            try {
              if ("speechSynthesis" in window && stepObj) {
                window.speechSynthesis.cancel();
                const utter = new SpeechSynthesisUtterance(stepObj.originalQuote);
                utter.lang = "hi-IN";
                utter.rate = 0.95;
                window.speechSynthesis.speak(utter);
              }
            } catch (e) {}
          }
          document.getElementById("clipPlayerBox")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          showToast(`Jumped to ${fmtTime(startSec)} — Step ${stepN}`, "info");
        });
      });

      // Simulated player toggle button
      const simBtn = document.getElementById("simPlayToggleBtn");
      if (simBtn) {
        simBtn.addEventListener("click", () => {
          const firstPlay = stage.querySelector(".play-step-btn");
          if (firstPlay) firstPlay.click();
        });
      }

      // Live step countdown timers
      stage.querySelectorAll(".step-timer-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const stepN = Number(btn.dataset.timerStep);
          const defaultSec = Number(btn.dataset.timerSec);
          const existing = AppState.activeTimers[stepN];

          if (existing && existing.running) {
            clearInterval(existing.intervalId);
            existing.running = false;
            renderRecipeView();
            return;
          }

          const remaining = existing ? existing.remaining : defaultSec;
          const timerObj = { remaining, running: true, intervalId: null };
          timerObj.intervalId = setInterval(() => {
            timerObj.remaining -= 1;
            const lbl = document.querySelector(`[data-timer-label="${stepN}"]`);
            if (timerObj.remaining <= 0) {
              clearInterval(timerObj.intervalId);
              timerObj.running = false;
              timerObj.remaining = defaultSec;
              showToast(`Step ${stepN} timer done! Check the sensory cue.`, "success");
              renderRecipeView();
            } else if (lbl) {
              lbl.textContent = `Pause ${fmtTime(timerObj.remaining)}`;
            }
          }, 1000);
          AppState.activeTimers[stepN] = timerObj;
          renderRecipeView();
        });
      });
    }
