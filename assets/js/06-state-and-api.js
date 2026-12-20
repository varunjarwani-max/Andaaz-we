/* Andaaz Se — frontend script 06 of 14: Local state, mock persistence and API client
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       6. LOCAL STATE & MOCK PERSISTENCE + API CLIENT
       ========================================================================= */

    const STORAGE_KEY = "andaaz_se_state_v1";
    let DB = (() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.priya && parsed.rohan) return parsed;
        }
      } catch (e) {}
      return buildSeedAccounts();
    })();

    function persistDB() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
      } catch (e) {}
    }

    const mockJobs = {}; // In-memory mock job tracker

    const AppState = {
      accountId: "priya",
      selectedRelativeId: "dadi",
      view: "relative", // "relative" | "add" | "loading" | "recipe"
      activeRecipeId: null,
      recipeViewMode: "first-timer", // "first-timer" | "words"
      scaleMode: "base", // "base" | "yield"
      scaleValue: 1000,
      uploadedVideoUrl: null,
      activeStepHighlight: null,
      offlineMode: false,
      activeArchStage: null, // "web" | "s3" | "transcribe" | "bedrock" | "dynamodb"
      btsOpen: false,
      activeTimers: {} // stepN -> { remaining, intervalId, running }
    };

    function currentAccount() {
      return DB[AppState.accountId];
    }

    function setOfflineChip(show) {
      AppState.offlineMode = show;
      const chip = document.getElementById("offlineChip");
      if (!chip) return;
      chip.classList.toggle("hidden", !show);
      chip.classList.toggle("inline-flex", show);
    }

    async function callApi(method, path, body = null, timeoutMs = 12000) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const headers = { "Content-Type": "application/json" };
        const token = await CONFIG.getAuthToken();
        if (token) headers["Authorization"] = `Bearer ${token}`;
        const res = await fetch(`${CONFIG.API_BASE}${path}`, {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setOfflineChip(false);
        return await res.json();
      } catch (err) {
        clearTimeout(timer);
        setOfflineChip(true);
        throw err;
      }
    }

    // Unified API object — UI calls ONLY these methods
    const api = {
      async getUploadUrl(filename, contentType, relativeId) {
        if (!CONFIG.USE_MOCK) {
          try {
            return await callApi("POST", "/uploads/presign", { filename, contentType, relativeId });
          } catch (e) {}
        }
        const jobId = "job_" + Date.now().toString(36);
        const ext = (filename.split(".").pop() || "mp4").toLowerCase();
        return {
          uploadUrl: "mock://s3-presigned-put",
          s3Key: `uploads/${AppState.accountId}/${jobId}.${ext}`,
          jobId
        };
      },

      async startJob(jobId, s3Key, relativeId, mockTranscriptPayload = null) {
        if (!CONFIG.USE_MOCK) {
          try {
            return await callApi("POST", "/jobs", { jobId, s3Key, relativeId });
          } catch (e) {}
        }
        const segments = mockTranscriptPayload || SAMPLE_TRANSCRIPTS.gajar_halwa.segments;
        mockJobs[jobId] = {
          jobId,
          s3Key,
          relativeId,
          pollCount: 0,
          extracted: mockExtract(segments, relativeId, s3Key)
        };
        return { jobId, status: "UPLOADED" };
      },

      async getJob(jobId) {
        if (!CONFIG.USE_MOCK) {
          try {
            const res = await callApi("GET", `/jobs/${encodeURIComponent(jobId)}`);
            if (res && res.recipe) res.recipe = normalizeRecipe(res.recipe);
            return res;
          } catch (e) {}
        }
        const job = mockJobs[jobId];
        if (!job) return { status: "FAILED", error: "Job not found" };
        job.pollCount += 1;
        if (job.pollCount === 1) {
          return { status: "TRANSCRIBING", recipe: null, behindTheScenes: null };
        }
        if (job.pollCount === 2) {
          return { status: "EXTRACTING", recipe: job.extracted.recipe, behindTheScenes: null };
        }
        // Save to mock DynamoDB (account-scoped)
        const acc = currentAccount();
        const exists = acc.recipes.some(r => r.recipeId === job.extracted.recipe.recipeId);
        if (!exists) {
          acc.recipes.unshift(job.extracted.recipe);
        }
        acc.lastBts = {
          recipeTitle: job.extracted.recipe.title,
          s3Key: job.s3Key,
          ...job.extracted.behindTheScenes
        };
        persistDB();
        return {
          status: "DONE",
          recipe: job.extracted.recipe,
          behindTheScenes: job.extracted.behindTheScenes
        };
      },

      async listRelatives() {
        if (!CONFIG.USE_MOCK) {
          try {
            const list = await callApi("GET", "/relatives");
            if (Array.isArray(list)) {
              return list.map(r => {
                const meta = RELATIVE_META[r.relativeId] || {};
                return {
                  relativeId: r.relativeId,
                  name: (r.name && r.name.trim()) ? r.name : (meta.name || r.relativeId),
                  quote: (r.quote && r.quote.trim()) ? r.quote : (meta.defaultQuote || ""),
                  photo: (r.photo && r.photo.trim()) ? r.photo : makeAvatarSvg(r.relativeId),
                  recipeCount: Number(r.recipeCount) || 0
                };
              });
            }
          } catch (e) {}
        }
        const acc = currentAccount();
        return RELATIVE_ORDER.map(id => {
          const r = acc.relatives[id];
          const count = acc.recipes.filter(rec => rec.relativeId === id).length;
          return { ...r, recipeCount: count };
        });
      },

      async listRecipes(relativeId) {
        if (!CONFIG.USE_MOCK) {
          try {
            return await callApi("GET", `/relatives/${encodeURIComponent(relativeId)}/recipes`);
          } catch (e) {}
        }
        return currentAccount().recipes.filter(r => r.relativeId === relativeId);
      },

      async getRecipe(recipeId) {
        if (!CONFIG.USE_MOCK) {
          try {
            const rec = await callApi("GET", `/recipes/${encodeURIComponent(recipeId)}`);
            return rec ? normalizeRecipe(rec) : null;
          } catch (e) {}
        }
        return currentAccount().recipes.find(r => r.recipeId === recipeId) || null;
      },

      async saveRecipe(recipe) {
        if (!CONFIG.USE_MOCK) {
          try {
            return await callApi("PUT", `/recipes/${encodeURIComponent(recipe.recipeId)}`, recipe);
          } catch (e) {}
        }
        const acc = currentAccount();
        const idx = acc.recipes.findIndex(r => r.recipeId === recipe.recipeId);
        if (idx >= 0) acc.recipes[idx] = recipe;
        else acc.recipes.unshift(recipe);
        persistDB();
        return recipe;
      },

      async saveRelative(relative) {
        if (!CONFIG.USE_MOCK) {
          try {
            return await callApi("PUT", `/relatives/${encodeURIComponent(relative.relativeId)}`, relative);
          } catch (e) {}
        }
        const acc = currentAccount();
        acc.relatives[relative.relativeId] = {
          ...acc.relatives[relative.relativeId],
          quote: relative.quote,
          photo: relative.photo
        };
        persistDB();
        return acc.relatives[relative.relativeId];
      }
    };
