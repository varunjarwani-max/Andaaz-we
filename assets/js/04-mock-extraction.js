/* Andaaz Se — frontend script 04 of 14: Mock extraction engine (sample transcripts, mockExtract)
   Classic script: shares one global scope with the other numbered scripts,
   so the load order in index.html matters. */

    /* =========================================================================
       4. MOCK EXTRACTION ENGINE (Works on ANY Hinglish/English transcript)
       ========================================================================= */

    const SAMPLE_TRANSCRIPTS = {
      gajar_halwa: {
        label: "Dadi's Gajar ka Halwa (Winter Sweet)",
        relativeId: "dadi",
        dish: "Gajar ka Halwa",
        durationSec: 455,
        segments: [
          { startSec: 12, text: "Pehle gajar ko achhe se kaddukas kar lo, bahut baarik nahi." },
          { startSec: 45, text: "Ghee garam karo, thoda sa, itna ki gajar ko chhu jaye." },
          { startSec: 90, text: "Gajar ko tab tak bhuno jab tak uska rang gehra ho jaye aur kachchi khushboo chali jaye." },
          { startSec: 190, text: "Ab doodh daalo, itna ki gajar doob na jaye, bas dhak jaye." },
          { startSec: 340, text: "Jab doodh sookhne lage aur halwa kadhai chhodne lage, tab cheeni daalo, mithaas apne hisaab se." },
          { startSec: 425, text: "Upar se elaichi aur thode kaju-badam." }
        ]
      },
      dal_tadka: {
        label: "Mummy's Winter Dal Tadka (Savoury)",
        relativeId: "mummy",
        dish: "Dal Tadka",
        durationSec: 390,
        segments: [
          { startSec: 10, text: "Toor dal ko do-teen baar achhe se dho kar pandrah minute bhigo do." },
          { startSec: 52, text: "Cooker mein dal, paani itna ki do ungli upar rahe, thodi haldi aur namak swaad anusaar daal kar teen seeti lagao." },
          { startSec: 145, text: "Tadka pan mein ghee garam karo, thoda sa, aur jeera daalo jab tak chatakne lage." },
          { startSec: 210, text: "Ab chutki bhar hing, kata hua lehsun aur pyaaz daal kar sunehra hone tak bhuno." },
          { startSec: 295, text: "Tamatar aur lal mirch daalo jab tak masala tel chhod de." },
          { startSec: 355, text: "Garam tadka dal par daalo, upar se hara dhaniya aur thoda nimbu nichod do." }
        ]
      }
    };

    const VAGUE_PATTERNS = [
      "thoda sa", "thodi", "thode", "apne hisaab se", "andaaz se",
      "swaad anusaar", "chutki bhar", "itna ki", "bas dhak jaye", "do ungli upar"
    ];

    function parseRawTranscriptText(rawText) {
      const lines = rawText.split(/\n+/).map(l => l.trim()).filter(Boolean);
      let cursor = 10;
      return lines.map(line => {
        const match = line.match(/^(\d{1,2}):(\d{2})\s*["']?(.+?)["']?$/);
        if (match) {
          const sec = parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
          cursor = sec + 45;
          return { startSec: sec, text: match[3].replace(/^["']|["']$/g, "") };
        }
        const seg = { startSec: cursor, text: line.replace(/^["']|["']$/g, "") };
        cursor += 45;
        return seg;
      });
    }

    function mockExtract(transcriptInput, relativeId = "dadi", sourceS3Key = "") {
      const segments = Array.isArray(transcriptInput)
        ? transcriptInput
        : parseRawTranscriptText(String(transcriptInput || ""));

      const fullText = segments.map(s => s.text).join(" ").toLowerCase();
      const recipeId = "rec_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      const createdAt = new Date().toISOString();

      // Detect vague spots for Behind the Scenes amber highlighting
      const vagueSpots = [];
      segments.forEach(seg => {
        const lower = seg.text.toLowerCase();
        VAGUE_PATTERNS.forEach(pat => {
          if (lower.includes(pat)) {
            vagueSpots.push({ startSec: seg.startSec, phrase: pat, context: seg.text });
          }
        });
      });

      // Check if yield is explicitly stated
      const yieldMatch = fullText.match(/(?:makes|banta hai|nikalta hai|banega)\s*(?:about|lagbhag)?\s*(\d+(?:\.\d+)?)\s*(g|kg|ml|l|bowls|katori|pcs)/i);
      const statedInVideo = Boolean(yieldMatch);

      // Dish detection rules
      const isGajar = /gajar|halwa|kaddukas/.test(fullText);
      const isDal = /dal|tadka|toor|hing|jeera|seeti/.test(fullText);
      const isChai = /chai|adrak|patti|ubal/.test(fullText);
      const isPaneer = /paneer|palak|makhan|kasuri/.test(fullText);

      let dish = "Home-Style Family Dish";
      let title = "Family Special Recipe";
      let baseIngredientId = "main_base";
      let ingredients = [];
      let yieldObj = { ratioToBase: statedInVideo ? 0.65 : null, unit: "g", statedInVideo };
      let steps = [];
      let lookForThis = [];
      let openQuestions = [];

      const relName = RELATIVE_META[relativeId]?.name || "Dadi";

      if (isGajar) {
        dish = "Gajar ka Halwa";
        title = `${relName}'s Winter Gajar ka Halwa`;
        baseIngredientId = "carrots";
        yieldObj = { ratioToBase: statedInVideo ? 0.6 : null, unit: "g", statedInVideo };
        ingredients = [
          { id: "carrots", name: "Red winter carrots, medium-grated", ratioToBase: 1.0, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 1.0, scalesLinearly: true, note: "Grate on medium holes, not too fine" },
          { id: "ghee", name: "Desi ghee", ratioToBase: 0.06, displayUnit: "g", vague: /ghee.*thoda|thoda sa.*ghee|itna ki gajar/.test(fullText), vagueQuote: "thoda sa, itna ki gajar ko chhu jaye", suggestedRatio: 0.06, scalesLinearly: true, note: "Just enough to coat the grated carrots" },
          { id: "milk", name: "Full-cream milk", ratioToBase: 1.0, displayUnit: "ml", vague: /doodh.*itna ki|bas dhak jaye/.test(fullText), vagueQuote: "itna ki gajar doob na jaye, bas dhak jaye", suggestedRatio: 1.0, scalesLinearly: true, note: "Level with carrots, not submerged" },
          { id: "sugar", name: "Sugar", ratioToBase: 0.18, displayUnit: "g", vague: /cheeni|mithaas apne hisaab/.test(fullText), vagueQuote: "mithaas apne hisaab se", suggestedRatio: 0.18, scalesLinearly: true, note: "Adjust after milk reduces" },
          { id: "cardamom", name: "Green cardamom powder (elaichi)", ratioToBase: 0.004, displayUnit: "tsp", vague: false, vagueQuote: "", suggestedRatio: 0.004, scalesLinearly: false, note: "Freshly pounded seeds give best aroma" },
          { id: "nuts", name: "Chopped cashews & almonds (kaju-badam)", ratioToBase: 0.04, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 0.04, scalesLinearly: true, note: "Lightly roasted in ghee if desired" }
        ];
        const stepTemplates = [
          { text: "Wash, peel, and grate the red carrots on the medium side of a box grater — avoid grating them too fine so the halwa keeps a soft bite.", timerSeconds: 300, sensoryCue: "Distinct medium carrot ribbons, not watery pulp" },
          { text: "Warm the desi ghee in a wide heavy-bottom kadhai over medium-low heat until melted and glossy.", timerSeconds: 90, sensoryCue: "Ghee shimmers gently without smoking" },
          { text: "Add the grated carrots and sauté patiently, stirring every 2 minutes, until the colour deepens and the raw carrot smell vanishes.", timerSeconds: 600, sensoryCue: "Deep ruby-orange colour and sweet roasted aroma (raw smell gone)" },
          { text: "Pour in the full-cream milk so it just covers the carrot layer. Simmer uncovered on medium heat, stirring often.", timerSeconds: 1200, sensoryCue: "Milk sits level with carrots; gentle bubbling around the edges" },
          { text: "Once the milk has mostly absorbed and the halwa begins pulling away from the sides of the kadhai, fold in the sugar and cook until glossy again.", timerSeconds: 480, sensoryCue: "Halwa leaves the sides of the kadhai in a cohesive mass" },
          { text: "Finish with freshly crushed green cardamom and chopped cashews and almonds. Serve warm.", timerSeconds: 120, sensoryCue: "Warm floral cardamom scent rising with steam" }
        ];
        steps = segments.map((seg, idx) => {
          const tpl = stepTemplates[idx] || { text: seg.text, timerSeconds: 180, sensoryCue: "Watch texture and aroma closely" };
          return { n: idx + 1, text: tpl.text, originalQuote: seg.text, startSec: seg.startSec, timerSeconds: tpl.timerSeconds, sensoryCue: tpl.sensoryCue };
        });
        lookForThis = [
          { cue: "Carrots turn a deeper ruby-orange and the raw smell disappears completely", atStep: Math.min(3, steps.length) },
          { cue: "Milk just covers the carrots without drowning them", atStep: Math.min(4, steps.length) },
          { cue: "Milk dries down and the halwa starts leaving the sides of the kadhai", atStep: Math.min(5, steps.length) }
        ];
      } else if (isDal) {
        dish = "Dal Tadka";
        title = `${relName}'s Comfort Dal Tadka`;
        baseIngredientId = "toor_dal";
        yieldObj = { ratioToBase: statedInVideo ? 3.2 : null, unit: "ml", statedInVideo };
        ingredients = [
          { id: "toor_dal", name: "Toor dal (split pigeon peas)", ratioToBase: 1.0, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 1.0, scalesLinearly: true, note: "Wash 2–3 times and soak 15 minutes" },
          { id: "water", name: "Water for pressure cooking", ratioToBase: 3.0, displayUnit: "ml", vague: /do ungli|itna ki/.test(fullText), vagueQuote: "paani itna ki do ungli upar rahe", suggestedRatio: 3.0, scalesLinearly: true, note: "About 2 knuckles above the soaked dal" },
          { id: "ghee", name: "Desi ghee for tadka", ratioToBase: 0.12, displayUnit: "g", vague: /ghee.*thoda|thoda sa/.test(fullText), vagueQuote: "thoda sa ghee", suggestedRatio: 0.12, scalesLinearly: true, note: "Heated gently in a tadka pan" },
          { id: "onion_tomato", name: "Finely chopped onion, tomato & garlic", ratioToBase: 0.85, displayUnit: "g", vague: false, vagueQuote: "", suggestedRatio: 0.85, scalesLinearly: true, note: "1 medium onion, 1 ripe tomato, 4 cloves garlic per 200 g dal" },
          { id: "spices", name: "Turmeric, cumin (jeera), hing & red chilli", ratioToBase: 0.02, displayUnit: "tsp", vague: false, vagueQuote: "", suggestedRatio: 0.02, scalesLinearly: false, note: "Bloom jeera and a pinch of hing in warm ghee" },
          { id: "salt", name: "Salt & fresh coriander-lemon finish", ratioToBase: 0.02, displayUnit: "tsp", vague: false, vagueQuote: "", suggestedRatio: 0.02, scalesLinearly: false, note: "Adjust right before serving" }
        ];
        const stepTemplates = [
          { text: "Rinse the toor dal 2–3 times until the water runs mostly clear, then soak for 15 minutes.", timerSeconds: 900, sensoryCue: "Dal grains look slightly plump and pale" },
          { text: "Add dal, water (about two knuckles above the dal), turmeric, and salt to a pressure cooker. Cook for 3 whistles on medium flame.", timerSeconds: 720, sensoryCue: "Dal turns creamy and soft enough to mash with a spoon" },
          { text: "Heat ghee in a small tadka pan and add cumin seeds until they crackle and turn fragrant.", timerSeconds: 60, sensoryCue: "Jeera crackles briskly and turns nutty brown" },
          { text: "Add a pinch of hing, chopped garlic, and onions. Sauté until golden brown around the edges.", timerSeconds: 240, sensoryCue: "Onions turn warm golden and garlic loses raw sharpness" },
          { text: "Stir in chopped tomatoes and red chilli powder; cook until the masala softens and ghee separates along the edges.", timerSeconds: 300, sensoryCue: "Masala releases ghee along the pan edges (tel chhod de)" },
          { text: "Pour the sizzling tadka over the hot dal, garnish with fresh coriander, and squeeze lemon juice right before serving.", timerSeconds: 60, sensoryCue: "Loud sizzle and bright garlicky aroma" }
        ];
        steps = segments.map((seg, idx) => {
          const tpl = stepTemplates[idx] || { text: seg.text, timerSeconds: 180, sensoryCue: "Simmer until well combined" };
          return { n: idx + 1, text: tpl.text, originalQuote: seg.text, startSec: seg.startSec, timerSeconds: tpl.timerSeconds, sensoryCue: tpl.sensoryCue };
        });
        lookForThis = [
          { cue: "Water sits two knuckles above the soaked dal", atStep: Math.min(2, steps.length) },
          { cue: "Cumin seeds crackle (chatakne lage) before adding garlic", atStep: Math.min(3, steps.length) },
          { cue: "Tomato masala releases ghee along the edges (tel chhod de)", atStep: Math.min(5, steps.length) }
        ];
      } else {
        // Generic rule-based extractor for ANY dish transcript
        dish = isChai ? "Adrak Masala Chai" : (isPaneer ? "Homestyle Paneer Curry" : "Homestyle Kitchen Dish");
        title = `${relName}'s ${dish}`;
        baseIngredientId = isChai ? "milk" : (isPaneer ? "paneer" : "main_veg");
        const baseName = isChai ? "Whole milk" : (isPaneer ? "Fresh paneer cubes" : "Primary base ingredient");
        const baseUnit = isChai ? "ml" : "g";
        yieldObj = { ratioToBase: statedInVideo ? 1.2 : null, unit: isChai ? "ml" : "g", statedInVideo };

        ingredients = [
          { id: baseIngredientId, name: baseName, ratioToBase: 1.0, displayUnit: baseUnit, vague: false, vagueQuote: "", suggestedRatio: 1.0, scalesLinearly: true, note: "Primary anchor ingredient" },
          { id: "fat_liquid", name: isChai ? "Water" : "Oil or desi ghee", ratioToBase: isChai ? 0.5 : 0.08, displayUnit: isChai ? "ml" : "g", vague: /thoda|itna ki|andaaz/.test(fullText), vagueQuote: "thoda sa", suggestedRatio: isChai ? 0.5 : 0.08, scalesLinearly: true, note: "Estimated from transcript phrasing" },
          { id: "seasoning", name: isChai ? "Crushed ginger, tea leaves & sugar" : "Salt & aromatic spices", ratioToBase: 0.04, displayUnit: "tsp", vague: /apne hisaab|swaad/.test(fullText), vagueQuote: "apne hisaab se", suggestedRatio: 0.04, scalesLinearly: false, note: "Adjust to taste" }
        ];
        steps = segments.map((seg, idx) => ({
          n: idx + 1,
          text: `Step ${idx + 1}: Follow ${relName}'s cue — ${seg.text}`,
          originalQuote: seg.text,
          startSec: seg.startSec,
          timerSeconds: 180,
          sensoryCue: /rang|khushboo|sookh|chatak|sunehra|ubal/i.test(seg.text)
            ? seg.text
            : "Check aroma and texture before moving on"
        }));
        lookForThis = steps
          .filter(s => /rang|khushboo|sookh|chatak|sunehra|ubal|golden|brown/i.test(s.originalQuote))
          .map(s => ({ cue: s.originalQuote, atStep: s.n }));
        if (!lookForThis.length && steps.length) {
          lookForThis.push({ cue: "Watch for colour deepening and raw aroma disappearing", atStep: Math.min(2, steps.length) });
        }
      }

      // Build open questions strictly for unstated yield + vague linear ingredients
      if (!yieldObj.statedInVideo) {
        openQuestions.push({
          id: "q-yield",
          question: "About how much did this make?",
          field: "yield"
        });
      }
      ingredients.forEach(ing => {
        if (ing.vague && ing.scalesLinearly) {
          const shortName = ing.name.split(",")[0].split("(")[0].trim().toLowerCase();
          openQuestions.push({
            id: `q-${ing.id}`,
            question: `How much ${shortName} did she use?`,
            field: `ingredient:${ing.id}`
          });
        }
      });

      const confidence = Math.max(0.45, Math.min(0.98, Number((0.96 - openQuestions.length * 0.11).toFixed(2))));

      return {
        recipe: {
          recipeId,
          relativeId,
          title,
          dish,
          createdAt,
          sourceS3Key: sourceS3Key || `uploads/mock/${recipeId}.mp4`,
          baseIngredientId,
          ingredients,
          yield: yieldObj,
          steps,
          lookForThis,
          confidence,
          openQuestions
        },
        behindTheScenes: {
          transcript: segments,
          vagueSpots,
          modelId: "anthropic.claude-3-5-sonnet-20241022-v2:0",
          timings: {
            uploadMs: 640,
            transcribeMs: 2850,
            bedrockMs: 1420,
            dynamoMs: 115
          }
        }
      };
    }
