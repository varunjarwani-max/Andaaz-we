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
                <label id="uploadDropZone" for="uploadVideoInput" class="min-h-[116px] p-4 rounded-xl border-2 border-dashed border-cream-300 hover:border-saffron-500 bg-white cursor-pointer flex flex-col items-center justify-center text-center transition">
                  <svg class="w-7 h-7 text-marigold-600 mb-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span class="text-sm font-bold text-cocoa-900">Upload a video or audio</span>
                  <span class="text-xs text-cocoa-700 mt-0.5">Any dish · MP4, MOV, WebM, MP3 (max 25 MB)</span>
                  <input id="uploadVideoInput" type="file" accept="video/*,audio/*" class="hidden" />
                </label>
              </div>
              <div id="selectedFileNotice" class="hidden mt-3 p-3.5 rounded-xl bg-saffron-50 border border-saffron-200 flex flex-wrap items-center justify-between gap-3 text-xs text-cocoa-900">
                <div class="min-w-0 flex-1">
                  <span id="selectedFileName" class="block font-semibold truncate"></span>
                  <span id="selectedFileMeta" class="block text-[11px] text-cocoa-700 mt-0.5"></span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <button id="clearSelectedFileBtn" type="button" class="min-h-[44px] px-3 rounded-xl border border-cream-300 bg-white hover:bg-cream-100 text-cocoa-700 font-semibold">Remove</button>
                  <button id="processUploadedBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white font-semibold">Analyze &amp; write recipe</button>
                </div>
              </div>
              <div id="addErrorBox" role="alert" class="hidden mt-3 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900"></div>
            </div>

            <!-- Or: Paste any transcript -->
            <div class="pt-4 border-t border-cream-200 space-y-4">
              <div>
                <label for="customTranscriptInput" class="block text-xs font-bold uppercase tracking-wider text-cocoa-700 mb-1.5">Or paste any Hinglish / English transcript</label>
                <p class="text-xs text-cocoa-700 mb-2">Works for any dish — stated amounts are detected automatically, and questions are asked only for missing or vague amounts.</p>
                <textarea id="customTranscriptInput" rows="4" class="w-full rounded-xl border border-cream-300 bg-white p-3 text-xs sm:text-sm text-cocoa-900" placeholder="0:05 250 g paneer cubes lo aur 150 g matar dho kar rakho.&#10;0:30 2 tbsp tel garam karke jeera chatkao, 2 tamatar ki puree daalo.&#10;1:20 Thoda sa paani aur namak swaad anusaar daal kar 8 minute paka lo.">${esc(AppState.draftTranscript || "")}</textarea>
                <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] text-cocoa-700/80">Tip: include optional timestamps like <code class="px-1 bg-cream-200 rounded">0:30</code></span>
                  <button id="runCustomTranscriptBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-cocoa-900 hover:bg-cocoa-800 text-white text-xs sm:text-sm font-semibold transition">Extract from transcript</button>
                </div>
              </div>

              <!-- Optional sample recordings -->
              <div class="pt-3 border-t border-cream-200">
                <span class="block text-xs font-bold uppercase tracking-wider text-cocoa-700 mb-2">Or preview with a quick sample recording</span>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button id="sampleGajarBtn" type="button" class="min-h-[60px] p-3 rounded-xl bg-marigold-100/70 hover:bg-marigold-100 border border-marigold-400/50 text-left transition">
                    <span class="block text-sm font-bold text-cocoa-900">Gajar ka Halwa (Sweet sample)</span>
                    <span class="block text-xs text-cocoa-700 mt-0.5 font-hand">“Ghee garam karo, thoda sa…”</span>
                  </button>
                  <button id="sampleDalBtn" type="button" class="min-h-[60px] p-3 rounded-xl bg-cream-200/70 hover:bg-cream-200 border border-cream-300 text-left transition">
                    <span class="block text-sm font-bold text-cocoa-900">Dal Tadka (Savoury sample)</span>
                    <span class="block text-xs text-cocoa-700 mt-0.5 font-hand">“Paani itna ki do ungli upar rahe…”</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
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

      const showAddError = (msg) => {
        const errBox = document.getElementById("addErrorBox");
        if (!errBox) return;
        errBox.textContent = msg;
        errBox.classList.remove("hidden");
      };

      const clearAddError = () => {
        const errBox = document.getElementById("addErrorBox");
        if (errBox) errBox.classList.add("hidden");
      };

      const formatSize = (bytes) => {
        if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
      };

      const probeMediaDuration = (url, isAudio) => {
        try {
          const el = document.createElement(isAudio ? "audio" : "video");
          el.preload = "metadata";
          el.src = url;
          el.onloadedmetadata = () => {
            const metaEl = document.getElementById("selectedFileMeta");
            if (metaEl && Number.isFinite(el.duration) && el.duration > 0 && pickedFile) {
              metaEl.textContent = `${pickedFile.type || (isAudio ? "audio" : "video")} · ${formatSize(pickedFile.size)} · ${fmtTime(el.duration)}`;
            }
          };
        } catch (e) {}
      };

      const handleFilePick = (file) => {
        clearAddError();
        if (!file) return;
        if (file.size < 100) {
          showAddError("That file appears empty. Please pick a real video or audio recording.");
          return;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          showAddError(`This clip is ${formatSize(file.size)}. Please upload or record a shorter clip under 25 MB.`);
          return;
        }
        pickedFile = file;
        let objUrl = null;
        try {
          if (AppState.uploadedVideoUrl && AppState.uploadedVideoRecipeId === null) {
            URL.revokeObjectURL(AppState.uploadedVideoUrl);
          }
          objUrl = URL.createObjectURL(file);
          AppState.uploadedVideoUrl = objUrl;
          AppState.uploadedVideoRecipeId = null;
        } catch (e) {}
        document.getElementById("selectedFileName").textContent = `Ready: ${file.name}`;
        document.getElementById("selectedFileMeta").textContent = `${file.type || "media"} · ${formatSize(file.size)}`;
        document.getElementById("selectedFileNotice").classList.remove("hidden");
        if (objUrl) probeMediaDuration(objUrl, String(file.type || "").startsWith("audio/"));
      };

      document.getElementById("clearSelectedFileBtn").addEventListener("click", () => {
        pickedFile = null;
        document.getElementById("uploadVideoInput").value = "";
        document.getElementById("recordVideoInput").value = "";
        document.getElementById("selectedFileNotice").classList.add("hidden");
        clearAddError();
      });

      document.getElementById("recordVideoInput").addEventListener("change", e => handleFilePick(e.target.files?.[0]));
      document.getElementById("uploadVideoInput").addEventListener("change", e => handleFilePick(e.target.files?.[0]));

      // Drag and drop on the upload zone
      const dropZone = document.getElementById("uploadDropZone");
      ["dragenter", "dragover"].forEach(evt => {
        dropZone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropZone.classList.add("border-saffron-500", "bg-saffron-50");
        });
      });
      ["dragleave", "drop"].forEach(evt => {
        dropZone.addEventListener(evt, (e) => {
          e.preventDefault();
          dropZone.classList.remove("border-saffron-500", "bg-saffron-50");
        });
      });
      dropZone.addEventListener("drop", (e) => {
        const file = e.dataTransfer?.files?.[0];
        if (file) handleFilePick(file);
      });

      document.getElementById("processUploadedBtn").addEventListener("click", () => {
        if (!pickedFile) return;
        clearAddError();
        if (!CONFIG.USE_MOCK) {
          startExtractionPipeline(pickedFile);
          return;
        }
        startGeminiVideoPipeline(pickedFile);
      });

      document.getElementById("sampleGajarBtn").addEventListener("click", () => {
        AppState.uploadedVideoUrl = null;
        AppState.uploadedVideoRecipeId = null;
        startExtractionPipeline(
          { name: "gajar-ka-halwa-sample.mp4", type: "video/mp4", isMockSample: true },
          SAMPLE_TRANSCRIPTS.gajar_halwa.segments
        );
      });

      document.getElementById("sampleDalBtn").addEventListener("click", () => {
        AppState.uploadedVideoUrl = null;
        AppState.uploadedVideoRecipeId = null;
        startExtractionPipeline(
          { name: "dal-tadka-sample.mp4", type: "video/mp4", isMockSample: true },
          SAMPLE_TRANSCRIPTS.dal_tadka.segments
        );
      });

      const transcriptEl = document.getElementById("customTranscriptInput");
      transcriptEl.addEventListener("input", () => {
        AppState.draftTranscript = transcriptEl.value;
      });

      document.getElementById("runCustomTranscriptBtn").addEventListener("click", () => {
        const raw = transcriptEl.value.trim();
        AppState.draftTranscript = transcriptEl.value;
        if (!raw || raw.length < 15) {
          showAddError("Please paste at least one clear cooking line (15+ characters) so we can extract the recipe.");
          return;
        }
        clearAddError();
        AppState.uploadedVideoUrl = null;
        AppState.uploadedVideoRecipeId = null;
        startGeminiTranscriptPipeline(raw);
      });
    }
