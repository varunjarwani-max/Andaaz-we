/* Andaaz Se — frontend script 03 of 14: Pure-function ratio scaler (normalizeRecipe, scaleRecipe)
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       3. PURE-FUNCTION RATIO SCALER (Reads ONLY the Section 6 Recipe Schema)
       ========================================================================= */

    function normalizeRecipe(raw) {
      if (!raw || typeof raw !== "object") return raw;
      const ingredientsRaw = Array.isArray(raw.ingredients) ? raw.ingredients : [];
      const baseId = raw.baseIngredientId || ingredientsRaw[0]?.id || "main_base";
      const baseIng = ingredientsRaw.find(i => i.id === baseId) || ingredientsRaw[0];
      const baseUnit = baseIng?.displayUnit || "g";
      const validUnits = new Set(["g", "ml", "tbsp", "tsp", "pcs", "pinch"]);

      const normalizeRatio = ratio => {
        const n = Number(ratio);
        return Number.isFinite(n) && n > 0 ? n : null;
      };

      const ingredients = ingredientsRaw.map((ing, idx) => {
        const id = String(ing.id || `ing_${idx + 1}`);
        const unit = validUnits.has(ing.displayUnit) ? ing.displayUnit : "g";
        const isBase = id === baseId;
        const scalesLinearly = isBase ? true : (typeof ing.scalesLinearly === "boolean" ? ing.scalesLinearly : true);
        const statedAmountText = String(ing.statedAmountText || "").trim();
        const explicitInVideo = Boolean(ing.explicitInVideo || (statedAmountText && /\d/.test(statedAmountText) && !ing.vague));
        const vague = isBase || !scalesLinearly || explicitInVideo ? false : Boolean(ing.vague);
        const suggestedRatio = isBase ? 1.0 : (normalizeRatio(ing.suggestedRatio ?? ing.ratioToBase) ?? 0.05);
        const ratioToBase = isBase ? 1.0 : (normalizeRatio(ing.ratioToBase) ?? suggestedRatio);
        return {
          id,
          name: String(ing.name || "Ingredient"),
          ratioToBase,
          displayUnit: unit,
          explicitInVideo,
          statedAmountText: explicitInVideo ? statedAmountText : "",
          vague,
          vagueQuote: vague ? String(ing.vagueQuote || "") : "",
          suggestedRatio,
          scalesLinearly,
          note: String(ing.note || "")
        };
      });

      const ingMap = new Map(ingredients.map(i => [i.id, i]));
      const rawYield = raw.yield && typeof raw.yield === "object" ? raw.yield : {};
      const yieldRatio = Number(rawYield.ratioToBase);
      const yieldObj = {
        ratioToBase: Number.isFinite(yieldRatio) && yieldRatio > 0 ? yieldRatio : null,
        unit: String(rawYield.unit || (baseUnit === "ml" ? "ml" : "g")),
        statedInVideo: Boolean(rawYield.statedInVideo && Number.isFinite(yieldRatio) && yieldRatio > 0)
      };

      const steps = (Array.isArray(raw.steps) ? raw.steps : []).map((st, idx) => ({
        n: Number(st.n) || idx + 1,
        text: String(st.text || ""),
        originalQuote: String(st.originalQuote || ""),
        startSec: Math.max(0, Math.floor(Number(st.startSec) || 0)),
        timerSeconds: Math.max(0, Math.floor(Number(st.timerSeconds) || 0)),
        sensoryCue: String(st.sensoryCue || "")
      }));

      const lookForThis = (Array.isArray(raw.lookForThis) ? raw.lookForThis : []).map(c => ({
        cue: String(c.cue || ""),
        atStep: Number(c.atStep) || 1
      })).filter(c => c.cue);

      const transcript = (Array.isArray(raw.transcript) ? raw.transcript : []).map(seg => ({
        startSec: Math.max(0, Math.floor(Number(seg.startSec) || 0)),
        text: String(seg.text || "").trim()
      })).filter(seg => seg.text);

      const openQuestions = (Array.isArray(raw.openQuestions) ? raw.openQuestions : []).map((q, idx) => ({
        id: String(q.id || `q_${idx + 1}`),
        question: String(q.question || ""),
        field: String(q.field || "")
      })).filter(q => {
        if (!q.question || !q.field || q.field === "yield" || !q.field.startsWith("ingredient:")) return false;
        const ing = ingMap.get(q.field.slice("ingredient:".length));
        if (!ing) return false;
        return ing.id !== baseId && ing.scalesLinearly && !ing.explicitInVideo && ing.vague;
      });

      const rawBaseAmt = Number(raw.baseAmountInVideo);
      const baseAmountInVideo = Number.isFinite(rawBaseAmt) && rawBaseAmt > 0 ? rawBaseAmt : null;
      const conf = Number(raw.confidence);
      return {
        recipeId: String(raw.recipeId || ""),
        relativeId: String(raw.relativeId || "dadi"),
        title: String(raw.title || raw.dish || "Family Recipe"),
        dish: String(raw.dish || raw.title || "Home Dish"),
        createdAt: String(raw.createdAt || new Date().toISOString()),
        sourceS3Key: String(raw.sourceS3Key || ""),
        baseIngredientId: baseId,
        baseAmountInVideo,
        ingredients,
        yield: yieldObj,
        steps,
        lookForThis,
        transcript,
        confidence: Number.isFinite(conf) ? Math.max(0, Math.min(1, conf)) : 0.75,
        openQuestions,
        analyzedBy: raw.analyzedBy ? String(raw.analyzedBy) : "",
        modelId: raw.modelId ? String(raw.modelId) : ""
      };
    }

    function scaleRecipe(rawRecipe, mode, value) {
      const recipe = normalizeRecipe(rawRecipe);
      const safeVal = Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : 1000;
      const baseIng = (recipe.ingredients || []).find(i => i.id === recipe.baseIngredientId) || (recipe.ingredients || [])[0];
      const baseUnit = baseIng ? baseIng.displayUnit : "g";
      const defaultBaseWeight = baseUnit === "pcs" ? 4 : (baseUnit === "ml" ? 500 : 1000);
      const yieldRatio = (recipe.yield && Number(recipe.yield.ratioToBase) > 0) ? Number(recipe.yield.ratioToBase) : 0.65;
      const yieldUnit = (recipe.yield && recipe.yield.unit) ? recipe.yield.unit : "g";

      let baseAmount = safeVal;
      if (mode === "yield") {
        baseAmount = safeVal / yieldRatio;
      }

      const estimatedYield = baseAmount * yieldRatio;
      const scaleFactor = Math.max(0.25, Math.min(4.0, baseAmount / defaultBaseWeight));

      const formatQty = (amount, unit) => {
        if (!Number.isFinite(amount) || amount <= 0) return "—";
        if (unit === "g") {
          if (amount >= 1000) return `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 2).replace(/\.00$/, "")} kg`;
          if (amount < 10) return `${Math.max(1, Math.round(amount))} g`;
          return `${Math.round(amount / 5) * 5} g`;
        }
        if (unit === "ml") {
          if (amount >= 1000) return `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 2).replace(/\.00$/, "")} L`;
          if (amount < 15) return `${Math.max(1, Math.round(amount))} ml`;
          return `${Math.round(amount / 5) * 5} ml`;
        }
        if (unit === "tbsp" || unit === "tsp") {
          const rounded = Math.round(amount * 4) / 4;
          return `${rounded} ${unit}`;
        }
        if (unit === "pcs") {
          const rounded = Math.max(1, Math.round(amount));
          return `${rounded} ${rounded === 1 ? "pc" : "pcs"}`;
        }
        return `${Math.round(amount * 10) / 10} ${unit}`;
      };

      const scaledIngredients = (recipe.ingredients || []).map(ing => {
        if (!ing.scalesLinearly) {
          return {
            ...ing,
            scaledAmount: null,
            formattedAmount: "Taste as you go",
            isTasteAsYouGo: true
          };
        }
        const effectiveRatio = (typeof ing.ratioToBase === "number" && ing.ratioToBase > 0)
          ? ing.ratioToBase
          : (ing.suggestedRatio || 0.05);
        const rawAmount = baseAmount * effectiveRatio;
        return {
          ...ing,
          scaledAmount: rawAmount,
          formattedAmount: formatQty(rawAmount, ing.displayUnit),
          isTasteAsYouGo: false
        };
      });

      // Timers scale sub-linearly with batch size (thermal mass curve)
      const timeMultiplier = Math.pow(scaleFactor, 0.32);
      const scaledSteps = (recipe.steps || []).map(step => {
        const baseSec = Number(step.timerSeconds) || 0;
        const scaledTimerSeconds = baseSec > 0
          ? Math.max(30, Math.round((baseSec * timeMultiplier) / 30) * 30)
          : 0;
        return { ...step, scaledTimerSeconds };
      });

      // Loose pan-size hint
      let panHint = "Medium heavy-bottom kadhai (24–26 cm)";
      const eqGrams = baseUnit === "pcs" ? baseAmount * 150 : baseAmount;
      if (eqGrams <= 450) {
        panHint = "Small heavy-bottom pan or 20 cm kadhai";
      } else if (eqGrams <= 1200) {
        panHint = "Medium wide kadhai or deep pot (24–26 cm)";
      } else if (eqGrams <= 2200) {
        panHint = "Large heavy kadhai / lagan (30–32 cm)";
      } else {
        panHint = "Extra-large 34 cm+ pot — or split into 2 batches for even roasting";
      }

      return {
        mode,
        inputValue: safeVal,
        baseIngredientName: baseIng ? baseIng.name : "Main ingredient",
        baseUnit,
        baseAmount,
        formattedBase: formatQty(baseAmount, baseUnit),
        estimatedYield,
        formattedYield: formatQty(estimatedYield, yieldUnit),
        yieldUnit,
        scaleFactor,
        panHint,
        ingredients: scaledIngredients,
        steps: scaledSteps
      };
    }
