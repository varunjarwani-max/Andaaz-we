/* Andaaz Se — frontend script 08 of 14: Sidebar, behind-the-scenes panel and architecture modal
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       8. RENDER SIDEBAR & BEHIND THE SCENES & ARCHITECTURE MODAL
       ========================================================================= */

    async function renderSidebar() {
      let relatives = [];
      try {
        relatives = await api.listRelatives();
      } catch (err) {
        relatives = []; // real-mode failure was already reported by callApi
      }
      const total = relatives.reduce((sum, r) => sum + (Number(r.recipeCount) || 0), 0);
      const countEl = document.getElementById("totalRecipeCount");
      if (countEl) countEl.textContent = `${total} saved`;

      const listEl = document.getElementById("relativeList");
      if (!listEl) return;
      listEl.innerHTML = relatives.map(r => {
        const active = r.relativeId === AppState.selectedRelativeId && AppState.view !== "add";
        return `
          <button type="button" data-rel-id="${esc(r.relativeId)}"
            class="rel-item shrink-0 md:w-full min-h-[48px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition border ${
              active
                ? "bg-saffron-50 border-saffron-500/60 shadow-sm text-cocoa-900"
                : "bg-cream-50 border-transparent hover:bg-cream-200/70 text-cocoa-800"
            }">
            <img src="${r.photo}" alt="${esc(r.name)}" class="w-9 h-9 rounded-full object-cover border-2 ${active ? "border-saffron-500" : "border-cream-300"} shrink-0 bg-cream-100" />
            <span class="flex-1 min-w-0">
              <span class="block text-sm font-semibold truncate">${esc(r.name)}</span>
              <span class="hidden md:block text-[11px] text-cocoa-700/75 truncate">${r.recipeCount === 0 ? "No recipes yet" : `${r.recipeCount} ${r.recipeCount === 1 ? "recipe" : "recipes"}`}</span>
            </span>
            <span class="px-2 py-0.5 rounded-full text-xs font-bold ${
              r.recipeCount > 0 ? "bg-marigold-100 text-cocoa-900" : "bg-cream-200 text-cocoa-700/70"
            }">${r.recipeCount}</span>
          </button>
        `;
      }).join("");

      listEl.querySelectorAll(".rel-item").forEach(btn => {
        btn.addEventListener("click", () => {
          AppState.selectedRelativeId = btn.dataset.relId;
          AppState.view = "relative";
          AppState.activeRecipeId = null;
          clearAllTimers();
          renderAll();
        });
      });
    }

    function highlightVagueText(text) {
      let html = esc(text);
      VAGUE_PATTERNS.forEach(pat => {
        const re = new RegExp(`(${pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
        html = html.replace(re, `<mark class="bg-amber-400/30 text-amber-200 px-1 rounded font-semibold">$1</mark>`);
      });
      return html;
    }

    function renderBehindTheScenes() {
      const panel = document.getElementById("btsPanel");
      const content = document.getElementById("btsContent");
      const titleEl = document.getElementById("btsTitle");
      if (!panel || !content || !titleEl) return;
      panel.classList.toggle("hidden", !AppState.btsOpen);
      const toggleBtn = document.getElementById("btsToggleBtn");
      if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(AppState.btsOpen));

      // Real mode only shows what the real DONE response returned in this session.
      const bts = CONFIG.USE_MOCK ? currentAccount().lastBts : AppState.liveBts;
      if (!bts) {
        titleEl.textContent = "No pipeline runs in this account yet";
        content.innerHTML = `<p class="md:col-span-4 text-cream-200/80 py-2">${CONFIG.USE_MOCK
          ? "Add a recipe (or try a sample recording) to inspect the media upload, audio transcription, Gemini API extraction (gemini-4-hydrogen), and saved cookbook entry."
          : "Add a recipe in this session to inspect the S3 upload, Amazon Transcribe timestamps, Gemini API extraction (gemini-4-hydrogen), and DynamoDB save."}</p>`;
        return;
      }
      const fmtMs = (ms) => (ms === null || ms === undefined || ms === "" || !Number.isFinite(Number(ms))) ? "—" : `${Math.round(Number(ms))} ms`;

      titleEl.textContent = `Last run: ${bts.recipeTitle}`;
      const transcriptHtml = (bts.transcript || []).map(seg => `
        <div class="flex gap-2 py-1 border-b border-cream-100/10 last:border-0">
          <span class="font-mono text-marigold-400 shrink-0">${fmtTime(seg.startSec)}</span>
          <span class="text-cream-100/90">${highlightVagueText(seg.text)}</span>
        </div>
      `).join("");

      const isGeminiRun = bts.modelId && bts.modelId.startsWith("gemini-");
      const sizeText = bts.mediaInfo?.sizeBytes ? `${(bts.mediaInfo.sizeBytes / (1024 * 1024)).toFixed(1)} MB` : "";

      content.innerHTML = `
        <div class="bg-cocoa-800/80 rounded-xl p-3 border border-cream-100/10">
          <div class="text-marigold-400 font-bold mb-1">${isGeminiRun ? "1. Uploaded Media" : "1. S3 Presigned Upload"}</div>
          <p class="text-cream-200/80 break-all font-mono text-[11px]">${esc(bts.mediaInfo?.filename || bts.s3Key || "—")}</p>
          <p class="mt-2 text-cream-200/70">${isGeminiRun ? (sizeText ? `${esc(bts.mediaInfo?.mimeType || "video")} · ${sizeText}` : "Custom transcript") : `Direct PUT · ${fmtMs(bts.timings?.uploadMs)}`}</p>
        </div>
        <div class="bg-cocoa-800/80 rounded-xl p-3 border border-cream-100/10 md:col-span-2">
          <div class="flex items-center justify-between mb-1">
            <span class="text-marigold-400 font-bold">${isGeminiRun ? "2. Detected Transcript (Hinglish)" : "2. Amazon Transcribe (hi-IN)"}</span>
            <span class="text-[11px] text-amber-300">${(bts.vagueSpots || []).length} vague phrases flagged</span>
          </div>
          <div class="max-h-36 overflow-y-auto pr-1 space-y-0.5">${transcriptHtml || '<p class="text-cream-200/60 py-1">No transcript segments captured.</p>'}</div>
        </div>
        <div class="bg-cocoa-800/80 rounded-xl p-3 border border-cream-100/10 flex flex-col justify-between gap-2">
          <div>
            <div class="text-marigold-400 font-bold mb-1">3. Gemini API</div>
            <p class="font-mono text-[11px] text-cream-100 break-all">${esc(bts.modelId || "gemini-4-hydrogen")}</p>
            <p class="text-cream-200/70 mt-1">Analyze: ${fmtMs(bts.timings?.geminiMs ?? bts.timings?.transcribeMs ?? bts.timings?.bedrockMs)}</p>
          </div>
          <div class="pt-2 border-t border-cream-100/10">
            <div class="text-marigold-400 font-bold mb-0.5">${isGeminiRun ? "4. Saved Cookbook" : "4. DynamoDB Save"}</div>
            <p class="font-mono text-[11px] text-cream-200/80">${isGeminiRun ? `${bts.detectedCount ?? 0} stated · ${bts.vagueCount ?? 0} to clarify` : `PK: USER#${esc(AppState.accountId)}`}</p>
            <p class="text-cream-200/70">${isGeminiRun ? "Stored in local cookbook" : `Write: ${fmtMs(bts.timings?.dynamoMs)}`}</p>
          </div>
        </div>
      `;
    }

    // Use the selected cook's portrait in the empty state instead of reusing Dadi.
    function decorateEmptyStates() {
      const btn = document.getElementById("emptyAddBtn");
      const tile = btn && btn.parentElement ? btn.parentElement.firstElementChild : null;
      const relativeId = AppState.selectedRelativeId || "dadi";
      if (!tile || tile === btn || tile.dataset.relativeAvatar === relativeId) return;
      tile.dataset.relativeAvatar = relativeId;
      tile.className = "w-28 h-28 mx-auto mb-2 rounded-full bg-marigold-100 border-4 border-white shadow-sm p-2";
      if (tile && typeof makeAvatarSvg === "function") {
        tile.innerHTML = `<img class="family-avatar-loading" src="${makeAvatarSvg(relativeId, "stir")}" alt="" />`;
      }
    }

    window.addEventListener("DOMContentLoaded", () => {
      document.body.classList.toggle("live-mode", !CONFIG.USE_MOCK);

      const logo = document.querySelector("#brandBtn > span:first-child");
      if (logo && typeof makeDadiSvg === "function") {
        logo.className = "w-9 h-9 rounded-xl bg-marigold-100 border border-marigold-400/60 overflow-hidden flex items-center justify-center shadow-sm shrink-0";
        logo.innerHTML = makeDadiSvg({ variant: "logo", size: 36, still: true, label: "" });
      }

      const stageEl = document.getElementById("mainStage");
      if (stageEl) new MutationObserver(decorateEmptyStates).observe(stageEl, { childList: true });
    });

    function renderArchitectureModal() {
      const stages = [
        { id: "web",        title: "Web App",                sub: "Responsive app + client-side jsPDF pamphlet cards" },
        { id: "s3",         title: "Video / Audio Upload",   sub: "Streams any size recording directly to disk / Gemini Files API" },
        { id: "transcribe", title: "Audio Transcription",    sub: "Gemini 4 Hydrogen listens to video audio with Hinglish timestamps" },
        { id: "bedrock",    title: "Gemini API",             sub: "Uses gemini-4-hydrogen via server-side GEMINI_API_KEY" },
        { id: "dynamodb",   title: "Cookbook Storage",       sub: "Saved recipes locally in demo or DynamoDB per user in AWS mode" }
      ];

      const body = document.getElementById("archModalBody");
      body.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-3 items-stretch">
          ${stages.map((st, idx) => {
            const isActive = AppState.activeArchStage === st.id;
            return `
              <div class="relative flex flex-col justify-between p-3.5 rounded-xl border transition ${
                isActive
                  ? "bg-saffron-50 border-saffron-500 arch-active"
                  : "bg-cream-50 border-cream-300"
              }">
                <div>
                  <span class="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold mb-2 ${
                    isActive ? "bg-saffron-500 text-white" : "bg-cream-200 text-cocoa-800"
                  }">${idx + 1}</span>
                  <h3 class="font-bold text-sm text-cocoa-900">${esc(st.title)}</h3>
                  <p class="text-xs text-cocoa-700 mt-1 leading-relaxed">${esc(st.sub)}</p>
                </div>
                ${isActive ? `<span class="mt-2 inline-block text-[11px] font-bold text-saffron-600">● Active now</span>` : ""}
              </div>
            `;
          }).join("")}
        </div>
        <div class="bg-cream-50 border border-cream-300 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div class="text-xs text-cocoa-700 space-y-1">
            <p class="font-semibold text-cocoa-900">Mode: <span class="text-saffron-600">${CONFIG.USE_MOCK ? "GEMINI API (local preview)" : "LIVE AWS + GEMINI API"}</span> · Model: <span class="font-mono">gemini-4-hydrogen</span></p>
            <p>During a recipe run, each box highlights live as the recording moves from Upload → Audio Transcription → Gemini API → Cookbook Save.</p>
          </div>
          <button id="simulateArchPulseBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-cocoa-900 hover:bg-cocoa-800 text-cream-50 text-xs font-semibold shrink-0 transition">
            Trace pipeline flow
          </button>
        </div>
      `;

      document.getElementById("simulateArchPulseBtn").addEventListener("click", () => {
        const seq = ["web", "s3", "transcribe", "bedrock", "dynamodb"];
        seq.forEach((stageId, i) => {
          setTimeout(() => {
            AppState.activeArchStage = stageId;
            renderArchitectureModal();
          }, i * 650);
        });
        setTimeout(() => {
          AppState.activeArchStage = null;
          renderArchitectureModal();
        }, seq.length * 650 + 500);
      });
    }
