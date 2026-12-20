/* Andaaz Se — frontend script 09 of 14: View A - relative page (quote, photo, recipe grid)
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       9. VIEW A: RELATIVE PAGE (Quote, Photo Upload, Recipe Grid / Empty State)
       ========================================================================= */

    async function renderRelativeView() {
      const stage = document.getElementById("mainStage");
      if (!stage) return;
      const relatives = await api.listRelatives();
      if (!Array.isArray(relatives) || relatives.length === 0) {
        stage.innerHTML = `
          <div class="max-w-xl mx-auto my-8 rounded-2xl bg-cream-50 border border-cream-300 p-6 text-center text-cocoa-900">
            <h2 class="font-serif text-xl font-bold">No family profiles loaded</h2>
            <p class="text-sm text-cocoa-700 mt-1">Please check your backend configuration or refresh the page.</p>
          </div>
        `;
        return;
      }
      const rel = relatives.find(r => r.relativeId === AppState.selectedRelativeId) || relatives[0];
      const recipes = await api.listRecipes(rel.relativeId);

      stage.innerHTML = `
        <div class="max-w-4xl mx-auto space-y-6">
          <!-- Relative Hero Card -->
          <section class="relative overflow-hidden rounded-2xl bg-cream-50 border border-cream-300 shadow-sm p-5 sm:p-6">
            <!-- Subtle decorative marigold & snowflake corner SVG -->
            <svg class="pointer-events-none absolute -top-3 -right-3 w-28 h-28 text-marigold-400/20" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
              <circle cx="50" cy="50" r="14"/><circle cx="50" cy="24" r="11"/><circle cx="50" cy="76" r="11"/>
              <circle cx="24" cy="50" r="11"/><circle cx="76" cy="50" r="11"/>
              <circle cx="31" cy="31" r="10"/><circle cx="69" cy="31" r="10"/><circle cx="31" cy="69" r="10"/><circle cx="69" cy="69" r="10"/>
            </svg>

            <div class="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <!-- Avatar + FileReader upload -->
              <div class="relative shrink-0">
                <img src="${rel.photo}" alt="${esc(rel.name)}'s portrait" class="w-24 h-24 rounded-full object-cover border-4 border-marigold-400/70 shadow-sm bg-cream-100" />
                <label for="avatarUploadInput" class="absolute -bottom-1 -right-1 min-h-[44px] min-w-[44px] w-11 h-11 rounded-full bg-saffron-500 hover:bg-saffron-600 text-white shadow flex items-center justify-center cursor-pointer transition" title="Upload ${esc(rel.name)}'s photo">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
                  </svg>
                  <span class="sr-only">Upload photo for ${esc(rel.name)}</span>
                </label>
                <input id="avatarUploadInput" type="file" accept="image/*" class="hidden" />
              </div>

              <!-- Name & Editable Handwritten Quote -->
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h1 class="font-serif text-2xl sm:text-3xl font-bold text-cocoa-900">${esc(rel.name)}'s Kitchen</h1>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-saffron-50 text-saffron-700 border border-saffron-100">
                    ${recipes.length} ${recipes.length === 1 ? "recipe" : "recipes"}
                  </span>
                </div>

                <div id="quoteDisplayRow" class="mt-2 flex items-start gap-2">
                  <p class="font-hand text-lg sm:text-xl text-cocoa-700 leading-snug">“${esc(rel.quote)}”</p>
                  <button id="editQuoteBtn" type="button" class="min-h-[44px] px-2 text-xs font-semibold text-saffron-600 hover:underline shrink-0">Edit</button>
                </div>

                <form id="quoteEditForm" class="hidden mt-2 flex flex-col sm:flex-row gap-2">
                  <label for="quoteInput" class="sr-only">${esc(rel.name)}'s quote</label>
                  <input id="quoteInput" type="text" value="${esc(rel.quote)}" class="flex-1 min-h-[44px] px-3 rounded-xl border border-cream-300 bg-white text-sm text-cocoa-900" />
                  <div class="flex gap-2">
                    <button type="submit" class="min-h-[44px] px-4 rounded-xl bg-saffron-500 text-white text-xs font-semibold">Save</button>
                    <button id="cancelQuoteBtn" type="button" class="min-h-[44px] px-3 rounded-xl border border-cream-300 text-xs font-semibold text-cocoa-700">Cancel</button>
                  </div>
                </form>
              </div>
            </div>
          </section>

          <!-- Recipe Grid or Friendly Empty State -->
          <section>
            <div class="flex items-center justify-between mb-3">
              <h2 class="font-serif text-lg font-bold text-cocoa-900">Saved Recipes</h2>
              <button id="addForRelativeBtn" type="button" class="min-h-[44px] px-3.5 rounded-xl bg-cream-200 hover:bg-cream-300/80 text-cocoa-900 text-xs sm:text-sm font-semibold transition">
                + Record ${esc(rel.name)}
              </button>
            </div>

            ${recipes.length === 0 ? `
              <div class="rounded-2xl border-2 border-dashed border-cream-300 bg-cream-50/70 p-8 sm:p-10 text-center">
                <div class="w-14 h-14 mx-auto rounded-2xl bg-marigold-100 text-saffron-600 flex items-center justify-center mb-3">
                  <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                    <path d="M15 10l4.55-2.28A1 1 0 0 1 21 8.62v6.76a1 1 0 0 1-1.45.9L15 14M5 18h8a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2z" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </div>
                <h3 class="font-serif text-xl font-bold text-cocoa-900">${esc(rel.name)}'s cookbook is waiting for its first recipe</h3>
                <p class="text-sm text-cocoa-700 mt-1.5 max-w-md mx-auto">
                  Record ${esc(rel.name)} cooking anything — even if she only says <em>“thoda sa”</em> and <em>“apne hisaab se”</em>. Andaaz Se turns her words into clear steps and flags estimates for review.
                </p>
                <button id="emptyAddBtn" type="button" class="mt-5 min-h-[44px] px-5 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white text-sm font-semibold shadow-sm transition">
                  Add ${esc(rel.name)}'s first recipe
                </button>
              </div>
            ` : `
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                ${recipes.map(rec => {
                  const pct = Math.round((rec.confidence || 0.8) * 100);
                  const pendingQ = (rec.openQuestions || []).filter(q => q.field !== "yield").length;
                  return `
                    <button type="button" data-recipe-id="${esc(rec.recipeId)}"
                      class="recipe-card text-left group rounded-2xl bg-cream-50 border border-cream-300 hover:border-saffron-500 hover:shadow-md transition p-4 flex flex-col justify-between min-h-[172px]">
                      <div>
                        <div class="flex items-center justify-between gap-2 mb-2">
                          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-marigold-100 text-cocoa-900">${esc(rec.dish)}</span>
                          <span class="text-[11px] font-semibold ${pendingQ > 0 ? "text-amber-700" : "text-emerald-700"}">
                            ${pendingQ > 0 ? `${pendingQ} quick ${pendingQ === 1 ? "q" : "qs"}` : `${pct}% ready`}
                          </span>
                        </div>
                        <h3 class="font-serif text-lg font-bold text-cocoa-900 group-hover:text-saffron-600 transition">${esc(rec.title)}</h3>
                        <p class="font-hand text-sm text-cocoa-700 mt-1.5 line-clamp-2">“${esc(rec.steps?.[0]?.originalQuote || "")}”</p>
                      </div>
                      <div class="mt-4 pt-3 border-t border-cream-200 flex items-center justify-between text-xs text-cocoa-700">
                        <span>${(rec.ingredients || []).length} ingredients · ${(rec.steps || []).length} steps</span>
                        <span class="font-semibold text-saffron-600 group-hover:translate-x-0.5 transition">Open →</span>
                      </div>
                    </button>
                  `;
                }).join("")}
              </div>
            `}
          </section>
        </div>
      `;

      // Avatar upload via FileReader + client-side 256x256 JPEG compression (safe for DynamoDB 400 KB limit)
      document.getElementById("avatarUploadInput").addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = async () => {
            try {
              const size = 256;
              const canvas = document.createElement("canvas");
              canvas.width = size;
              canvas.height = size;
              const ctx = canvas.getContext("2d");
              const minSide = Math.min(img.width, img.height);
              const sx = (img.width - minSide) / 2;
              const sy = (img.height - minSide) / 2;
              ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
              let dataUrl = canvas.toDataURL("image/jpeg", 0.78);
              if (dataUrl.length > 90000) {
                dataUrl = canvas.toDataURL("image/jpeg", 0.55);
              }
              await api.saveRelative({ ...rel, photo: dataUrl });
              showToast(`Updated ${rel.name}'s photo`, "success");
              renderAll();
            } catch (err) {
              showToast("Couldn't compress that photo. Please try a smaller JPG or PNG.", "error");
            }
          };
          img.onerror = () => showToast("Couldn't read that photo. Please try a JPG or PNG.", "error");
          img.src = reader.result;
        };
        reader.onerror = () => showToast("Couldn't read that photo. Please try a JPG or PNG.", "error");
        reader.readAsDataURL(file);
      });

      // Edit quote
      const displayRow = document.getElementById("quoteDisplayRow");
      const editForm = document.getElementById("quoteEditForm");
      document.getElementById("editQuoteBtn").addEventListener("click", () => {
        displayRow.classList.add("hidden");
        editForm.classList.remove("hidden");
        document.getElementById("quoteInput").focus();
      });
      document.getElementById("cancelQuoteBtn").addEventListener("click", () => {
        editForm.classList.add("hidden");
        displayRow.classList.remove("hidden");
      });
      editForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const newQuote = document.getElementById("quoteInput").value.trim() || rel.quote;
        await api.saveRelative({ ...rel, quote: newQuote });
        showToast(`Saved ${rel.name}'s quote`, "success");
        renderAll();
      });

      // Add recipe buttons
      document.getElementById("addForRelativeBtn").addEventListener("click", () => {
        AppState.view = "add";
        renderAll();
      });
      const emptyBtn = document.getElementById("emptyAddBtn");
      if (emptyBtn) {
        emptyBtn.addEventListener("click", () => {
          AppState.view = "add";
          renderAll();
        });
      }

      // Open recipe cards
      stage.querySelectorAll(".recipe-card").forEach(card => {
        card.addEventListener("click", () => openRecipe(card.dataset.recipeId));
      });
    }
