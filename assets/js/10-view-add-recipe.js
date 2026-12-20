/* Andaaz Se — frontend script 10 of 14: View B - add a recipe (record, upload, sample)
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       10. VIEW B: ADD A RECIPE (Record / Upload / Sample Recording)
       ========================================================================= */

    function renderAddView() {
      const stage = document.getElementById("mainStage");
      const acc = currentAccount();

      stage.innerHTML = `
        <div class="max-w-2xl mx-auto space-y-6">
          <div class="flex items-center justify-between">
            <div>
              <h1 class="font-serif text-2xl sm:text-3xl font-bold text-cocoa-900">Capture a Family Recipe</h1>
              <p class="text-sm text-cocoa-700 mt-1">Record any dish in Hindi, Hinglish, or English — we'll turn her words into clear steps and flag uncertain amounts.</p>
            </div>
            <button id="backFromAddBtn" type="button" class="min-h-[44px] px-3 rounded-xl text-sm font-semibold text-cocoa-700 hover:bg-cream-200 transition">Back</button>
          </div>

          <div class="rounded-2xl bg-cream-50 border border-cream-300 shadow-sm p-5 sm:p-6 space-y-6">
            <!-- Step 1: Choose Relative -->
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-cocoa-700 mb-2">1. Who is cooking?</label>
              <div id="addRelGrid" class="grid grid-cols-3 sm:grid-cols-7 gap-2">
                ${RELATIVE_ORDER.map(id => {
                  const r = acc.relatives[id];
                  const sel = id === AppState.selectedRelativeId;
                  return `
                    <button type="button" data-pick-rel="${id}"
                      class="pick-rel-btn min-h-[68px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition ${
                        sel ? "bg-saffron-50 border-saffron-500 ring-1 ring-saffron-500" : "bg-white border-cream-300 hover:bg-cream-100"
                      }">
                      <img src="${r.photo}" alt="" class="w-9 h-9 rounded-full object-cover" />
                      <span class="text-xs font-semibold text-cocoa-900">${esc(r.name)}</span>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>

            <!-- Step 2: Record, Upload, or Sample -->
            <div>
              <span class="block text-xs font-bold uppercase tracking-wider text-cocoa-700 mb-2">2. Add the cooking video</span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <!-- Record Video -->
                <label for="recordVideoInput" class="min-h-[112px] p-4 rounded-xl border-2 border-dashed border-cream-300 hover:border-saffron-500 bg-white cursor-pointer flex flex-col items-center justify-center text-center transition">
                  <svg class="w-7 h-7 text-saffron-500 mb-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>
                  </svg>
                  <span class="text-sm font-bold text-cocoa-900">Record video</span>
                  <span class="text-xs text-cocoa-700 mt-0.5">Opens camera on phone or laptop</span>
                  <input id="recordVideoInput" type="file" accept="video/*,audio/*" capture="environment" class="hidden" />
                </label>

                <!-- Upload Video -->
                <label for="uploadVideoInput" class="min-h-[112px] p-4 rounded-xl border-2 border-dashed border-cream-300 hover:border-saffron-500 bg-white cursor-pointer flex flex-col items-center justify-center text-center transition">
                  <svg class="w-7 h-7 text-marigold-600 mb-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span class="text-sm font-bold text-cocoa-900">Upload a video</span>
                  <span class="text-xs text-cocoa-700 mt-0.5">MP4, MOV, or WebM from gallery</span>
                  ${CONFIG.USE_MOCK ? `<span class="text-[11px] text-saffron-700 mt-1">Live AWS transcription required for uploaded videos</span>` : ""}
                  <input id="uploadVideoInput" type="file" accept="video/*,audio/*" class="hidden" />
                </label>
              </div>
              <div id="selectedFileNotice" class="hidden mt-3 p-3 rounded-xl bg-saffron-50 border border-saffron-100 flex items-center justify-between gap-2 text-xs text-cocoa-900">
                <span id="selectedFileName" class="font-semibold truncate"></span>
                <button id="processUploadedBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white font-semibold shrink-0">Turn into recipe</button>
              </div>
              <div id="addErrorBox" class="hidden mt-3 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900"></div>
            </div>

            <!-- Or: Use sample recording -->
            <div class="pt-4 border-t border-cream-200">
              <span class="block text-xs font-bold uppercase tracking-wider text-cocoa-700 mb-2.5">Or try instantly — Use sample recording</span>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button id="sampleGajarBtn" type="button" class="min-h-[64px] p-3.5 rounded-xl bg-marigold-100/70 hover:bg-marigold-100 border border-marigold-400/50 text-left transition">
                  <span class="block text-sm font-bold text-cocoa-900">Gajar ka Halwa (Sweet)</span>
                  <span class="block text-xs text-cocoa-700 mt-0.5 font-hand">“Ghee garam karo, thoda sa…”</span>
                </button>
                <button id="sampleDalBtn" type="button" class="min-h-[64px] p-3.5 rounded-xl bg-cream-200/70 hover:bg-cream-200 border border-cream-300 text-left transition">
                  <span class="block text-sm font-bold text-cocoa-900">Dal Tadka (Savoury)</span>
                  <span class="block text-xs text-cocoa-700 mt-0.5 font-hand">“Paani itna ki do ungli upar rahe…”</span>
                </button>
              </div>

              <!-- Optional custom transcript tester for any dish -->
              <details class="mt-4 rounded-xl border border-cream-300 bg-white p-3">
                <summary class="text-xs font-semibold text-cocoa-800 cursor-pointer min-h-[36px] flex items-center">
                  Test with any custom Hinglish transcript (optional)
                </summary>
                <div class="mt-2.5 space-y-2">
                  <textarea id="customTranscriptInput" rows="4" class="w-full rounded-lg border border-cream-300 p-2.5 text-xs text-cocoa-900" placeholder="0:10 Pehle paani mein adrak aur elaichi ubalo.&#10;0:45 Chai patti daalo, thoda sa, aur rang gehra hone do.&#10;1:30 Doodh aur cheeni apne hisaab se daal kar do ubaal lagao."></textarea>
                  <button id="runCustomTranscriptBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-cocoa-900 hover:bg-cocoa-800 text-white text-xs font-semibold">Extract from this transcript</button>
                </div>
              </details>
            </div>
          </div>
        </div>
      `;

      let pickedFile = null;

      document.getElementById("backFromAddBtn").addEventListener("click", () => {
        AppState.view = "relative";
        renderAll();
      });

      stage.querySelectorAll(".pick-rel-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          AppState.selectedRelativeId = btn.dataset.pickRel;
          renderAddView();
          renderSidebar();
        });
      });

      const handleFilePick = (file) => {
        const errBox = document.getElementById("addErrorBox");
        errBox.classList.add("hidden");
        if (!file) return;
        if (file.size < 100) {
          errBox.textContent = "We couldn't hear that clearly. Try a closer recording.";
          errBox.classList.remove("hidden");
          return;
        }
        pickedFile = file;
        try {
          if (AppState.uploadedVideoUrl) URL.revokeObjectURL(AppState.uploadedVideoUrl);
          AppState.uploadedVideoUrl = URL.createObjectURL(file);
        } catch (e) {}
        document.getElementById("selectedFileName").textContent = `Ready: ${file.name}`;
        document.getElementById("selectedFileNotice").classList.remove("hidden");
      };

      document.getElementById("recordVideoInput").addEventListener("change", e => handleFilePick(e.target.files?.[0]));
      document.getElementById("uploadVideoInput").addEventListener("change", e => handleFilePick(e.target.files?.[0]));

      document.getElementById("processUploadedBtn").addEventListener("click", () => {
        if (!pickedFile) return;
        if (CONFIG.USE_MOCK) {
          const errBox = document.getElementById("addErrorBox");
          errBox.textContent = "This preview cannot transcribe uploaded videos. Connect the live AWS pipeline to process this file, or use a sample recording or custom transcript to try the recipe flow.";
          errBox.classList.remove("hidden");
          return;
        }
        startExtractionPipeline(pickedFile);
      });

      document.getElementById("sampleGajarBtn").addEventListener("click", () => {
        AppState.uploadedVideoUrl = null;
        startExtractionPipeline(
          { name: "gajar-ka-halwa-sample.mp4", type: "video/mp4", isMockSample: true },
          SAMPLE_TRANSCRIPTS.gajar_halwa.segments
        );
      });

      document.getElementById("sampleDalBtn").addEventListener("click", () => {
        AppState.uploadedVideoUrl = null;
        startExtractionPipeline(
          { name: "dal-tadka-sample.mp4", type: "video/mp4", isMockSample: true },
          SAMPLE_TRANSCRIPTS.dal_tadka.segments
        );
      });

      document.getElementById("runCustomTranscriptBtn").addEventListener("click", () => {
        const raw = document.getElementById("customTranscriptInput").value.trim();
        const errBox = document.getElementById("addErrorBox");
        if (!raw || raw.length < 15) {
          errBox.textContent = "We couldn't hear that clearly. Try a closer recording or enter at least one recipe line.";
          errBox.classList.remove("hidden");
          return;
        }
        errBox.classList.add("hidden");
        AppState.uploadedVideoUrl = null;
        startExtractionPipeline(
          { name: "custom-family-clip.mp4", type: "video/mp4", isMockSample: true },
          parseRawTranscriptText(raw)
        );
      });
    }
