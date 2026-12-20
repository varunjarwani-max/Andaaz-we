/* Andaaz Se — frontend script 07 of 14: Utilities: escaping, formatting, toasts, timers
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       7. UTILITIES (Formatting, Escaping, Toasts, Timers)
       ========================================================================= */

    function esc(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function fmtTime(sec) {
      const s = Math.max(0, Math.floor(Number(sec) || 0));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${m}:${String(r).padStart(2, "0")}`;
    }

    function fmtDuration(sec) {
      const s = Math.max(0, Math.round(Number(sec) || 0));
      if (s < 60) return `${s}s`;
      const m = Math.floor(s / 60);
      const r = s % 60;
      return r > 0 ? `${m}m ${r}s` : `${m} min`;
    }

    function showToast(message, type = "info") {
      const container = document.getElementById("toastContainer");
      const el = document.createElement("div");
      const bg = type === "error"
        ? "bg-red-900 text-red-50 border-red-700"
        : (type === "success" ? "bg-cocoa-900 text-cream-50 border-marigold-500" : "bg-cocoa-800 text-cream-50 border-cream-300/30");
      el.className = `pointer-events-auto px-4 py-3 rounded-xl border shadow-lg text-sm font-medium flex items-center gap-2 ${bg}`;
      el.textContent = message;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = "0";
        el.style.transition = "opacity 0.25s ease";
        setTimeout(() => el.remove(), 260);
      }, 3200);
    }

    function clearAllTimers() {
      Object.values(AppState.activeTimers).forEach(t => {
        if (t.intervalId) clearInterval(t.intervalId);
      });
      AppState.activeTimers = {};
    }
