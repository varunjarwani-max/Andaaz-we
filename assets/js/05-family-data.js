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

    /* Original flat-illustration characters. Every relative shares one rig
       (same line weight and proportions) and differs by these parameters. */
    const AVATAR_STYLE = {
      dadi:   { age: "old",   skin: "#C98E64", hair: "#E5E7EB", hairStyle: "bun",    cloth: "#D95D1E", trim: "#FBBF24", outfit: "saree", pattern: "border",  bindi: "dot",   glasses: "round", nose: "",     earrings: "stud",   bangles: ["#F59E0B", "#F59E0B"] },
      nani:   { age: "old",   skin: "#E3B28C", hair: "#F9FAFB", hairStyle: "pallu",  cloth: "#FFF4DC", trim: "#9F1239", outfit: "saree", pattern: "border",  bindi: "tilak", glasses: "rect",  nose: "pin",  earrings: "stud",   bangles: ["#CBD5E1", "#CBD5E1"] },
      mummy:  { age: "mid",   skin: "#B97A52", hair: "#3B2314", hairStyle: "braid",  cloth: "#EA580C", trim: "#FFF7ED", outfit: "saree", pattern: "dots",    bindi: "dot",   glasses: "",      nose: "pin",  earrings: "jhumka", bangles: ["#DC2626", "#F59E0B"] },
      didi:   { age: "young", skin: "#E2B18B", hair: "#1A0F08", hairStyle: "long",   cloth: "#0F766E", trim: "#FDE68A", outfit: "kurta", pattern: "yoke",    bindi: "",      glasses: "",      nose: "",     earrings: "hoop",   bangles: ["#F59E0B"] },
      chachi: { age: "mid",   skin: "#A86B45", hair: "#120A05", hairStyle: "topbun", cloth: "#CA8A04", trim: "#7C2D12", outfit: "saree", pattern: "stripes", bindi: "big",   glasses: "",      nose: "ring", earrings: "jhumka", bangles: ["#7C2D12", "#F59E0B", "#7C2D12"] },
      masi:   { age: "mid",   skin: "#D9A077", hair: "#4A2C1A", hairStyle: "bob",    cloth: "#BE185D", trim: "#FBCFE8", outfit: "kurta", pattern: "paisley", bindi: "small", glasses: "cat",   nose: "",     earrings: "stud",   bangles: ["#F59E0B"] },
      bua:    { age: "older", skin: "#C4855A", hair: "#57534E", hairStyle: "braid",  cloth: "#7F1D1D", trim: "#F59E0B", outfit: "saree", pattern: "check",   bindi: "tilak", glasses: "",      nose: "ring", earrings: "hoop",   bangles: ["#15803D", "#15803D", "#15803D"] }
    };

    function avatarSvgMarkup(relId, expression = "smile", size = 96) {
      const s = AVATAR_STYLE[relId] || AVATAR_STYLE.dadi;
      const ex = ["smile", "stir", "taste"].includes(expression) ? expression : "smile";
      const ink = "#3A2212";
      const lw = `stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;
      const brow = s.age === "old" ? "#9CA3AF" : (s.age === "older" ? "#78716C" : ink);
      const o = [];

      o.push(`<circle cx="48" cy="48" r="48" fill="#FEF3C7"/><circle cx="48" cy="48" r="42" fill="#FDE68A" opacity=".45"/>`);

      // Hair and drape that sit behind the head
      if (s.hairStyle === "bun") o.push(`<circle cx="48" cy="22" r="10" fill="${s.hair}" ${lw}/>`);
      if (s.hairStyle === "topbun") o.push(`<circle cx="48" cy="18" r="9" fill="${s.hair}" ${lw}/><path d="M42 21q6 3 12 0" fill="none" stroke="${s.trim}" stroke-width="1.8"/>`);
      if (s.hairStyle === "pallu") o.push(`<path d="M22 96L25 52C25 17 71 17 71 52L74 96Z" fill="${s.cloth}" ${lw}/>`);
      if (s.hairStyle === "long") o.push(`<path d="M27 46C25 18 71 18 69 46L73 86L23 86Z" fill="${s.hair}" ${lw}/>`);
      if (s.hairStyle === "bob") o.push(`<path d="M27 47C25 19 71 19 69 47L70 62Q66 65 62 61L34 61Q30 65 26 62Z" fill="${s.hair}" ${lw}/>`);

      // Neck, body and outfit
      o.push(`<path d="M42 56L42 70Q48 74 54 70L54 56Z" fill="${s.skin}" ${lw}/>`);
      o.push(`<path d="M14 96C15 76 30 70 48 70C66 70 81 76 82 96Z" fill="${s.cloth}" ${lw}/>`);
      if (s.outfit === "saree") {
        o.push(`<path d="M38 72Q48 80 58 72" fill="none" stroke="${s.trim}" stroke-width="2"/>`);
        o.push(`<path d="M58 71L36 96L48 96L67 74Z" fill="${s.cloth}" ${lw}/>`);
        if (s.pattern === "border" || s.pattern === "check") o.push(`<path d="M58.5 73L38.5 96M65.5 75L46.5 96" stroke="${s.trim}" stroke-width="2.2" fill="none"/>`);
      } else {
        o.push(`<path d="M43 70L48 79L53 70" fill="none" stroke="${s.trim}" stroke-width="2"/>`);
      }
      const dotsAt = (pts, r, fill) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join("");
      if (s.pattern === "border") o.push(`<path d="M17 91Q32 87 37 88" fill="none" stroke="${s.trim}" stroke-width="2"/>`);
      if (s.pattern === "dots") o.push(dotsAt([[24, 86], [31, 80], [27, 93], [70, 84], [73, 92], [44, 90]], 1.3, s.trim));
      if (s.pattern === "stripes") o.push(`<path d="M22 82v13M28 78v17M72 80v15M77 85v10" stroke="${s.trim}" stroke-width="1.5" opacity=".85"/>`);
      if (s.pattern === "check") o.push(`<path d="M18 84H36M16 90H33M24 76v20M30 73v20" stroke="${s.trim}" stroke-width="1" opacity=".55"/>`);
      if (s.pattern === "yoke") o.push(dotsAt([[38, 74], [40.5, 77.5], [44, 80], [52, 80], [55.5, 77.5], [58, 74]], 1.1, s.trim));
      if (s.pattern === "paisley") o.push([[24, 84], [70, 82], [33, 92], [64, 92]].map(([x, y]) => `<path d="M${x} ${y}q3.2-4 0-7.5q-4.2 3.2 0 7.5z" fill="${s.trim}"/>`).join(""));

      // Head
      o.push(`<circle cx="29" cy="47" r="3.4" fill="${s.skin}" ${lw}/><circle cx="67" cy="47" r="3.4" fill="${s.skin}" ${lw}/>`);
      o.push(`<circle cx="48" cy="45" r="19" fill="${s.skin}" ${lw}/>`);
      o.push(s.hairStyle === "bob"
        ? `<path d="M29.5 46C28 20 68 20 66.5 46C62 34 52 31 40 34C35 36 32 40 29.5 46Z" fill="${s.hair}" ${lw}/>`
        : `<path d="M29.5 43C29 21 67 21 66.5 43C62 31 54 29 48 30C42 29 34 31 29.5 43Z" fill="${s.hair}" ${lw}/>`);
      if (relId === "bua") o.push(`<path d="M45 27C41 30 36 34 33.5 40" stroke="#D6D3D1" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);
      if (s.hairStyle === "pallu") o.push(`<path d="M27 47C25 16 71 16 69 47C66 29 30 29 27 47Z" fill="${s.cloth}" ${lw}/><path d="M28.5 42C29 21 67 21 67.5 42" fill="none" stroke="${s.trim}" stroke-width="2.4"/>`);

      // Earrings
      const ear = (x) => s.earrings === "jhumka"
        ? `<circle cx="${x}" cy="50.5" r="1.2" fill="#F59E0B"/><path d="M${x - 2.4} 55.5L${x - 1.2} 52h2.4l1.2 3.5Z" fill="#F59E0B" stroke="${ink}" stroke-width=".8"/>`
        : (s.earrings === "hoop"
          ? `<circle cx="${x}" cy="52.5" r="3" fill="none" stroke="#F59E0B" stroke-width="1.5"/>`
          : `<circle cx="${x}" cy="50.5" r="1.8" fill="#F59E0B"/>`);
      if (s.hairStyle !== "pallu") o.push(ear(29) + ear(67));

      // Age lines
      if (s.age === "old" || s.age === "older") o.push(`<path d="M33.5 45l-2.4-1.3M33.5 47.6l-2.4 1.3M62.5 45l2.4-1.3M62.5 47.6l2.4 1.3" stroke="${ink}" stroke-width=".9" opacity=".55" fill="none"/>`);
      if (s.age === "old") o.push(`<path d="M42 35q6-1.5 12 0M39.5 53q-1.4 3 .6 5.5M56.5 53q1.4 3-.6 5.5" stroke="${ink}" stroke-width=".9" opacity=".45" fill="none"/>`);

      // Brows and eyes per expression
      o.push(`<path d="M37.5 41.5Q41 ${ex === "stir" ? 40.5 : 39.5} 44.5 41M51.5 41Q55 ${ex === "stir" ? 40.5 : 39.5} 58.5 41.5" stroke="${brow}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
      if (ex === "taste") {
        o.push(`<path d="M38 47Q41 44 44 47M52 47Q55 44 58 47" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round"/>`);
      } else if (ex === "stir") {
        o.push(`<ellipse cx="41" cy="47.6" rx="1.8" ry="1.5" fill="${ink}"/><ellipse cx="55" cy="47.6" rx="1.8" ry="1.5" fill="${ink}"/><path d="M38 46.2h6M52 46.2h6" stroke="${ink}" stroke-width="1.3" stroke-linecap="round"/>`);
      } else {
        o.push(`<ellipse cx="41" cy="46" rx="1.9" ry="2.3" fill="${ink}"/><ellipse cx="55" cy="46" rx="1.9" ry="2.3" fill="${ink}"/><circle cx="41.7" cy="45.2" r=".6" fill="#fff"/><circle cx="55.7" cy="45.2" r=".6" fill="#fff"/>`);
      }

      // Glasses
      if (s.glasses === "round") o.push(`<g fill="#fff" fill-opacity=".2" stroke="#5C3A21" stroke-width="1.5"><circle cx="41" cy="46" r="5.2"/><circle cx="55" cy="46" r="5.2"/></g><path d="M46.2 46h3.6" stroke="#5C3A21" stroke-width="1.5"/>`);
      if (s.glasses === "rect") o.push(`<g fill="#fff" fill-opacity=".2" stroke="#374151" stroke-width="1.5"><rect x="35.5" y="42.3" width="11" height="7.6" rx="2"/><rect x="49.5" y="42.3" width="11" height="7.6" rx="2"/></g><path d="M46.5 45.5h3" stroke="#374151" stroke-width="1.5"/>`);
      if (s.glasses === "cat") o.push(`<g fill="#fff" fill-opacity=".2" stroke="#831843" stroke-width="1.6" stroke-linejoin="round"><path d="M34 41.5L46 42.5Q46.5 49 41 49.5Q35.5 49 35 44.5Z"/><path d="M62 41.5L50 42.5Q49.5 49 55 49.5Q60.5 49 61 44.5Z"/></g><path d="M46 44h4" stroke="#831843" stroke-width="1.5"/>`);

      // Nose, jewellery, bindi
      o.push(`<path d="M48.5 47.5Q47 51 49.5 52" fill="none" stroke="${ink}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`);
      if (s.nose === "pin") o.push(`<circle cx="51.2" cy="51" r="1.1" fill="#FDE68A" stroke="#F59E0B" stroke-width=".6"/>`);
      if (s.nose === "ring") o.push(`<path d="M51 51.3a2.6 2.6 0 1 1-1.2 4" fill="none" stroke="#F59E0B" stroke-width="1.2"/>`);
      if (s.bindi === "dot") o.push(`<circle cx="48" cy="37.5" r="1.8" fill="#B91C1C"/>`);
      if (s.bindi === "small") o.push(`<circle cx="48" cy="38" r="1.2" fill="#1F2937"/>`);
      if (s.bindi === "big") o.push(`<circle cx="48" cy="37.5" r="2.6" fill="#9F1239"/>`);
      if (s.bindi === "tilak") o.push(`<rect x="47.2" y="33.5" width="1.6" height="5.2" rx=".8" fill="#B91C1C"/>`);

      // Cheeks and mouth
      o.push(`<circle cx="36" cy="53" r="3.2" fill="#F97316" opacity="${ex === "taste" ? .45 : .22}"/><circle cx="60" cy="53" r="3.2" fill="#F97316" opacity="${ex === "taste" ? .45 : .22}"/>`);
      if (ex === "taste") o.push(`<path d="M43.5 56Q48 62 52.5 56Z" fill="#7C2D12" stroke="#6B3418" stroke-width="1.2" stroke-linejoin="round"/>`);
      else if (ex === "stir") o.push(`<path d="M45.5 57Q48 58.6 50.5 57" fill="none" stroke="#6B3418" stroke-width="1.8" stroke-linecap="round"/>`);
      else o.push(`<path d="M43 56.5Q48 60.5 53 56.5" fill="none" stroke="#6B3418" stroke-width="1.8" stroke-linecap="round"/>`);

      // Hair falling in front of the shoulders
      if (s.hairStyle === "braid") o.push(`<g fill="${s.hair}" ${lw}><ellipse cx="64" cy="63" rx="4" ry="5"/><ellipse cx="65" cy="71" rx="4" ry="5"/><ellipse cx="66" cy="79" rx="3.6" ry="4.6"/><ellipse cx="66.5" cy="86" rx="3.2" ry="4"/></g><circle cx="66.5" cy="91" r="2" fill="${s.trim}" stroke="${ink}" stroke-width="1"/>`);
      if (s.hairStyle === "long") o.push(`<path d="M29 44C27 60 29 74 24 86L33 86C35 72 34 58 33 48ZM67 44C69 60 67 74 72 86L63 86C61 72 62 58 63 48Z" fill="${s.hair}" ${lw}/>`);

      // Arm with bangles: resting, holding a ladle, or tasting from a spoon
      const arm = ex === "taste" ? "M28 97L33 74L40 65" : "M26 97L31 85";
      o.push(`<path d="${arm}" fill="none" stroke="${ink}" stroke-width="9.6" stroke-linecap="round" stroke-linejoin="round"/><path d="${arm}" fill="none" stroke="${s.skin}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>`);
      const bangleY = ex === "taste" ? 80 : 92;
      o.push(s.bangles.map((c, i) => `<path d="M${ex === "taste" ? 29.4 : 26.8} ${bangleY - i * 2.3}h6.8" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`).join(""));
      if (ex === "stir") o.push(`<path d="M33 82L45 93" stroke="#8B5A2B" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="46" cy="94" rx="3.4" ry="2" fill="#6B3E1F"/>`);
      if (ex === "taste") o.push(`<path d="M42 62L46.5 58.6" stroke="#8B5A2B" stroke-width="2" stroke-linecap="round"/><ellipse cx="47.6" cy="58" rx="2.2" ry="1.4" fill="#6B3E1F"/>`);
      o.push(ex === "taste"
        ? `<circle cx="40.5" cy="64" r="4" fill="${s.skin}" ${lw}/>`
        : `<circle cx="31" cy="84" r="4.4" fill="${s.skin}" ${lw}/>`);

      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}">${o.join("")}</svg>`;
    }

    function makeAvatarSvg(relId, expression = "smile") {
      return `data:image/svg+xml;utf8,${encodeURIComponent(avatarSvgMarkup(relId, expression))}`;
    }

    function svgToPngDataUrl(svgMarkup, size = 256) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          canvas.getContext("2d").drawImage(img, 0, 0, size, size);
          resolve(canvas.toDataURL("image/png"));
        };
        img.onerror = () => reject(new Error("Could not rasterise SVG"));
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
      });
    }

    function avatarToPngDataUrl(relId, size = 256) {
      return svgToPngDataUrl(avatarSvgMarkup(relId, "smile", size), size);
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
