/* Andaaz Se — frontend script 14 of 14: Master render and global navigation wiring
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       14. MASTER RENDER & GLOBAL NAVIGATION WIRING
       ========================================================================= */

    async function renderAll() {
      await renderSidebar();
      renderBehindTheScenes();
      if (AppState.view === "relative") await renderRelativeView();
      else if (AppState.view === "add") renderAddView();
      else if (AppState.view === "recipe") await renderRecipeView();
    }

    function initApp() {
      // Account Switcher
      const accSelect = document.getElementById("accountSelect");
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

      // Brand button -> home
      document.getElementById("brandBtn").addEventListener("click", () => {
        clearAllTimers();
        stopLoadingTimers();
        AppState.view = "relative";
        renderAll();
      });

      // Nav Add button
      document.getElementById("navAddBtn").addEventListener("click", () => {
        clearAllTimers();
        stopLoadingTimers();
        AppState.view = "add";
        renderAll();
      });

      // Behind the scenes toggle
      document.getElementById("btsToggleBtn").addEventListener("click", () => {
        AppState.btsOpen = !AppState.btsOpen;
        renderBehindTheScenes();
      });
      document.getElementById("btsCloseBtn").addEventListener("click", () => {
        AppState.btsOpen = false;
        renderBehindTheScenes();
      });

      // Architecture modal
      document.getElementById("howItWorksBtn").addEventListener("click", () => {
        renderArchitectureModal();
        document.getElementById("archModal").classList.remove("hidden");
      });
      document.getElementById("closeArchModalBtn").addEventListener("click", () => {
        document.getElementById("archModal").classList.add("hidden");
      });

      // PDF modal
      const closePdf = () => document.getElementById("pdfModal").classList.add("hidden");
      document.getElementById("closePdfModalBtn").addEventListener("click", closePdf);
      document.getElementById("cancelPdfBtn").addEventListener("click", closePdf);
      document.getElementById("downloadPdfBtn").addEventListener("click", generateLivePdf);

      // Escape key closes modals
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          document.getElementById("pdfModal").classList.add("hidden");
          document.getElementById("archModal").classList.add("hidden");
        }
      });

      renderAll();
    }

    window.addEventListener("DOMContentLoaded", initApp);
