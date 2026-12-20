/* Andaaz Se — frontend script 13 of 14: Live client-side PDF recipe card
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       13. LIVE CLIENT-SIDE PDF RECIPE CARD (Preview Modal + jsPDF Generation)
       ========================================================================= */

    let activePdfPayload = null;

    /* jsPDF's built-in fonts only cover Latin-1 (WinAnsi). Anything else prints as garbage. */
    const PDF_CHAR_MAP = { "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"', "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u2212": "-", "\u2022": "-", "\u2192": "->" };
    const PDF_UNSUPPORTED = /[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/;

    function pdfNormalize(text) {
      return String(text ?? "").normalize("NFC").replace(/[\u2018\u2019\u201C\u201D\u2013\u2014\u2026\u2212\u2022\u2192]/g, ch => PDF_CHAR_MAP[ch]);
    }

    // Plain card text: drop unsupported characters rather than print garbage glyphs.
    function pdfText(text) {
      return pdfNormalize(text).replace(new RegExp(PDF_UNSUPPORTED.source + "+", "g"), " ").replace(/\s{2,}/g, " ").trim();
    }

    // Quotes: use the original if renderable, else a Roman version if available, else omit (null).
    function pdfQuote(original, roman) {
      for (const candidate of [original, roman]) {
        const t = pdfNormalize(candidate).trim();
        if (t && !PDF_UNSUPPORTED.test(t)) return t;
      }
      return null;
    }

    function recipeYieldKnown(recipe) {
      return !!(recipe.yield && recipe.yield.statedInVideo && Number(recipe.yield.ratioToBase) > 0);
    }

    function renderRecipePamphletHtml(recipe, rel, scaled) {
      return `
        <div class="recipe-card-border rounded-xl p-4 sm:p-7 max-w-3xl mx-auto text-cocoa-900 relative overflow-hidden">
          <!-- Top Marigold & Snowflake Banner -->
          <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-marigold-600 text-[11px] font-bold tracking-widest uppercase mb-3">
            <span>❄ Andaaz Se · Family Pamphlet</span>
            <span>✿ Keepsake Recipe Card</span>
          </div>

          <!-- Relative Header -->
          <div class="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 text-center sm:text-left pb-4 border-b-2 border-marigold-400/50">
            <img src="${rel.photo}" alt="${esc(rel.name)}" class="w-16 h-16 mx-auto sm:mx-0 rounded-full object-cover border-2 border-saffron-500 shrink-0" />
            <div class="min-w-0">
              <h3 class="font-serif text-xl sm:text-2xl font-bold text-cocoa-900">${esc(recipe.title)}</h3>
              <p class="font-hand text-base text-saffron-700 mt-0.5">“${esc(rel.quote)}”</p>
              <p class="text-xs text-cocoa-700 mt-1">
                Scaled for <strong>${esc(scaled.formattedBase)}</strong> ${esc(scaled.baseIngredientName.split(",")[0])}${recipeYieldKnown(recipe) ? ` · Makes ~<strong>${esc(scaled.formattedYield)}</strong>` : ""} · ${esc(scaled.panHint)}
              </p>
            </div>
          </div>

          <!-- Two-Column Body: Ingredients | Steps -->
          <div class="grid grid-cols-1 md:grid-cols-12 gap-5 mt-5">
            <div class="md:col-span-5 bg-cream-100 rounded-xl p-4 border border-cream-300">
              <h4 class="font-serif text-base font-bold text-saffron-700 mb-2">Ingredients</h4>
              <ul class="space-y-1.5 text-xs">
                ${scaled.ingredients.map(i => `
                  <li class="flex justify-between gap-3 border-b border-cream-200 pb-1 last:border-0">
                    <span class="min-w-0">${esc(i.name)}</span>
                    <strong class="shrink-0 text-right">${esc(i.formattedAmount)}</strong>
                  </li>
                `).join("")}
              </ul>

              ${(recipe.lookForThis || []).length ? `
                <div class="mt-4 pt-3 border-t border-saffron-500/30">
                  <h4 class="font-serif text-sm font-bold text-saffron-700 mb-1.5">Look for this</h4>
                  <ul class="space-y-1 text-[11px] text-cocoa-800">
                    ${recipe.lookForThis.map(c => `<li>• <strong>Step ${c.atStep}:</strong> ${esc(c.cue)}</li>`).join("")}
                  </ul>
                </div>
              ` : ""}
            </div>

            <div class="md:col-span-7">
              <h4 class="font-serif text-base font-bold text-saffron-700 mb-2">Method</h4>
              <ol class="space-y-2.5 text-xs leading-relaxed">
                ${scaled.steps.map(s => `
                  <li>
                    <span class="font-bold text-saffron-600">${s.n}.</span> ${esc(s.text)}
                    ${s.scaledTimerSeconds ? `<span class="text-[11px] text-cocoa-700"> (~${fmtDuration(s.scaledTimerSeconds)})</span>` : ""}
                    ${s.originalQuote ? `<div class="font-hand text-cocoa-700/90 text-xs mt-0.5">“${esc(s.originalQuote)}”</div>` : ""}
                  </li>
                `).join("")}
              </ol>
            </div>
          </div>

          <!-- Keepsake Footer -->
          <div class="mt-6 pt-3 border-t border-marigold-400/50 flex items-center justify-between text-xs text-cocoa-700">
            <span class="font-hand text-base text-saffron-700">As told by ${esc(rel.name)}, written down by you.</span>
            <span class="w-14 h-14 shrink-0">${makeDadiSvg({ mood: "ready", size: 56, still: true, label: "" })}</span>
          </div>
        </div>
      `;
    }

    function openPdfPreview(recipe, rel, scaled) {
      activePdfPayload = { recipe, rel, scaled };
      const body = document.getElementById("pdfPreviewBody");
      body.innerHTML = renderRecipePamphletHtml(recipe, rel, scaled);
      document.getElementById("pdfModal").classList.remove("hidden");
    }

    async function downloadRecipePdf(recipe, rel, scaled) {
      activePdfPayload = { recipe, rel, scaled };
      await generateLivePdf();
    }

    async function generateLivePdf() {
      if (!activePdfPayload) return;
      const { recipe, rel, scaled } = activePdfPayload;
      if (!window.jspdf || !window.jspdf.jsPDF) {
        showToast("PDF library is still loading — please try again in a second.", "error");
        return;
      }

      const isRaster = (src) => !!src && (src.startsWith("data:image/jpeg") || src.startsWith("data:image/png"));
      let avatarPng = null;
      let dadiPng = null;
      try {
        avatarPng = isRaster(rel.photo) ? rel.photo : await avatarToPngDataUrl(rel.relativeId || recipe.relativeId, 256);
      } catch (e) { avatarPng = null; }
      try {
        dadiPng = await svgToPngDataUrl(makeDadiSvg({ mood: "ready", size: 300, still: true, label: "" }), 300);
      } catch (e) { dadiPng = null; }

      try {
        buildPdf(recipe, rel, scaled, avatarPng, dadiPng);
      } catch (e) {
        showToast("Could not create the recipe card PDF. Please try again.", "error");
      }
    }

    function drawPdfFrame(doc, W, H) {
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

      // Corner marigold dots
      [[14, 14], [W - 14, 14], [14, H - 14], [W - 14, H - 14]].forEach(([cx, cy]) => {
        doc.setFillColor(245, 158, 11);
        doc.circle(cx, cy, 2.2, "F");
        doc.setFillColor(217, 93, 30);
        doc.circle(cx, cy, 1.0, "F");
      });
    }

    function drawPdfFooter(doc, W, H, relName) {
      doc.setDrawColor(245, 158, 11);
      doc.setLineWidth(0.4);
      doc.line(18, H - 22, W - 18, H - 22);
      doc.setFont("times", "italic");
      doc.setFontSize(11);
      doc.setTextColor(154, 59, 13);
      doc.text(`As told by ${pdfText(relName) || "family"}, written down by you.`, W / 2, H - 15, { align: "center" });
    }

    function buildPdf(recipe, rel, scaled, avatarPng, dadiPng) {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const W = 210, H = 297;

      drawPdfFrame(doc, W, H);

      // Header Banner
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(217, 93, 30);
      doc.text("ANDAAZ SE  ·  FAMILY RECIPE PAMPHLET", 18, 20);

      // Relative avatar / photo (rasterised PNG so jsPDF can embed it)
      let textLeft = 18;
      if (avatarPng) {
        try {
          doc.addImage(avatarPng, avatarPng.startsWith("data:image/jpeg") ? "JPEG" : "PNG", 18, 24, 22, 22);
          textLeft = 44;
        } catch (e) {}
      }

      // Small Dadi illustration in the top-right corner
      let rightReserve = 18;
      if (dadiPng) {
        try {
          doc.addImage(dadiPng, "PNG", W - 44, 14, 28, 28);
          rightReserve = 46;
        } catch (e) {}
      }
      const headerW = W - textLeft - rightReserve;

      // Title & Quote
      doc.setFont("times", "bold");
      doc.setFontSize(19);
      doc.setTextColor(49, 28, 14);
      const titleLines = doc.splitTextToSize(pdfText(recipe.title) || "Family recipe", headerW);
      doc.text(titleLines.slice(0, 2), textLeft, 31);
      let headerY = 31 + Math.min(2, titleLines.length) * 6.5;

      const relQuote = pdfQuote(rel.quote, rel.quoteRoman);
      if (relQuote) {
        doc.setFont("times", "italic");
        doc.setFontSize(10);
        doc.setTextColor(154, 59, 13);
        const qLines = doc.splitTextToSize(`"${relQuote}"`, headerW);
        doc.text(qLines.slice(0, 2), textLeft, headerY);
        headerY += Math.min(2, qLines.length) * 4.5 + 1.5;
      }

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.2);
      doc.setTextColor(92, 58, 33);
      const metaParts = [`Scaled for ${pdfText(scaled.formattedBase)} ${pdfText(scaled.baseIngredientName.split(",")[0])}`];
      if (recipeYieldKnown(recipe)) metaParts.push(`Makes ~${pdfText(scaled.formattedYield)}`);
      metaParts.push(pdfText(scaled.panHint));
      const metaLines = doc.splitTextToSize(metaParts.join("  |  "), headerW);
      doc.text(metaLines, textLeft, headerY);
      const dividerY = Math.max(52, headerY + metaLines.length * 4 + 3);

      // Divider
      doc.setDrawColor(238, 219, 190);
      doc.setLineWidth(0.6);
      doc.line(18, dividerY, W - 18, dividerY);

      // Left Column: Ingredients + Look For This
      const leftX = 18, leftW = 68;
      let ly = dividerY + 8;
      doc.setFont("times", "bold");
      doc.setFontSize(13);
      doc.setTextColor(217, 93, 30);
      doc.text("Ingredients", leftX, ly);
      ly += 6;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.8);
      scaled.ingredients.forEach(ing => {
        if (ly > H - 45) return;
        doc.setTextColor(49, 28, 14);
        const amtText = pdfText(ing.formattedAmount);
        const amtReserve = Math.max(20, doc.getTextWidth(amtText) + 4);
        const nameLines = doc.splitTextToSize(pdfText(ing.name), leftW - amtReserve);
        doc.text(nameLines, leftX, ly);
        doc.setFont("helvetica", "bold");
        doc.text(amtText, leftX + leftW, ly, { align: "right" });
        doc.setFont("helvetica", "normal");
        ly += Math.max(5.5, nameLines.length * 4.1 + 1.8);
      });

      // Dynamic Look For This box on left
      const cues = recipe.lookForThis || [];
      if (cues.length > 0 && ly < H - 46) {
        ly += 5;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.1);
        const cueBlocks = cues.map(c => doc.splitTextToSize(`Step ${c.atStep}: ${pdfText(c.cue)}`, leftW - 7));
        const totalCueTextH = cueBlocks.reduce((sum, lines) => sum + lines.length * 3.7 + 2.2, 0);
        const boxH = Math.min(H - 28 - ly, 13 + totalCueTextH);

        doc.setFillColor(255, 244, 236);
        doc.setDrawColor(217, 93, 30);
        doc.setLineWidth(0.35);
        doc.roundedRect(leftX, ly, leftW, boxH, 2.5, 2.5, "FD");

        let cy = ly + 6.5;
        doc.setFont("times", "bold");
        doc.setFontSize(11);
        doc.setTextColor(154, 59, 13);
        doc.text("Look for this", leftX + 3.5, cy);
        cy += 5;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.1);
        doc.setTextColor(49, 28, 14);
        cueBlocks.forEach(lines => {
          if (cy + lines.length * 3.7 > ly + boxH - 2) return;
          doc.text(lines, leftX + 3.5, cy);
          cy += lines.length * 3.7 + 2.2;
        });
      }

      // Right Column: Method (paginates cleanly if steps run past page 1)
      let rx = 94, rw = 98;
      let ry = dividerY + 8;
      doc.setFont("times", "bold");
      doc.setFontSize(13);
      doc.setTextColor(217, 93, 30);
      doc.text("Method", rx, ry);
      ry += 6.5;

      scaled.steps.forEach(st => {
        const timerTag = st.scaledTimerSeconds ? ` (${fmtDuration(st.scaledTimerSeconds)})` : "";
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        const stepLines = doc.splitTextToSize(`${pdfText(st.text)}${timerTag}`, rw - 7);
        const quote = pdfQuote(st.originalQuote, st.originalQuoteRoman);
        doc.setFont("times", "italic");
        doc.setFontSize(8.3);
        const qLines = quote ? doc.splitTextToSize(`"${quote}"`, rw - 7) : [];
        const neededH = stepLines.length * 4.2 + (qLines.length ? qLines.length * 3.8 + 4 : 3.2);

        if (ry + neededH > H - 28) {
          drawPdfFooter(doc, W, H, rel.name);
          doc.addPage();
          drawPdfFrame(doc, W, H);
          rx = 20;
          rw = W - 40;
          ry = 24;
          doc.setFont("times", "bold");
          doc.setFontSize(13);
          doc.setTextColor(217, 93, 30);
          doc.text(`${pdfText(recipe.title) || "Family recipe"} — Method (continued)`, rx, ry);
          ry += 8;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(217, 93, 30);
        doc.text(`${st.n}.`, rx, ry);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(49, 28, 14);
        doc.text(stepLines, rx + 6, ry);
        ry += stepLines.length * 4.2 + 1.2;

        if (qLines.length) {
          doc.setFont("times", "italic");
          doc.setFontSize(8.3);
          doc.setTextColor(120, 72, 36);
          doc.text(qLines, rx + 6, ry);
          ry += qLines.length * 3.8 + 4;
        } else {
          ry += 2.6;
        }
      });

      drawPdfFooter(doc, W, H, rel.name);

      const slug = (recipe.dish || "recipe").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      doc.save(`${slug}-andaaz-se-pamphlet.pdf`);
      showToast("Recipe pamphlet PDF downloaded!", "success");
    }
