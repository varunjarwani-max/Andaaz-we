/* Andaaz Se — frontend script 11 of 14: View C - Dadi loading screen
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       11. VIEW C: FRIENDLY DADI LOADING SCREEN (Illustrated Generic SVG)
       ========================================================================= */

    let captionTimerId = null;
    let pollTimerId = null;

    function stopLoadingTimers() {
      if (captionTimerId) clearInterval(captionTimerId);
      if (pollTimerId) clearTimeout(pollTimerId);
      captionTimerId = null;
      pollTimerId = null;
    }

    function renderLoadingView(relativeName, captions) {
      const stage = document.getElementById("mainStage");
      stage.innerHTML = `
        <div class="max-w-lg mx-auto py-8 sm:py-14 text-center flex flex-col items-center">
          <!-- Cute, original illustrated generic Dadi stirring a kadhai (no specific ingredient shown) -->
          <div class="w-64 h-64 sm:w-72 sm:h-72 relative flex items-center justify-center">
            <svg viewBox="0 0 260 260" class="w-full h-full" role="img" aria-label="${esc(relativeName)} stirring a warm kadhai">
              <!-- Warm kitchen halo -->
              <circle cx="130" cy="134" r="108" fill="#FEF3C7" opacity="0.75"/>
              <circle cx="130" cy="134" r="90" fill="#FDE68A" opacity="0.35"/>

              <!-- Gentle Golden Sparkles -->
              <g class="anim-sparkle-1" fill="#F59E0B">
                <path d="M58 68 L61 76 L69 79 L61 82 L58 90 L55 82 L47 79 L55 76 Z"/>
              </g>
              <g class="anim-sparkle-2" fill="#D95D1E">
                <path d="M204 58 L206 64 L212 66 L206 68 L204 74 L202 68 L196 66 L202 64 Z"/>
              </g>
              <g class="anim-sparkle-1" fill="#FBBF24">
                <circle cx="195" cy="112" r="3.5"/>
                <circle cx="64" cy="126" r="2.8"/>
              </g>

              <!-- Rising Steam Wisps (generic warm steam, no ingredient) -->
              <path class="anim-steam-1" d="M112 152 Q104 134 114 118 Q122 104 112 90" fill="none" stroke="#FFFDF9" stroke-width="4" stroke-linecap="round" opacity="0.9"/>
              <path class="anim-steam-2" d="M132 148 Q140 130 130 114 Q122 100 132 84" fill="none" stroke="#FFFDF9" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>
              <path class="anim-steam-3" d="M150 154 Q158 138 148 122" fill="none" stroke="#FFFDF9" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>

              <!-- Dadi Character (upper body behind kadhai) -->
              <g class="anim-bob">
                <!-- Silver hair bun + tiny marigold flower -->
                <circle cx="152" cy="54" r="14" fill="#E5E7EB"/>
                <circle cx="143" cy="50" r="4.5" fill="#F59E0B"/>
                <circle cx="143" cy="50" r="2" fill="#D95D1E"/>

                <!-- Warm Saffron Shawl & Cream Kurta -->
                <path d="M84 166 C86 122, 174 122, 176 166 Z" fill="#FFF8EB"/>
                <path d="M82 166 C86 126, 122 124, 134 146 C146 124, 174 126, 178 166 Z" fill="#D95D1E"/>
                <path d="M96 134 Q130 152 164 134" fill="none" stroke="#FBBF24" stroke-width="3" stroke-linecap="round"/>

                <!-- Face -->
                <circle cx="130" cy="86" r="28" fill="#E0A97E"/>
                <!-- Silver parted hair -->
                <path d="M102 84 C102 52, 158 52, 158 84 C150 68, 110 68, 102 84 Z" fill="#E5E7EB"/>
                <!-- Red Bindi -->
                <circle cx="130" cy="77" r="2.6" fill="#B91C1C"/>
                <!-- Cute Round Spectacles & Happy Eyes -->
                <circle cx="119" cy="87" r="7.5" fill="#FFFDF9" fill-opacity="0.35" stroke="#5C3A21" stroke-width="2"/>
                <circle cx="141" cy="87" r="7.5" fill="#FFFDF9" fill-opacity="0.35" stroke="#5C3A21" stroke-width="2"/>
                <line x1="126.5" y1="87" x2="133.5" y2="87" stroke="#5C3A21" stroke-width="2"/>
                <path d="M115 87 Q119 83 123 87" fill="none" stroke="#311C0E" stroke-width="2.2" stroke-linecap="round"/>
                <path d="M137 87 Q141 83 145 87" fill="none" stroke="#311C0E" stroke-width="2.2" stroke-linecap="round"/>
                <!-- Warm rosy cheeks & gentle smile -->
                <circle cx="111" cy="95" r="4" fill="#F97316" opacity="0.25"/>
                <circle cx="149" cy="95" r="4" fill="#F97316" opacity="0.25"/>
                <path d="M122 99 Q130 106 138 99" fill="none" stroke="#6B3418" stroke-width="2.2" stroke-linecap="round"/>
              </g>

              <!-- Stirring Arm + Wooden Karchi (Ladle) -->
              <g class="anim-stir">
                <path d="M164 140 Q176 154 156 164" fill="none" stroke="#E0A97E" stroke-width="11" stroke-linecap="round"/>
                <line x1="158" y1="160" x2="124" y2="180" stroke="#8B5A2B" stroke-width="6" stroke-linecap="round"/>
                <circle cx="156" cy="162" r="7" fill="#E0A97E"/>
              </g>

              <!-- Brass / Cast-Iron Kadhai (generic, no specific food drawn) -->
              <ellipse cx="130" cy="176" rx="58" ry="12" fill="#472B17"/>
              <path d="M72 176 C74 218, 186 218, 188 176 Z" fill="#311C0E"/>
              <path d="M84 186 C96 206, 164 206, 176 186" fill="none" stroke="#D97706" stroke-width="2.5" opacity="0.45"/>
              <!-- Kadhai Side Handles -->
              <path d="M72 178 C58 176, 58 190, 75 189" fill="none" stroke="#5C3A21" stroke-width="4.5" stroke-linecap="round"/>
              <path d="M188 178 C202 176, 202 190, 185 189" fill="none" stroke="#5C3A21" stroke-width="4.5" stroke-linecap="round"/>
              <!-- Gentle Stove Glow Underneath -->
              <ellipse cx="130" cy="218" rx="34" ry="5" fill="#F59E0B" opacity="0.55"/>
              <ellipse cx="130" cy="218" rx="18" ry="3" fill="#D95D1E" opacity="0.75"/>
            </svg>
          </div>

          <h2 class="font-serif text-2xl font-bold text-cocoa-900 mt-2">Writing down ${esc(relativeName)}'s recipe…</h2>
          <p id="loadingCaption" class="font-hand text-xl text-saffron-600 mt-2 min-h-[32px]">${esc(captions[0])}</p>
          <p class="text-xs text-cocoa-700/80 mt-4">Turning estimates and kitchen cues into a recipe anyone can cook.</p>
        </div>
      `;

      let idx = 0;
      if (captionTimerId) clearInterval(captionTimerId);
      captionTimerId = setInterval(() => {
        idx = (idx + 1) % captions.length;
        const el = document.getElementById("loadingCaption");
        if (el) el.textContent = captions[idx];
      }, 1700);
    }

    async function startExtractionPipeline(fileObj, mockTranscriptSegments) {
      stopLoadingTimers();
      const relId = AppState.selectedRelativeId;
      const relName = currentAccount().relatives[relId]?.name || "Dadi";
      AppState.view = "loading";

      const genericCaptions = [
        `${relName} is listening carefully…`,
        `Catching every little “thoda sa” and tip…`,
        `Noting the exact moment the aroma changes…`
      ];
      renderLoadingView(relName, genericCaptions);

      try {
        // 1. Presign upload
        AppState.activeArchStage = "s3";
        const { uploadUrl, s3Key, jobId } = await api.getUploadUrl(
          fileObj.name || "recipe.mp4",
          fileObj.type || "video/mp4",
          relId
        );

        // Real browser-to-S3 PUT when not in mock mode
        if (!CONFIG.USE_MOCK && uploadUrl && !uploadUrl.startsWith("mock://") && fileObj instanceof File) {
          await fetch(uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": fileObj.type || "video/mp4" },
            body: fileObj
          });
        }

        // 2. Start Transcribe job
        AppState.activeArchStage = "transcribe";
        await api.startJob(jobId, s3Key, relId, mockTranscriptSegments);

        // 3. Poll GET /jobs/{jobId} (every 3s in real mode; 1.6s in mock for smooth UX)
        const pollInterval = CONFIG.USE_MOCK ? 1600 : 3000;
        const poll = async () => {
          const res = await api.getJob(jobId);
          if (res.status === "FAILED") {
            stopLoadingTimers();
            AppState.activeArchStage = null;
            AppState.view = "add";
            renderAll();
            showToast("We couldn't hear that clearly. Try a closer recording.", "error");
            return;
          }
          if (res.status === "EXTRACTING" && res.recipe) {
            AppState.activeArchStage = "bedrock";
            // Rotate captions from the REAL extracted recipe once known!
            const dishCaptions = (res.recipe.steps || []).slice(0, 3).map(st => {
              const short = st.text.split(".")[0].replace(/^Step \d+:\s*/i, "");
              return `${relName}: ${short.length > 62 ? short.slice(0, 59) + "…" : short}`;
            });
            if (dishCaptions.length) renderLoadingView(relName, dishCaptions);
          }
          if (res.status === "DONE" && res.recipe) {
            AppState.activeArchStage = "dynamodb";
            setTimeout(() => {
              stopLoadingTimers();
              AppState.activeArchStage = null;
              renderBehindTheScenes();
              openRecipe(res.recipe.recipeId);
              showToast(`Saved ${res.recipe.title} to ${relName}'s cookbook!`, "success");
            }, 600);
            return;
          }
          pollTimerId = setTimeout(poll, pollInterval);
        };
        pollTimerId = setTimeout(poll, pollInterval);
      } catch (err) {
        stopLoadingTimers();
        AppState.activeArchStage = null;
        AppState.view = "add";
        renderAll();
        showToast("We couldn't hear that clearly. Try a closer recording.", "error");
      }
    }
