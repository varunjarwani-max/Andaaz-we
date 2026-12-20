/* Andaaz Se — frontend script 05 of 14: Family metadata, SVG avatars and seed data
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       5. FAMILY METADATA, SVG AVATARS & SEED DATA (Priya vs Rohan)
       ========================================================================= */

    const RELATIVE_META = {
      dadi:   { id: "dadi",   name: "Dadi",   accent: "#D95D1E", hair: "#E5E7EB", saree: "#C2410C", skin: "#D9A077", glasses: true,  defaultQuote: "Haath ka swaad naap-tol se nahi, pyaar aur sabr se aata hai." },
      nani:   { id: "nani",   name: "Nani",   accent: "#B45309", hair: "#D1D5DB", saree: "#D97706", skin: "#E0AC84", glasses: true,  defaultQuote: "Jab khushboo poori rasoi mein fail jaye, samjho khana taiyaar hai." },
      mummy:  { id: "mummy",  name: "Mummy",  accent: "#9A3412", hair: "#29180D", saree: "#EA580C", skin: "#D69B72", glasses: false, defaultQuote: "Tadka achha ho toh saada dal bhi daawat ban jaati hai." },
      didi:   { id: "didi",   name: "Didi",   accent: "#B91C1C", hair: "#1F120A", saree: "#DC2626", skin: "#E2B18B", glasses: false, defaultQuote: "One-pot winter comfort, zero fuss." },
      chachi: { id: "chachi", name: "Chachi", accent: "#A16207", hair: "#2B1B11", saree: "#CA8A04", skin: "#D5996F", glasses: false, defaultQuote: "Achaar aur parathe mein ghee ki kanjoosi mat karna!" },
      masi:   { id: "masi",   name: "Masi",   accent: "#9F1239", hair: "#2C1910", saree: "#BE123C", skin: "#DFA882", glasses: true,  defaultQuote: "Chai bina adrak aur elaichi ke adhoori hai." },
      bua:    { id: "bua",    name: "Bua",    accent: "#7C2D12", hair: "#3B2314", saree: "#9A3412", skin: "#D4966C", glasses: false, defaultQuote: "Sardiyon ka asli maza dhoop mein baith kar halwa khane mein hai." }
    };
    const RELATIVE_ORDER = ["dadi", "nani", "mummy", "didi", "chachi", "masi", "bua"];

    function makeAvatarSvg(relId) {
      const m = RELATIVE_META[relId] || RELATIVE_META.dadi;
      return `data:image/svg+xml;utf8,${encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
          <rect width="96" height="96" rx="48" fill="#FEF3C7"/>
          <circle cx="48" cy="48" r="44" fill="#FDE68A" opacity="0.45"/>
          <path d="M16 94 C18 70, 78 70, 80 94 Z" fill="${m.saree}"/>
          <path d="M26 75 Q48 86 70 75" fill="none" stroke="#FBBF24" stroke-width="2.5" opacity="0.8"/>
          <circle cx="48" cy="30" r="14" fill="${m.hair}"/>
          <circle cx="48" cy="46" r="20" fill="${m.skin}"/>
          <path d="M28 44 C28 24, 68 24, 68 44 C64 34, 32 34, 28 44 Z" fill="${m.hair}"/>
          <circle cx="48" cy="41" r="2" fill="#B91C1C"/>
          <circle cx="41" cy="48" r="2.2" fill="#311C0E"/>
          <circle cx="55" cy="48" r="2.2" fill="#311C0E"/>
          ${m.glasses ? `<circle cx="41" cy="48" r="5.5" fill="none" stroke="#78350F" stroke-width="1.6"/><circle cx="55" cy="48" r="5.5" fill="none" stroke="#78350F" stroke-width="1.6"/><line x1="46.5" y1="48" x2="49.5" y2="48" stroke="#78350F" stroke-width="1.6"/>` : ""}
          <path d="M42 56 Q48 61 54 56" fill="none" stroke="#6B3418" stroke-width="2" stroke-linecap="round"/>
          <circle cx="35" cy="53" r="3" fill="#F97316" opacity="0.22"/>
          <circle cx="61" cy="53" r="3" fill="#F97316" opacity="0.22"/>
        </svg>
      `)}`;
    }

    function buildSeedAccounts() {
      const makeRelativesMap = () => {
        const map = {};
        RELATIVE_ORDER.forEach(id => {
          map[id] = {
            relativeId: id,
            name: RELATIVE_META[id].name,
            quote: RELATIVE_META[id].defaultQuote,
            photo: makeAvatarSvg(id)
          };
        });
        return map;
      };

      // Priya's lived-in cookbook: Dadi (3 recipes) + Mummy (2 recipes)
      const gajarExtracted = mockExtract(SAMPLE_TRANSCRIPTS.gajar_halwa.segments, "dadi", "uploads/priya/dadi-gajar-halwa.mp4");
      gajarExtracted.recipe.recipeId = "priya_dadi_gajar";
      gajarExtracted.recipe.createdAt = "2026-12-12T11:20:00Z";
      // Keep only sugar & yield as open questions for a crisp demo
      gajarExtracted.recipe.ingredients = gajarExtracted.recipe.ingredients.map(i =>
        (i.id === "ghee" || i.id === "milk") ? { ...i, vague: false } : i
      );
      gajarExtracted.recipe.openQuestions = [
        { id: "q-yield", question: "About how much did this make?", field: "yield" },
        { id: "q-sugar", question: "How much sugar did she use?", field: "ingredient:sugar" }
      ];
      gajarExtracted.recipe.confidence = 0.74;

      const methiThepla = {
        recipeId: "priya_dadi_thepla",
        relativeId: "dadi",
        title: "Dadi's Soft Methi Thepla",
        dish: "Methi Thepla",
        createdAt: "2026-12-08T08:15:00Z",
        sourceS3Key: "uploads/priya/dadi-methi-thepla.mp4",
        baseIngredientId: "wheat_flour",
        ingredients: [
          { id: "wheat_flour", name: "Whole wheat flour (atta)", ratioToBase: 1.0, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 1.0, scalesLinearly: true, note: "Sifted" },
          { id: "methi", name: "Fresh fenugreek leaves (methi), finely chopped", ratioToBase: 0.4, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 0.4, scalesLinearly: true, note: "Wash well and pat dry" },
          { id: "curd", name: "Thick dahi (yogurt)", ratioToBase: 0.25, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 0.25, scalesLinearly: true, note: "Keeps theplas soft for 3 days" },
          { id: "oil", name: "Peanut oil (moyan + roasting)", ratioToBase: 0.12, displayUnit: "ml", vague: false, vagueQuote: "", suggestedRatio: 0.12, scalesLinearly: true, note: "Half in dough, half on tawa" },
          { id: "spices", name: "Turmeric, ajwain, sesame seeds, green chilli-ginger & salt", ratioToBase: 0.03, displayUnit: "tsp", vague: false, vagueQuote: "", suggestedRatio: 0.03, scalesLinearly: false, note: "Crush ajwain between palms" }
        ],
        yield: { ratioToBase: 0.04, unit: "pcs", statedInVideo: true },
        steps: [
          { n: 1, text: "Rub oil and spices into the wheat flour and chopped methi before adding dahi.", originalQuote: "Pehle sookhe aate mein methi, masale aur moyan achhe se mila lo.", startSec: 15, timerSeconds: 180, sensoryCue: "Flour holds light crumbly shape when pressed" },
          { n: 2, text: "Knead into a soft, pliable dough with dahi and splashes of warm water. Rest 15 minutes.", originalQuote: "Dahi se naram aata goondh lo, sakht nahi hona chahiye.", startSec: 70, timerSeconds: 900, sensoryCue: "Smooth, non-sticky dough that springs back gently" },
          { n: 3, text: "Roll thin circles and roast on a hot tawa with light oil until golden brown spots appear on both sides.", originalQuote: "Patla bel kar tez tave par dono taraf sunehri chittiyan aane tak seko.", startSec: 165, timerSeconds: 120, sensoryCue: "Golden brown spots; stays soft when folded" }
        ],
        lookForThis: [
          { cue: "Dough feels softer than poori dough — never stiff", atStep: 2 },
          { cue: "Golden brown spots (sunehri chittiyan) in under 45 seconds per side", atStep: 3 }
        ],
        confidence: 0.94,
        openQuestions: []
      };

      const masalaChai = {
        recipeId: "priya_dadi_chai",
        relativeId: "dadi",
        title: "Dadi's Winter Adrak Masala Chai",
        dish: "Adrak Masala Chai",
        createdAt: "2026-12-03T17:10:00Z",
        sourceS3Key: "uploads/priya/dadi-masala-chai.mp4",
        baseIngredientId: "milk",
        ingredients: [
          { id: "milk", name: "Full-cream milk", ratioToBase: 1.0, displayUnit: "ml", vague: false, vagueQuote: "", suggestedRatio: 1.0, scalesLinearly: true, note: "Room temperature or chilled" },
          { id: "water", name: "Water", ratioToBase: 0.6, displayUnit: "ml", vague: false, vagueQuote: "", suggestedRatio: 0.6, scalesLinearly: true, note: "Boils the ginger and tea first" },
          { id: "tea_leaves", name: "Assam CTC tea leaves", ratioToBase: 0.03, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 0.03, scalesLinearly: true, note: "About 1 tsp per cup" },
          { id: "sugar", name: "Sugar", ratioToBase: 0.04, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 0.04, scalesLinearly: true, note: "Add before final boil" },
          { id: "adrak_elaichi", name: "Freshly pounded ginger & green cardamom", ratioToBase: 0.02, displayUnit: "tsp", vague: false, vagueQuote: "", suggestedRatio: 0.02, scalesLinearly: false, note: "Pound in mortar — never grate" }
        ],
        yield: { ratioToBase: 1.35, unit: "ml", statedInVideo: true },
        steps: [
          { n: 1, text: "Bring water and freshly pounded ginger-cardamom to a rolling boil for 2 minutes.", originalQuote: "Paani mein koota hua adrak aur elaichi do minute khoob ubalo.", startSec: 10, timerSeconds: 120, sensoryCue: "Sharp ginger vapour rises with steam" },
          { n: 2, text: "Add tea leaves and simmer until the liquor turns deep amber.", originalQuote: "Chai patti daal kar gehra rang aane do.", startSec: 68, timerSeconds: 90, sensoryCue: "Deep coppery-red liquor" },
          { n: 3, text: "Pour in milk and sugar; let it rise twice on medium-low heat, then strain hot.", originalQuote: "Doodh aur cheeni daal kar do ubaal aane do, phir chhaan lo.", startSec: 135, timerSeconds: 180, sensoryCue: "Creamy biscuit-brown colour with velvety froth" }
        ],
        lookForThis: [
          { cue: "Boil ginger before adding milk so the milk never curdles", atStep: 1 },
          { cue: "Warm biscuit-brown colour after the second rise", atStep: 3 }
        ],
        confidence: 0.96,
        openQuestions: []
      };

      const dalExtracted = mockExtract(SAMPLE_TRANSCRIPTS.dal_tadka.segments, "mummy", "uploads/priya/mummy-dal-tadka.mp4");
      dalExtracted.recipe.recipeId = "priya_mummy_dal";
      dalExtracted.recipe.createdAt = "2026-12-14T19:45:00Z";
      dalExtracted.recipe.confidence = 0.72;

      const alooGobhi = {
        recipeId: "priya_mummy_aloogobhi",
        relativeId: "mummy",
        title: "Mummy's Winter Aloo Gobhi",
        dish: "Aloo Gobhi",
        createdAt: "2026-12-06T13:05:00Z",
        sourceS3Key: "uploads/priya/mummy-aloo-gobhi.mp4",
        baseIngredientId: "gobhi",
        ingredients: [
          { id: "gobhi", name: "Fresh cauliflower florets (gobhi)", ratioToBase: 1.0, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 1.0, scalesLinearly: true, note: "Medium bite-size florets" },
          { id: "aloo", name: "Potatoes, cubed", ratioToBase: 0.5, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 0.5, scalesLinearly: true, note: "Cut slightly smaller than florets" },
          { id: "oil", name: "Mustard oil", ratioToBase: 0.08, displayUnit: "ml", vague: false, vagueQuote: "", suggestedRatio: 0.08, scalesLinearly: true, note: "Heat to light smoke first" },
          { id: "spices", name: "Jeera, ginger juliennes, turmeric, coriander powder, amchoor & salt", ratioToBase: 0.02, displayUnit: "tsp", vague: false, vagueQuote: "", suggestedRatio: 0.02, scalesLinearly: false, note: "Add amchoor only after potatoes soften" }
        ],
        yield: { ratioToBase: 1.15, unit: "g", statedInVideo: true },
        steps: [
          { n: 1, text: "Heat mustard oil until lightly smoking, lower flame, and crackle cumin with ginger.", originalQuote: "Sarson ka tel dhuaan aane tak garam karo, phir jeera aur adrak daalo.", startSec: 14, timerSeconds: 90, sensoryCue: "Pungent raw mustard smell mellows out" },
          { n: 2, text: "Toss in potatoes and cauliflower with turmeric and salt. Cover and steam-roast on low heat without water.", originalQuote: "Bina paani ke dheemi aanch par dhak kar pakao, beech-beech mein chalate raho.", startSec: 75, timerSeconds: 900, sensoryCue: "Crisp golden edges on florets; knife slides into potato" },
          { n: 3, text: "Uncover, dust with coriander powder and amchoor, and crisp for 2 minutes on medium flame.", originalQuote: "Aakhir mein dhaniya aur amchoor daal kar khula bhun lo.", startSec: 230, timerSeconds: 120, sensoryCue: "Dry, lightly charred edges with tangy aroma" }
        ],
        lookForThis: [
          { cue: "Cook without adding water so florets roast instead of turning mushy", atStep: 2 },
          { cue: "Add amchoor only after potatoes are completely tender", atStep: 3 }
        ],
        confidence: 0.95,
        openQuestions: []
      };

      return {
        priya: {
          accountId: "priya",
          displayName: "Priya",
          relatives: makeRelativesMap(),
          recipes: [gajarExtracted.recipe, methiThepla, masalaChai, dalExtracted.recipe, alooGobhi],
          lastBts: {
            recipeTitle: gajarExtracted.recipe.title,
            s3Key: gajarExtracted.recipe.sourceS3Key,
            ...gajarExtracted.behindTheScenes
          }
        },
        rohan: {
          accountId: "rohan",
          displayName: "Rohan",
          relatives: makeRelativesMap(),
          recipes: [],
          lastBts: null
        }
      };
    }
