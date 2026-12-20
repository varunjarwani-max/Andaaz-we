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
          if (parsed && parsed.priya && parsed.rohan) {
            // Generated avatars are not user content: always use the current illustrations.
            Object.values(parsed).forEach(acc => Object.entries(acc.relatives || {}).forEach(([id, rel]) => {
              if (!rel.photo || rel.photo.startsWith("data:image/svg+xml")) rel.photo = makeAvatarSvg(id);
            }));
            return parsed;
          }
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
      uploadedVideoRecipeId: null,
      draftTranscript: "",
      activeStepHighlight: null,
      offlineMode: false,
      activeArchStage: null, // "web" | "s3" | "transcribe" | "bedrock" | "dynamodb"
      btsOpen: false,
      liveBts: null, // real mode only: in-memory details of the last real pipeline run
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

    class ApiError extends Error {
      constructor(step, status = 0, detail = "") {
        super(`${step} failed${status ? ` (HTTP ${status})` : (detail ? `: ${detail}` : "")}`);
        this.name = "ApiError";
        this.step = step;
        this.status = status;
        this.detail = detail;
      }
    }

    function describeApiError(err) {
      if (!err) return "Something went wrong.";
      const step = err.step || "Request";
      if (err.status) return `${step} failed (HTTP ${err.status}).`;
      if (err.detail === "timeout") return `${step} timed out. The server did not respond.`;
      if (err.detail === "network") return `${step} failed. The server could not be reached.`;
      if (err.detail) return `${step} failed: ${err.detail}`;
      return `${step} failed.`;
    }

    function reportApiError(err) {
      err.toasted = true;
      showToast(describeApiError(err), "error");
    }

    // Real-mode only. Failures are toasted with the step name and HTTP status, then re-thrown.
    async function callApi(method, path, body = null, step = "API request", timeoutMs = 12000) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      let res;
      try {
        const headers = { "Content-Type": "application/json" };
        const token = await CONFIG.getAuthToken();
        if (token) headers["Authorization"] = `Bearer ${token}`;
        res = await fetch(`${CONFIG.API_BASE}${path}`, {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
          signal: controller.signal
        });
      } catch (err) {
        clearTimeout(timer);
        setOfflineChip(true);
        const apiErr = new ApiError(step, 0, err && err.name === "AbortError" ? "timeout" : "network");
        reportApiError(apiErr);
        throw apiErr;
      }
      clearTimeout(timer);
      if (!res.ok) {
        setOfflineChip(true);
        const apiErr = new ApiError(step, res.status);
        reportApiError(apiErr);
        throw apiErr;
      }
      setOfflineChip(false);
      try {
        return await res.json();
      } catch (e) {
        const apiErr = new ApiError(step, 0, "the response was not valid JSON");
        reportApiError(apiErr);
        throw apiErr;
      }
    }

    // Unified API object — UI calls ONLY these methods.
    // Real mode (CONFIG.USE_MOCK === false) never falls back to mock data.
    const api = {
      async getUploadUrl(filename, contentType, relativeId) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("POST", "/uploads/presign", { filename, contentType, relativeId }, "Requesting upload URL");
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
          return await callApi("POST", "/jobs", { jobId, s3Key, relativeId }, "Starting transcription job");
        }
        if (!Array.isArray(mockTranscriptPayload) || mockTranscriptPayload.length === 0) {
          throw new ApiError("Starting transcription job", 0, "No transcript provided for this clip");
        }
        mockJobs[jobId] = {
          jobId,
          s3Key,
          relativeId,
          pollCount: 0,
          extracted: mockExtract(mockTranscriptPayload, relativeId, s3Key)
        };
        return { jobId, status: "UPLOADED" };
      },

      async analyzeVideo(file, relativeId) {
        const formData = new FormData();
        formData.append("video", file);
        formData.append("relativeId", relativeId);
        let res;
        try {
          res = await fetch("/api/analyze-video", { method: "POST", body: formData });
        } catch (e) {
          throw new ApiError("Video analysis", 0, "network");
        }
        let data = {};
        try { data = await res.json(); } catch (e) {}
        if (!res.ok) {
          throw new ApiError("Video analysis", res.status, data.error || "Could not analyze this video.");
        }
        return data;
      },

      async analyzeTranscript(transcript, relativeId, sourceName = "custom-transcript.txt") {
        let res;
        try {
          res = await fetch("/api/analyze-transcript", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ transcript, relativeId, sourceName })
          });
        } catch (e) {
          throw new ApiError("Transcript analysis", 0, "network");
        }
        let data = {};
        try { data = await res.json(); } catch (e) {}
        if (!res.ok) {
          throw new ApiError("Transcript analysis", res.status, data.error || "Could not analyze this transcript.");
        }
        return data;
      },

      async getJob(jobId) {
        if (!CONFIG.USE_MOCK) {
          const res = await callApi("GET", `/jobs/${encodeURIComponent(jobId)}`, null, "Checking job status");
          if (res && res.recipe) res.recipe = normalizeRecipe(res.recipe);
          return res;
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
          const list = await callApi("GET", "/relatives", null, "Loading family list");
          if (!Array.isArray(list)) {
            const apiErr = new ApiError("Loading family list", 0, "unexpected response shape");
            reportApiError(apiErr);
            throw apiErr;
          }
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
        const acc = currentAccount();
        return RELATIVE_ORDER.map(id => {
          const r = acc.relatives[id];
          const count = acc.recipes.filter(rec => rec.relativeId === id).length;
          return { ...r, recipeCount: count };
        });
      },

      async listRecipes(relativeId) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("GET", `/relatives/${encodeURIComponent(relativeId)}/recipes`, null, "Loading recipes");
        }
        return currentAccount().recipes.filter(r => r.relativeId === relativeId);
      },

      async getRecipe(recipeId) {
        if (!CONFIG.USE_MOCK) {
          const rec = await callApi("GET", `/recipes/${encodeURIComponent(recipeId)}`, null, "Loading recipe");
          return rec ? normalizeRecipe(rec) : null;
        }
        return currentAccount().recipes.find(r => r.recipeId === recipeId) || null;
      },

      async saveRecipe(recipe, btsMeta = null) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("PUT", `/recipes/${encodeURIComponent(recipe.recipeId)}`, recipe, "Saving recipe");
        }
        const acc = currentAccount();
        const idx = acc.recipes.findIndex(r => r.recipeId === recipe.recipeId);
        if (idx >= 0) acc.recipes[idx] = recipe;
        else acc.recipes.unshift(recipe);
        if (btsMeta) {
          acc.lastBts = {
            recipeTitle: recipe.title,
            s3Key: recipe.sourceS3Key,
            ...btsMeta
          };
        }
        persistDB();
        return recipe;
      },

      async deleteRecipe(recipeId) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("DELETE", `/recipes/${encodeURIComponent(recipeId)}`, null, "Deleting recipe");
        }
        const acc = currentAccount();
        acc.recipes = acc.recipes.filter(r => r.recipeId !== recipeId);
        if (AppState.uploadedVideoRecipeId === recipeId) {
          try { if (AppState.uploadedVideoUrl) URL.revokeObjectURL(AppState.uploadedVideoUrl); } catch (e) {}
          AppState.uploadedVideoUrl = null;
          AppState.uploadedVideoRecipeId = null;
        }
        persistDB();
        return { ok: true };
      },

      async saveRelative(relative) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("PUT", `/relatives/${encodeURIComponent(relative.relativeId)}`, relative, "Saving profile");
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
