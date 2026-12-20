/* Andaaz Se — frontend script 13 of 14: Live client-side PDF recipe card
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       13. LIVE CLIENT-SIDE PDF RECIPE CARD (Preview Modal + jsPDF Generation)
       ========================================================================= */

    let activePdfPayload = null;

    function openPdfPreview(recipe, rel, scaled) {
      activePdfPayload = { recipe, rel, scaled };
      const body = document.getElementById("pdfPreviewBody");

      body.innerHTML = `
        <div class="recipe-card-border rounded-xl p-5 sm:p-7 max-w-3xl mx-auto text-cocoa-900 relative overflow-hidden">
          <!-- Top Marigold & Snowflake Banner -->
          <div class="flex items-center justify-between text-marigold-500 text-xs font-bold tracking-widest uppercase mb-3">
            <span>❄ Andaaz Se · Family Keepsake</span>
            <span>✿ Winter Kitchen Edition</span>
          </div>

          <!-- Relative Header -->
          <div class="flex items-center gap-4 pb-4 border-b-2 border-marigold-400/50">
            <img src="${rel.photo}" alt="${esc(rel.name)}" class="w-16 h-16 rounded-full object-cover border-2 border-saffron-500 shrink-0" />
            <div>
              <h3 class="font-serif text-2xl font-bold text-cocoa-900">${esc(recipe.title)}</h3>
              <p class="font-hand text-base text-saffron-700 mt-0.5">“${esc(rel.quote)}”</p>
              <p class="text-xs text-cocoa-700 mt-1">
                Scaled for <strong>${esc(scaled.formattedBase)}</strong> ${esc(scaled.baseIngredientName.split(",")[0])} · Makes ~<strong>${esc(scaled.formattedYield)}</strong> · ${esc(scaled.panHint)}
              </p>
            </div>
          </div>

          <!-- Two-Column Body: Ingredients | Steps -->
          <div class="grid grid-cols-1 md:grid-cols-12 gap-5 mt-5">
            <div class="md:col-span-5 bg-cream-100 rounded-xl p-4 border border-cream-300">
              <h4 class="font-serif text-base font-bold text-saffron-700 mb-2">Ingredients</h4>
              <ul class="space-y-1.5 text-xs">
                ${scaled.ingredients.map(i => `
                  <li class="flex justify-between gap-2 border-b border-cream-200 pb-1 last:border-0">
                    <span>${esc(i.name)}</span>
                    <strong class="shrink-0">${esc(i.formattedAmount)}</strong>
                  </li>
                `).join("")}
              </ul>

              <div class="mt-4 pt-3 border-t border-saffron-500/30">
                <h4 class="font-serif text-sm font-bold text-saffron-700 mb-1.5">Look for this</h4>
                <ul class="space-y-1 text-[11px] text-cocoa-800">
                  ${(recipe.lookForThis || []).map(c => `<li>• <strong>Step ${c.atStep}:</strong> ${esc(c.cue)}</li>`).join("")}
                </ul>
              </div>
            </div>

            <div class="md:col-span-7">
              <h4 class="font-serif text-base font-bold text-saffron-700 mb-2">Steps</h4>
              <ol class="space-y-2.5 text-xs leading-relaxed">
                ${scaled.steps.map(s => `
                  <li>
                    <span class="font-bold text-saffron-600">${s.n}.</span> ${esc(s.text)}
                    ${s.scaledTimerSeconds ? `<span class="text-[11px] text-cocoa-700"> (~${fmtDuration(s.scaledTimerSeconds)})</span>` : ""}
                    <div class="font-hand text-cocoa-700/90 text-xs mt-0.5">“${esc(s.originalQuote)}”</div>
                  </li>
                `).join("")}
              </ol>
            </div>
          </div>

          <!-- Keepsake Footer -->
          <div class="mt-6 pt-3 border-t border-marigold-400/50 flex items-center justify-between text-xs text-cocoa-700">
            <span class="font-hand text-base text-saffron-700">As told by ${esc(rel.name)}, written down by you.</span>
            <span>❄ ✿</span>
          </div>
        </div>
      `;

      document.getElementById("pdfModal").classList.remove("hidden");
    }

    function generateLivePdf() {
      if (!activePdfPayload) return;
      const { recipe, rel, scaled } = activePdfPayload;
      if (!window.jspdf || !window.jspdf.jsPDF) {
        showToast("PDF library is still loading — please try again in a second.", "error");
        return;
      }

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const W = 210, H = 297;

      // Cream page background
      doc.setFillColor(253, 248, 240);
      doc.rect(0, 0, W, H, "F");

      // Double Saffron + Marigold decorative border
      doc.setDrawColor(217, 93, 30);
      doc.setLineWidth(1.2);
      doc.rect(8, 8, W - 16, H - 16);
      doc.setDrawColor(245, 158, 11);
      doc.setLineWidth(0.5);
      doc.rect(11, 11, W - 22, H - 22);

      // Corner marigold dots & snowflake stars
      [[14, 14], [W - 14, 14], [14, H - 14], [W - 14, H - 14]].forEach(([cx, cy]) => {
        doc.setFillColor(245, 158, 11);
        doc.circle(cx, cy, 2.2, "F");
        doc.setFillColor(217, 93, 30);
        doc.circle(cx, cy, 1.0, "F");
      });

      // Header Banner
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(217, 93, 30);
      doc.text("ANDAAZ SE  ·  FAMILY COOKBOOK CARD", 18, 20);

      // Relative Photo (if raster data URL)
      let textLeft = 18;
      if (rel.photo && (rel.photo.startsWith("data:image/jpeg") || rel.photo.startsWith("data:image/png"))) {
        try {
          const fmt = rel.photo.startsWith("data:image/png") ? "PNG" : "JPEG";
          doc.addImage(rel.photo, fmt, 18, 24, 22, 22);
          textLeft = 44;
        } catch (e) {}
      }

      // Title & Quote
      doc.setFont("times", "bold");
      doc.setFontSize(20);
      doc.setTextColor(49, 28, 14);
      doc.text(recipe.title, textLeft, 32, { maxWidth: W - textLeft - 18 });

      doc.setFont("times", "italic");
      doc.setFontSize(10.5);
      doc.setTextColor(154, 59, 13);
      doc.text(`"${rel.quote}"`, textLeft, 39, { maxWidth: W - textLeft - 18 });

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(92, 58, 33);
      doc.text(
        `Scaled for ${scaled.formattedBase} ${scaled.baseIngredientName.split(",")[0]}  |  Makes ~${scaled.formattedYield}  |  ${scaled.panHint}`,
        textLeft, 46, { maxWidth: W - textLeft - 18 }
      );

      // Divider
      doc.setDrawColor(238, 219, 190);
      doc.setLineWidth(0.6);
      doc.line(18, 52, W - 18, 52);

      // Left Column: Ingredients + Look For This
      const leftX = 18, leftW = 68;
      let ly = 60;
      doc.setFont("times", "bold");
      doc.setFontSize(13);
      doc.setTextColor(217, 93, 30);
      doc.text("Ingredients", leftX, ly);
      ly += 6;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      scaled.ingredients.forEach(ing => {
        doc.setTextColor(49, 28, 14);
        const nameLines = doc.splitTextToSize(ing.name, leftW - 22);
        doc.text(nameLines, leftX, ly);
        doc.setFont("helvetica", "bold");
        doc.text(String(ing.formattedAmount), leftX + leftW, ly, { align: "right" });
        doc.setFont("helvetica", "normal");
        ly += Math.max(5.5, nameLines.length * 4.2 + 1.8);
      });

      // Look For This box on left
      ly += 5;
      const cues = recipe.lookForThis || [];
      const cueBoxTop = ly;
      doc.setFillColor(255, 244, 236);
      doc.setDrawColor(217, 93, 30);
      doc.setLineWidth(0.35);
      const estimatedBoxH = Math.min(85, 14 + cues.length * 14);
      doc.roundedRect(leftX, cueBoxTop, leftW, estimatedBoxH, 2.5, 2.5, "FD");
      ly += 6.5;
      doc.setFont("times", "bold");
      doc.setFontSize(11);
      doc.setTextColor(154, 59, 13);
      doc.text("Look for this", leftX + 3.5, ly);
      ly += 5.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      doc.setTextColor(49, 28, 14);
      cues.forEach(c => {
        const lines = doc.splitTextToSize(`Step ${c.atStep}: ${c.cue}`, leftW - 7);
        doc.text(lines, leftX + 3.5, ly);
        ly += lines.length * 3.8 + 2.2;
      });

      // Right Column: Steps
      const rightX = 94, rightW = 98;
      let ry = 60;
      doc.setFont("times", "bold");
      doc.setFontSize(13);
      doc.setTextColor(217, 93, 30);
      doc.text("Method", rightX, ry);
      ry += 6.5;

      scaled.steps.forEach(st => {
        if (ry > H - 30) return;
        const timerTag = st.scaledTimerSeconds ? ` (${fmtDuration(st.scaledTimerSeconds)})` : "";
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(217, 93, 30);
        doc.text(`${st.n}.`, rightX, ry);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(49, 28, 14);
        const stepLines = doc.splitTextToSize(`${st.text}${timerTag}`, rightW - 7);
        doc.text(stepLines, rightX + 6, ry);
        ry += stepLines.length * 4.2 + 1.2;

        doc.setFont("times", "italic");
        doc.setFontSize(8.5);
        doc.setTextColor(120, 72, 36);
        const qLines = doc.splitTextToSize(`"${st.originalQuote}"`, rightW - 7);
        doc.text(qLines, rightX + 6, ry);
        ry += qLines.length * 3.8 + 4;
      });

      // Keepsake Footer
      doc.setDrawColor(245, 158, 11);
      doc.setLineWidth(0.4);
      doc.line(18, H - 22, W - 18, H - 22);
      doc.setFont("times", "italic");
      doc.setFontSize(11);
      doc.setTextColor(154, 59, 13);
      doc.text(`As told by ${rel.name}, written down by you.`, W / 2, H - 15, { align: "center" });

      const slug = (recipe.dish || "recipe").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      doc.save(`${slug}-andaaz-se-card.pdf`);
      showToast("Recipe card PDF downloaded!", "success");
    }
