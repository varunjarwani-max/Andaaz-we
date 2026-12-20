/* Andaaz Se — frontend script 14 of 14: Master render and global navigation wiring
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       14. MASTER RENDER & GLOBAL NAVIGATION WIRING
       ========================================================================= */

    function showRenderError(err, context = "rendering the page") {
      console.error(`[Andaaz Se] Error while ${context}:`, err);
      const stage = document.getElementById("mainStage");
      if (!stage) return;
      const msg = (err && err.message) ? String(err.message) : String(err || "Unknown error");
      const safeEsc = typeof esc === "function"
        ? esc
        : (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      stage.innerHTML = `
        <div role="alert" class="max-w-xl mx-auto my-8 rounded-2xl bg-red-50 border border-red-200 p-6 text-red-900 space-y-3">
          <h2 class="font-serif text-xl font-bold">Could not load Andaaz Se</h2>
          <p class="text-sm">Something went wrong while ${safeEsc(context)}:</p>
          <pre class="text-xs font-mono bg-white/80 border border-red-200 rounded-lg p-3 overflow-x-auto whitespace-pre-wrap">${safeEsc(msg)}</pre>
          <button id="retryRenderBtn" type="button" class="min-h-[44px] px-4 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white text-sm font-semibold">
            Retry
          </button>
        </div>
      `;
      const retryBtn = document.getElementById("retryRenderBtn");
      if (retryBtn) {
        retryBtn.addEventListener("click", () => {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
            DB = buildSeedAccounts();
          } catch (e) {}
          renderAll();
        });
      }
    }

    function bindListener(id, eventName, handler) {
      const el = document.getElementById(id);
      if (!el) {
        console.warn(`[Andaaz Se] Missing DOM element #${id} while wiring ${eventName}.`);
        return null;
      }
      el.addEventListener(eventName, handler);
      return el;
    }

    async function renderAll() {
      try {
        await renderSidebar();
        renderBehindTheScenes();
        if (AppState.view === "relative") await renderRelativeView();
        else if (AppState.view === "add") renderAddView();
        else if (AppState.view === "recipe") await renderRecipeView();
      } catch (err) {
        showRenderError(err, "rendering the page");
      }
    }

    function initApp() {
      try {
        // Account Switcher
        const accSelect = document.getElementById("accountSelect");
        if (accSelect) {
          if (CONFIG.AUTH_MODE === "cognito") {
            accSelect.classList.add("hidden");
          }
          accSelect.value = AppState.accountId;
          accSelect.addEventListener("change", () => {
            clearAllTimers();
            stopLoadingTimers();
            AppState.accountId = accSelect.value;
            AppState.selectedRelativeId = "dadi";
            AppState.view = "relative";
            AppState.activeRecipeId = null;
            showToast(`Switched to ${currentAccount().displayName}'s Cookbook`, "info");
            renderAll();
          });
        }

        // Brand button -> home
        bindListener("brandBtn", "click", () => {
          clearAllTimers();
          stopLoadingTimers();
          AppState.view = "relative";
          renderAll();
        });

        // Nav Add button
        bindListener("navAddBtn", "click", () => {
          clearAllTimers();
          stopLoadingTimers();
          AppState.view = "add";
          renderAll();
        });

        // Behind the scenes toggle
        bindListener("btsToggleBtn", "click", () => {
          AppState.btsOpen = !AppState.btsOpen;
          renderBehindTheScenes();
        });
        bindListener("btsCloseBtn", "click", () => {
          AppState.btsOpen = false;
          renderBehindTheScenes();
        });

        // Architecture modal
        bindListener("howItWorksBtn", "click", () => {
          renderArchitectureModal();
          const archModal = document.getElementById("archModal");
          if (archModal) archModal.classList.remove("hidden");
        });
        bindListener("closeArchModalBtn", "click", () => {
          const archModal = document.getElementById("archModal");
          if (archModal) archModal.classList.add("hidden");
        });

        // PDF modal
        const closePdf = () => {
          const pdfModal = document.getElementById("pdfModal");
          if (pdfModal) pdfModal.classList.add("hidden");
        };
        bindListener("closePdfModalBtn", "click", closePdf);
        bindListener("cancelPdfBtn", "click", closePdf);
        bindListener("downloadPdfBtn", "click", generateLivePdf);

        // Escape key closes modals
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            const pdfModal = document.getElementById("pdfModal");
            const archModal = document.getElementById("archModal");
            if (pdfModal) pdfModal.classList.add("hidden");
            if (archModal) archModal.classList.add("hidden");
          }
        });

        renderAll();
      } catch (err) {
        showRenderError(err, "initializing the app");
      }
    }

    window.addEventListener("DOMContentLoaded", initApp);
