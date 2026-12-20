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

    /* ---- Dadi rig: one layered SVG; every animated group carries an invisible
       pivot rect centred on its joint, so CSS can use fill-box + 50% 50%. ---- */
    let dadiSvgSeq = 0;
    const DADI_MOODS = ["listening", "stirring", "tasting", "ready"];
    const dadiPivot = (x, y, r) => `<path d="M${x - r} ${y - r}h${2 * r}v${2 * r}" fill="none"/>`;

    function makeDadiSvg({ mood = "stirring", size = 260, still = false, variant = "scene", label = "Dadi stirring a warm kadhai" } = {}) {
      const u = `dadi${++dadiSvgSeq}`;
      const skin = "#C98E64", saree = "#D95D1E", gold = "#F59E0B", ink = "#3A2212", silver = "#E5E7EB", wood = "#8B5A2B", sleeve = "#B8481A";
      const viewBox = variant === "logo" ? "96 32 68 68" : "0 0 260 260";
      const a11y = label ? `role="img" aria-label="${esc(label)}"` : `aria-hidden="true" focusable="false"`;
      const flakes = [[30,34,1.6,5,-1],[44,50,1.2,6,-3],[58,30,1.8,4.5,-2],[72,46,1.3,5.5,-4],[80,62,1.5,6.5,-1.5],[36,70,1.4,5,-2.5],[52,80,1.7,4.8,-.5],[66,88,1.2,6,-3.5],[26,58,1.1,5.2,-4.5],[76,32,1.4,5.8,-2.2],[48,64,1,6.2,-1.2],[62,72,1.3,5,-3.2]];
      const star = ([x, y]) => `<path d="M${x} ${y - 5}l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6z"/>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size}" height="${size}" class="dadi m-${DADI_MOODS.includes(mood) ? mood : "stirring"}${still ? " still" : ""}" ${a11y}>
<defs><clipPath id="${u}w"><rect x="22" y="26" width="64" height="70" rx="5"/></clipPath><clipPath id="${u}g"><circle cx="119" cy="87" r="7.5"/><circle cx="141" cy="87" r="7.5"/></clipPath></defs>
<circle cx="132" cy="132" r="110" fill="#FEF3C7"/>
<circle class="d-warm" cx="130" cy="160" r="84" fill="#FDE68A" opacity=".5"/>
<rect x="18" y="22" width="72" height="78" rx="8" fill="${wood}"/><rect x="22" y="26" width="64" height="70" rx="5" fill="#DCEAF5"/>
<g class="d-snow" clip-path="url(#${u}w)" fill="#fff">${flakes.map(([x, y, r, t, d]) => `<circle cx="${x}" cy="${y}" r="${r}" style="--t:${t}s;--d:${d}s"/>`).join("")}</g>
<path d="M54 26v70M22 61h64" stroke="${wood}" stroke-width="3"/>
<path d="M88 34L150 110L128 150L86 96Z" fill="#DCEAF5" opacity=".28"/>
<g class="d-body">${dadiPivot(130, 178, 150)}
<rect x="121" y="104" width="18" height="22" rx="7" fill="${skin}"/>
<path d="M80 180C82 128 178 128 180 180Z" fill="${saree}"/>
<path d="M110 128Q130 144 150 128" fill="none" stroke="#FBBF24" stroke-width="3" stroke-linecap="round"/>
<g class="d-dup">${dadiPivot(152, 124, 70)}<path d="M150 124C168 130 180 154 174 180L162 180C166 156 160 138 146 130Z" fill="${gold}" opacity=".9"/></g>
<g class="d-larm">${dadiPivot(96, 136, 52)}<path d="M96 136Q86 156 102 168" fill="none" stroke="${sleeve}" stroke-width="13" stroke-linecap="round"/><g class="d-spoon" opacity="0"><path d="M102 168L105 182" stroke="${wood}" stroke-width="3" stroke-linecap="round"/><ellipse cx="105.5" cy="184" rx="3.6" ry="2.4" fill="${wood}"/></g><circle cx="102" cy="168" r="7" fill="${skin}"/></g>
<g class="d-head">${dadiPivot(130, 116, 82)}
<circle cx="150" cy="52" r="14" fill="${silver}"/>
<g class="d-flower">${dadiPivot(144, 48, 12)}<circle cx="141" cy="54" r="5" fill="${gold}"/><circle cx="141" cy="54" r="2" fill="${saree}"/></g>
<circle cx="102" cy="90" r="5" fill="${skin}"/><circle cx="158" cy="90" r="5" fill="${skin}"/>
<g class="d-ering">${dadiPivot(102, 94, 7)}<circle cx="102" cy="99" r="2.6" fill="${gold}"/></g>
<g class="d-ering">${dadiPivot(158, 94, 7)}<circle cx="158" cy="99" r="2.6" fill="${gold}"/></g>
<circle cx="130" cy="86" r="28" fill="${skin}"/>
<ellipse class="d-fglow" cx="130" cy="104" rx="22" ry="10" fill="${gold}" opacity=".12"/>
<path d="M102 84C102 52 158 52 158 84C150 68 110 68 102 84Z" fill="${silver}"/>
<circle cx="130" cy="75" r="2.6" fill="#B91C1C"/>
<g class="d-brows">${dadiPivot(130, 78, 18)}<path d="M113 79Q119 76 125 78.5M135 78.5Q141 76 147 79" fill="none" stroke="#9CA3AF" stroke-width="2" stroke-linecap="round"/></g>
<g class="d-open" fill="${ink}"><ellipse cx="119" cy="88" rx="2.2" ry="2.7"/><ellipse cx="141" cy="88" rx="2.2" ry="2.7"/></g>
<path class="d-closed" opacity="0" d="M115 89Q119 85 123 89M137 89Q141 85 145 89" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>
<g class="d-lid" opacity="0" fill="${skin}"><rect x="115" y="84" width="8" height="8" rx="3"/><rect x="137" y="84" width="8" height="8" rx="3"/></g>
<g fill="#fff" fill-opacity=".3" stroke="#5C3A21" stroke-width="2"><circle cx="119" cy="87" r="7.5"/><circle cx="141" cy="87" r="7.5"/></g>
<path d="M126.5 87h7" stroke="#5C3A21" stroke-width="2"/>
<g clip-path="url(#${u}g)"><path class="d-glint" d="M106 76h4l-8 24h-4z" fill="#fff" opacity="0"/></g>
<g class="d-cheek" fill="#F97316" opacity=".25"><circle cx="110" cy="96" r="4.5"/><circle cx="150" cy="96" r="4.5"/></g>
<path class="d-smile" d="M122 100Q130 107 138 100" fill="none" stroke="#6B3418" stroke-width="2.2" stroke-linecap="round"/>
<ellipse class="d-mo" cx="130" cy="102" rx="3" ry="2.4" fill="#6B3418" opacity="0"/>
</g></g>
<g fill="none" stroke="#FFFDF9" stroke-linecap="round" stroke-width="3">${[106, 122, 138, 154].map((x, i) => `<path class="d-steam" style="--d:${-i * .65}s" d="M${x} 166q-5-8 0-15q5-7 0-14" opacity=".3"/>`).join("")}</g>
<ellipse cx="130" cy="176" rx="58" ry="12" fill="#472B17"/>
<ellipse class="d-rim" cx="130" cy="176" rx="58" ry="12" fill="none" stroke="${gold}" stroke-width="2.5" opacity=".35"/>
<g class="d-rx"><g class="d-ry"><g fill="none" stroke="#D97706" stroke-width="1.4"><ellipse class="d-ring" cx="124" cy="179" rx="8" ry="2.6"/><ellipse class="d-ring d-ring2" cx="124" cy="179" rx="8" ry="2.6"/></g></g></g>
<g class="d-arm">${dadiPivot(164, 136, 62)}<path d="M164 136L176 156" stroke="${sleeve}" stroke-width="13" stroke-linecap="round"/>
<g class="d-fore">${dadiPivot(176, 156, 66)}<path d="M176 156L154 166" stroke="${skin}" stroke-width="10" stroke-linecap="round"/><path d="M120 188L154 166" stroke="${wood}" stroke-width="5" stroke-linecap="round"/><ellipse cx="119" cy="189" rx="7" ry="3.4" fill="#6B3E1F"/>
<g class="d-bang">${dadiPivot(165, 161, 8)}<path d="M161 156l3 9M165.5 154.5l3 9" stroke="${gold}" stroke-width="2.6" stroke-linecap="round"/></g><circle cx="154" cy="166" r="7" fill="${skin}"/></g></g>
<path d="M72 176A58 12 0 0 0 188 176C186 218 74 218 72 176Z" fill="#311C0E"/>
<path d="M84 188C98 206 162 206 176 188" fill="none" stroke="#D97706" stroke-width="2.5" opacity=".45"/>
<path d="M72 178C58 176 58 190 75 189M188 178C202 176 202 190 185 189" fill="none" stroke="#5C3A21" stroke-width="4.5" stroke-linecap="round"/>
<g class="d-plid" opacity="0">${dadiPivot(122, 170, 46)}<ellipse cx="122" cy="172" rx="44" ry="8" fill="#6B4A2E"/><path d="M122 162v8" stroke="#311C0E" stroke-width="3"/><circle cx="122" cy="161" r="4" fill="#311C0E"/></g>
<g class="d-burst" opacity="0" fill="#FBBF24">${dadiPivot(122, 146, 40)}${[[122,114],[148,130],[152,154],[96,130],[92,154],[136,116],[108,116]].map(star).join("")}</g>
${[[100, 150, 0, -8], [160, 146, -1.2, 8], [118, 140, -2.1, -6], [146, 156, -.6, 6]].map(([x, y, d, dx], i) => i % 2
  ? `<ellipse class="d-spark" style="--d:${d}s;--x:${dx}px" cx="${x}" cy="${y}" rx="2.6" ry="1.4" fill="${gold}" opacity="0"/>`
  : `<circle class="d-spark" style="--d:${d}s;--x:${dx}px" cx="${x}" cy="${y}" r="1.6" fill="#FBBF24" opacity="0"/>`).join("")}
<ellipse class="d-glow" cx="130" cy="220" rx="40" ry="7" fill="${gold}" opacity=".35"/>
<path class="d-fo" d="M106 222q4-14 9-4q3-15 10-3q5-16 10 0q4-13 9 1q5-10 8 6z" fill="${saree}"/>
<path class="d-fi" d="M114 222q4-9 7-2q3-11 9-1q4-10 8 1q3-7 6 2z" fill="#FBBF24"/>
<rect x="92" y="222" width="76" height="6" rx="3" fill="#472B17"/>
</svg>`.replace(/\n/g, "");
    }

    function setDadiMood(mood) {
      const avatar = document.querySelector("#dadiStage .family-avatar-loading");
      if (!avatar || !DADI_MOODS.includes(mood)) return;
      const expression = mood === "tasting" ? "taste" : (mood === "stirring" ? "stir" : "smile");
      avatar.src = makeAvatarSvg(avatar.dataset.relativeId, expression);
      avatar.dataset.mood = mood;
    }

    /* ---- Stage tracker: driven by the real pipeline stage, no fake percentages ---- */
    const LOADER_STEPS = ["Uploading", "Listening", "Writing it down", "Saving"];
    const LOADER_STAGE_MAP = {
      s3:           { step: 0, mood: "listening" },
      transcribe:   { step: 1, mood: "listening" },
      transcribing: { step: 1, mood: "stirring" },
      bedrock:      { step: 2, mood: "tasting" },
      dynamodb:     { step: 3, mood: "ready" }
    };

    function setLoaderStage(key) {
      const conf = LOADER_STAGE_MAP[key];
      if (!conf) return;
      setDadiMood(conf.mood);
      document.querySelectorAll("#loaderTrack .d-step").forEach((li, i) => {
        const state = i < conf.step ? "done" : (i === conf.step ? "active" : "todo");
        li.dataset.state = state;
        if (state === "active") li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
      const live = document.getElementById("loaderStageLive");
      if (live) live.textContent = `Step ${conf.step + 1} of ${LOADER_STEPS.length}: ${LOADER_STEPS[conf.step]}`;
    }

    function setLoadingCaptions(captions) {
      let idx = 0;
      const first = document.getElementById("loadingCaption");
      if (first) first.textContent = captions[0];
      if (captionTimerId) clearInterval(captionTimerId);
      captionTimerId = setInterval(() => {
        idx = (idx + 1) % captions.length;
        const el = document.getElementById("loadingCaption");
        if (el) el.textContent = captions[idx];
      }, 1700);
    }

    function renderLoadingView(relativeName, captions) {
      const stage = document.getElementById("mainStage");
      stage.innerHTML = `
        <div class="max-w-lg mx-auto py-8 sm:py-12 text-center flex flex-col items-center">
          <div id="dadiStage" class="family-avatar-stage w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-marigold-100 border-4 border-white shadow-lg p-4" aria-hidden="true">
            <img class="family-avatar-loading" data-relative-id="${esc(AppState.selectedRelativeId)}" data-mood="listening" src="${makeAvatarSvg(AppState.selectedRelativeId, "stir")}" alt="" />
          </div>

          <h2 class="font-serif text-2xl font-bold text-cocoa-900 mt-2">Writing down ${esc(relativeName)}'s recipe…</h2>
          <p id="loadingCaption" class="font-hand text-xl text-saffron-600 mt-2 min-h-[32px]">${esc(captions[0])}</p>

          <ol id="loaderTrack" class="d-track" aria-label="Recipe progress">
            ${LOADER_STEPS.map((label, i) => `
              <li class="d-step" data-state="${i === 0 ? "active" : "todo"}"${i === 0 ? ` aria-current="step"` : ""}>
                <span class="d-dot" aria-hidden="true"></span>
                <span>${esc(label)}</span>
              </li>
            `).join("")}
          </ol>
          <p id="loaderStageLive" class="sr-only" role="status">Step 1 of ${LOADER_STEPS.length}: ${LOADER_STEPS[0]}</p>
          <p class="text-xs text-cocoa-700/80 mt-4">Turning estimates and kitchen cues into a recipe anyone can cook.</p>
        </div>
      `;
      setLoadingCaptions(captions);
    }

    const loaderSleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    function failPipeline(err) {
      stopLoadingTimers();
      AppState.activeArchStage = null;
      AppState.view = "add";
      renderAll();
      const message = err && err.detail
        ? err.detail
        : (err && err.step ? describeApiError(err) : "Could not analyze this recipe. Please try again.");
      setTimeout(() => {
        const errBox = document.getElementById("addErrorBox");
        if (errBox) {
          errBox.textContent = message;
          errBox.classList.remove("hidden");
        }
      }, 0);
      if (!err || !err.toasted) {
        showToast(message, "error");
      }
    }

    async function completeGeminiRun(result, relName, bindVideoUrl = false) {
      const normalized = normalizeRecipe(result.recipe);
      setLoaderStage("dynamodb");
      await api.saveRecipe(normalized, result.behindTheScenes || null);
      if (bindVideoUrl && AppState.uploadedVideoUrl) {
        AppState.uploadedVideoRecipeId = normalized.recipeId;
      } else {
        AppState.uploadedVideoRecipeId = null;
      }
      AppState.draftTranscript = "";
      pollTimerId = setTimeout(async () => {
        stopLoadingTimers();
        AppState.activeArchStage = null;
        renderBehindTheScenes();
        await openRecipe(normalized.recipeId);
        playPetalBurst();
        showToast(`Saved ${normalized.title} to ${relName}'s cookbook!`, "success");
      }, 900);
    }

    async function startGeminiVideoPipeline(fileObj) {
      stopLoadingTimers();
      const relId = AppState.selectedRelativeId;
      const relName = currentAccount().relatives[relId]?.name || "Dadi";
      AppState.view = "loading";

      const captions = [
        `Streaming ${fileObj.name || "your clip"} to Gemini…`,
        `Listening closely to ${relName}'s audio track & building timestamps…`,
        `Watching visible amounts, spoons, and cooking cues…`,
        `Detecting which ratios are already stated so we only ask what's missing…`
      ];
      renderLoadingView(relName, captions);
      setLoaderStage("s3");

      const stageAdvance1 = setTimeout(() => {
        if (AppState.view === "loading") setLoaderStage("transcribing");
      }, 900);
      const stageAdvance2 = setTimeout(() => {
        if (AppState.view === "loading") setLoaderStage("bedrock");
      }, 3600);

      try {
        const result = await api.analyzeVideo(fileObj, relId);
        clearTimeout(stageAdvance1);
        clearTimeout(stageAdvance2);
        if (AppState.view !== "loading") return;
        await completeGeminiRun(result, relName, true);
      } catch (err) {
        clearTimeout(stageAdvance1);
        clearTimeout(stageAdvance2);
        if (AppState.view === "loading") failPipeline(err);
      }
    }

    async function startGeminiTranscriptPipeline(rawText) {
      stopLoadingTimers();
      const relId = AppState.selectedRelativeId;
      const relName = currentAccount().relatives[relId]?.name || "Dadi";
      AppState.view = "loading";

      const captions = [
        `Reading ${relName}'s transcript carefully…`,
        `Extracting exact dish, ingredients, and stated amounts…`,
        `Flagging only genuinely missing or vague measurements…`
      ];
      renderLoadingView(relName, captions);
      setLoaderStage("transcribing");

      const stageAdvance = setTimeout(() => {
        if (AppState.view === "loading") setLoaderStage("bedrock");
      }, 1000);

      try {
        const result = await api.analyzeTranscript(rawText, relId, "custom-transcript.txt");
        clearTimeout(stageAdvance);
        if (AppState.view !== "loading") return;
        await completeGeminiRun(result, relName, false);
      } catch (err) {
        clearTimeout(stageAdvance);
        if (AppState.view === "loading") failPipeline(err);
      }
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

      const enterStage = (archStage, loaderKey) => {
        AppState.activeArchStage = archStage;
        setLoaderStage(loaderKey);
      };
      const clientTimings = {};
      let runS3Key = null;
      let sawExtracting = false;

      try {
        // 1. Presign + upload
        enterStage("s3", "s3");
        const { uploadUrl, s3Key, jobId } = await api.getUploadUrl(
          fileObj.name || "recipe.mp4",
          fileObj.type || "video/mp4",
          relId
        );
        runS3Key = s3Key;

        if (!CONFIG.USE_MOCK && uploadUrl && !uploadUrl.startsWith("mock://") && fileObj instanceof File) {
          const t0 = performance.now();
          let putRes;
          try {
            putRes = await fetch(uploadUrl, {
              method: "PUT",
              headers: { "Content-Type": fileObj.type || "video/mp4" },
              body: fileObj
            });
          } catch (netErr) {
            setOfflineChip(true);
            throw new ApiError("Video upload to S3", 0, "network");
          }
          if (!putRes.ok) {
            setOfflineChip(true);
            throw new ApiError("Video upload to S3", putRes.status);
          }
          clientTimings.uploadMs = Math.round(performance.now() - t0);
        } else if (CONFIG.USE_MOCK) {
          await loaderSleep(700);
        }

        // 2. Start Transcribe job
        enterStage("transcribe", "transcribe");
        await api.startJob(jobId, s3Key, relId, mockTranscriptSegments);

        // 3. Poll GET /jobs/{jobId} (every 3s in real mode; 1.6s in mock so each mood is visible)
        const pollInterval = CONFIG.USE_MOCK ? 1600 : 3000;
        const poll = async () => {
          let res;
          try {
            res = await api.getJob(jobId);
          } catch (err) {
            if (AppState.view === "loading") failPipeline(err);
            return;
          }
          if (AppState.view !== "loading") return;

          if (res.status === "FAILED") {
            failPipeline(new ApiError("Transcription job", 0, res.error || "the job reported FAILED"));
            return;
          }
          if (res.status === "TRANSCRIBING" || res.status === "UPLOADED") {
            enterStage("transcribe", "transcribing");
          }
          if (res.status === "EXTRACTING") {
            sawExtracting = true;
            enterStage("bedrock", "bedrock");
            if (res.recipe) {
              const dishCaptions = (res.recipe.steps || []).slice(0, 3).map(st => {
                const short = st.text.split(".")[0].replace(/^Step \d+:\s*/i, "");
                return `${relName}: ${short.length > 62 ? short.slice(0, 59) + "…" : short}`;
              });
              if (dishCaptions.length) setLoadingCaptions(dishCaptions);
            }
          }
          if (res.status === "DONE" && res.recipe) {
            if (!sawExtracting) {
              // The real backend runs Gemini API inside the status call, so show that stage briefly.
              enterStage("bedrock", "bedrock");
              await loaderSleep(900);
              if (AppState.view !== "loading") return;
            }
            enterStage("dynamodb", "dynamodb");
            if (!CONFIG.USE_MOCK) {
              const bts = res.behindTheScenes || {};
              AppState.liveBts = {
                recipeTitle: res.recipe.title,
                s3Key: bts.s3Key || runS3Key,
                transcript: bts.transcript || [],
                vagueSpots: bts.vagueSpots || [],
                modelId: bts.modelId || "",
                timings: { ...(bts.timings || {}), ...clientTimings }
              };
            }
            pollTimerId = setTimeout(async () => {
              stopLoadingTimers();
              AppState.activeArchStage = null;
              renderBehindTheScenes();
              await openRecipe(res.recipe.recipeId);
              playPetalBurst();
              showToast(`Saved ${res.recipe.title} to ${relName}'s cookbook!`, "success");
            }, 1400);
            return;
          }
          pollTimerId = setTimeout(poll, pollInterval);
        };
        pollTimerId = setTimeout(poll, pollInterval);
      } catch (err) {
        failPipeline(err);
      }
    }
