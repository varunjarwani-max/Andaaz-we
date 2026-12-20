/* Andaaz Se — frontend script 06 of 14: Local state, mock persistence and API client
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       6. LOCAL STATE & MOCK PERSISTENCE + API CLIENT
       ========================================================================= */

    const STORAGE_KEY = "andaaz_se_state_v1";

    function isValidAccountData(acc) {
      if (!acc || typeof acc !== "object") return false;
      if (!acc.relatives || typeof acc.relatives !== "object" || Array.isArray(acc.relatives)) return false;
      if (!Array.isArray(acc.recipes)) return false;
      return true;
    }

    function getFallbackPhoto(relId) {
      return typeof makeAvatarSvg === "function" ? makeAvatarSvg(relId) : "";
    }

    function normalizeStoredDB(parsed) {
      if (!parsed || typeof parsed !== "object") return null;
      if (!isValidAccountData(parsed.priya) || !isValidAccountData(parsed.rohan)) return null;

      const order = Array.isArray(RELATIVE_ORDER) ? RELATIVE_ORDER : Object.keys(RELATIVE_META || {});
      const accounts = ["priya", "rohan"];
      for (const accId of accounts) {
        const acc = parsed[accId];
        if (!acc.displayName || typeof acc.displayName !== "string") {
          acc.displayName = accId === "rohan" ? "Rohan" : "Priya";
        }
        const safeRelatives = {};
        order.forEach(id => {
          const existing = acc.relatives[id];
          const meta = (typeof RELATIVE_META === "object" && RELATIVE_META && RELATIVE_META[id]) || {};
          const rawPhoto = existing && typeof existing.photo === "string" ? existing.photo.trim() : "";
          const photo = (!rawPhoto || rawPhoto.startsWith("data:image/svg+xml"))
            ? getFallbackPhoto(id)
            : rawPhoto;
          safeRelatives[id] = {
            relativeId: id,
            name: (existing && typeof existing.name === "string" && existing.name.trim())
              ? existing.name.trim()
              : (meta.name || id),
            quote: (existing && typeof existing.quote === "string" && existing.quote.trim())
              ? existing.quote.trim()
              : (meta.defaultQuote || ""),
            photo
          };
        });
        acc.relatives = safeRelatives;
        acc.recipes = acc.recipes.filter(r => r && typeof r === "object" && r.recipeId);
        if (acc.lastBts && typeof acc.lastBts !== "object") {
          acc.lastBts = null;
        }
      }
      return parsed;
    }

    let DB = (() => {
      try {
        const saved = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          const validated = normalizeStoredDB(parsed);
          if (validated) return validated;
          console.warn("Andaaz Se: ignored malformed localStorage state and restored seed accounts.");
        }
      } catch (e) {
        console.warn("Andaaz Se: could not load localStorage state; using seed accounts.", e);
      }
      return typeof buildSeedAccounts === "function"
        ? buildSeedAccounts()
        : {
            priya: { accountId: "priya", displayName: "Priya", relatives: {}, recipes: [], lastBts: null },
            rohan: { accountId: "rohan", displayName: "Rohan", relatives: {}, recipes: [], lastBts: null }
          };
    })();

    function persistDB() {
      try {
        if (window.localStorage) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DB));
        }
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
      if (!DB || typeof DB !== "object") {
        DB = typeof buildSeedAccounts === "function" ? buildSeedAccounts() : {};
      }
      const acc = DB[AppState.accountId] || DB.priya || DB.rohan;
      if (!acc) {
        return { accountId: "priya", displayName: "Priya", relatives: {}, recipes: [], lastBts: null };
      }
      if (!acc.relatives || typeof acc.relatives !== "object") acc.relatives = {};
      if (!Array.isArray(acc.recipes)) acc.recipes = [];
      return acc;
    }

    function isPlaceholderApiBase(url) {
      const s = String(url || "").trim();
      return !s || /REPLACE_ME|REPLACE_REGION|example\.com/i.test(s);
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
      if (CONFIG.USE_MOCK) {
        throw new ApiError(step, 0, "API calls are disabled in mock mode");
      }
      if (isPlaceholderApiBase(CONFIG.API_BASE)) {
        const apiErr = new ApiError(step, 0, "API_BASE is not configured yet");
        reportApiError(apiErr);
        throw apiErr;
      }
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
    // When CONFIG.USE_MOCK === true, NEVER call fetch("/api/...") or placeholder CONFIG.API_BASE.
    const api = {
      async getUploadUrl(filename, contentType, relativeId) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("POST", "/uploads/presign", { filename, contentType, relativeId }, "Requesting upload URL");
        }
        const jobId = "job_" + Date.now().toString(36);
        const ext = (String(filename || "recipe.mp4").split(".").pop() || "mp4").toLowerCase();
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
        if (CONFIG.USE_MOCK) {
          const safeName = String(file?.name || "cooking-clip.mp4");
          const safeRel = relativeId || AppState.selectedRelativeId || "dadi";
          const sourceKey = `uploads/mock/${AppState.accountId}/${safeName}`;
          const cleanedName = safeName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
          const mockLine = `0:00 Uploaded clip: ${cleanedName || "family cooking recording"}. Add spoken transcript lines below for dish-specific extraction in static preview mode.`;
          const extracted = mockExtract(mockLine, safeRel, sourceKey);
          extracted.recipe.analyzedBy = "mock";
          extracted.recipe.transcript = [{ startSec: 0, text: mockLine.replace(/^0:00\s*/, "") }];
          extracted.behindTheScenes.transcript = extracted.recipe.transcript;
          extracted.behindTheScenes.mediaInfo = {
            filename: safeName,
            mimeType: file?.type || "video/mp4",
            sizeBytes: Number(file?.size) || 0
          };
          return extracted;
        }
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
        if (CONFIG.USE_MOCK) {
          const safeRel = relativeId || AppState.selectedRelativeId || "dadi";
          const sourceKey = `uploads/mock/${AppState.accountId}/${sourceName}`;
          const extracted = mockExtract(String(transcript || ""), safeRel, sourceKey);
          extracted.recipe.analyzedBy = "mock";
          extracted.recipe.transcript = extracted.behindTheScenes.transcript || [];
          return extracted;
        }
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
            const meta = (typeof RELATIVE_META === "object" && RELATIVE_META && RELATIVE_META[r.relativeId]) || {};
            return {
              relativeId: r.relativeId,
              name: (r.name && r.name.trim()) ? r.name : (meta.name || r.relativeId),
              quote: (r.quote && r.quote.trim()) ? r.quote : (meta.defaultQuote || ""),
              photo: (r.photo && r.photo.trim()) ? r.photo : getFallbackPhoto(r.relativeId),
              recipeCount: Number(r.recipeCount) || 0
            };
          });
        }
        const acc = currentAccount();
        const order = Array.isArray(RELATIVE_ORDER) ? RELATIVE_ORDER : Object.keys(acc.relatives);
        return order.map(id => {
          const meta = (typeof RELATIVE_META === "object" && RELATIVE_META && RELATIVE_META[id]) || {};
          const r = acc.relatives[id] || {};
          const count = acc.recipes.filter(rec => rec && rec.relativeId === id).length;
          return {
            relativeId: id,
            name: (r.name && String(r.name).trim()) ? r.name : (meta.name || id),
            quote: (r.quote && String(r.quote).trim()) ? r.quote : (meta.defaultQuote || ""),
            photo: (r.photo && String(r.photo).trim()) ? r.photo : getFallbackPhoto(id),
            recipeCount: count
          };
        });
      },

      async listRecipes(relativeId) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("GET", `/relatives/${encodeURIComponent(relativeId)}/recipes`, null, "Loading recipes");
        }
        return currentAccount().recipes.filter(r => r && r.relativeId === relativeId);
      },

      async getRecipe(recipeId) {
        if (!CONFIG.USE_MOCK) {
          const rec = await callApi("GET", `/recipes/${encodeURIComponent(recipeId)}`, null, "Loading recipe");
          return rec ? normalizeRecipe(rec) : null;
        }
        return currentAccount().recipes.find(r => r && r.recipeId === recipeId) || null;
      },

      async saveRecipe(recipe, btsMeta = null) {
        if (!CONFIG.USE_MOCK) {
          return await callApi("PUT", `/recipes/${encodeURIComponent(recipe.recipeId)}`, recipe, "Saving recipe");
        }
        const acc = currentAccount();
        const idx = acc.recipes.findIndex(r => r && r.recipeId === recipe.recipeId);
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
        acc.recipes = acc.recipes.filter(r => r && r.recipeId !== recipeId);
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
          ...(acc.relatives[relative.relativeId] || { relativeId: relative.relativeId }),
          quote: relative.quote,
          photo: relative.photo
        };
        persistDB();
        return acc.relatives[relative.relativeId];
      }
    };
