import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeAndGuardRecipe,
  detectVagueSpots,
  parseJsonFromModelText,
  parseExplicitAmountNumber,
  sanitizeRelativeId,
} from "./recipe-guard.mjs";

test("drops open questions for explicitly stated amounts, base ingredient, salt/spices, and yield", () => {
  const { recipe, behindTheScenes } = normalizeAndGuardRecipe(
    {
      title: "Mummy's Matar Paneer",
      dish: "Matar Paneer",
      baseIngredientId: "paneer",
      baseAmountInVideo: 250,
      transcript: [
        { startSec: 5, text: "250 g paneer lo aur 150 g matar." },
        { startSec: 25, text: "2 tbsp tel garam karo, jeera aur namak swaad anusaar." },
        { startSec: 50, text: "Thoda sa paani daal kar dhak do." },
      ],
      ingredients: [
        { id: "paneer", name: "Paneer", ratioToBase: 1, displayUnit: "g", explicitInVideo: true, statedAmountText: "250 g", vague: true, vagueQuote: "", suggestedRatio: 1, scalesLinearly: true, note: "" },
        { id: "matar", name: "Green peas (matar)", ratioToBase: 0.6, displayUnit: "g", explicitInVideo: true, statedAmountText: "150 g", vague: true, vagueQuote: "", suggestedRatio: 0.6, scalesLinearly: true, note: "" },
        { id: "oil", name: "Oil", ratioToBase: 0.008, displayUnit: "tbsp", explicitInVideo: true, statedAmountText: "2 tbsp", vague: false, vagueQuote: "", suggestedRatio: 0.008, scalesLinearly: true, note: "" },
        { id: "salt", name: "Salt", ratioToBase: 0.004, displayUnit: "tsp", explicitInVideo: false, statedAmountText: "", vague: true, vagueQuote: "swaad anusaar", suggestedRatio: 0.004, scalesLinearly: false, note: "" },
        { id: "water", name: "Water", ratioToBase: 0.5, displayUnit: "ml", explicitInVideo: false, statedAmountText: "", vague: true, vagueQuote: "thoda sa paani", suggestedRatio: 0.5, scalesLinearly: true, note: "" },
      ],
      yield: { ratioToBase: 0, unit: "g", statedInVideo: false },
      steps: [
        { n: 1, text: "Prep paneer and peas.", originalQuote: "250 g paneer lo aur 150 g matar.", startSec: 5, timerSeconds: 0, sensoryCue: "" },
      ],
      lookForThis: [],
      openQuestions: [
        { id: "q-yield", question: "How much did it make?", field: "yield" },
        { id: "q-paneer", question: "How much paneer?", field: "ingredient:paneer" },
        { id: "q-matar", question: "How much matar?", field: "ingredient:matar" },
        { id: "q-oil", question: "How much oil?", field: "ingredient:oil" },
        { id: "q-salt", question: "How much salt?", field: "ingredient:salt" },
        { id: "q-water", question: "How much water did she use?", field: "ingredient:water" },
      ],
    },
    { relativeId: "mummy", sourceName: "matar-paneer.mp4" }
  );

  // ONLY water should remain as an open question!
  assert.deepEqual(recipe.openQuestions.map((q) => q.field), ["ingredient:water"]);
  assert.equal(recipe.baseAmountInVideo, 250);
  assert.equal(recipe.ingredients.find((i) => i.id === "paneer").vague, false);
  assert.equal(recipe.ingredients.find((i) => i.id === "matar").vague, false);
  assert.equal(recipe.ingredients.find((i) => i.id === "oil").vague, false);
  assert.equal(recipe.ingredients.find((i) => i.id === "salt").vague, false);
  assert.equal(recipe.ingredients.find((i) => i.id === "water").vague, true);
  assert.equal(behindTheScenes.detectedCount, 3);
  assert.equal(behindTheScenes.vagueCount, 1);
  assert.ok(recipe.confidence > 0.75);
});

test("auto-creates a question when a scalable non-base ingredient is genuinely vague", () => {
  const { recipe } = normalizeAndGuardRecipe(
    {
      dish: "Aloo Paratha",
      baseIngredientId: "atta",
      ingredients: [
        { id: "atta", name: "Wheat flour", ratioToBase: 1, displayUnit: "g", explicitInVideo: true, statedAmountText: "500 g", vague: false, vagueQuote: "", suggestedRatio: 1, scalesLinearly: true, note: "" },
        { id: "ghee", name: "Desi ghee", ratioToBase: 0.08, displayUnit: "g", explicitInVideo: false, statedAmountText: "", vague: true, vagueQuote: "thoda sa ghee", suggestedRatio: 0.08, scalesLinearly: true, note: "" },
      ],
      steps: [{ n: 1, text: "Knead dough", originalQuote: "Aata goondh lo", startSec: 10, timerSeconds: 300, sensoryCue: "Soft dough" }],
      lookForThis: [],
      openQuestions: [],
    },
    { relativeId: "chachi" }
  );

  assert.equal(recipe.openQuestions.length, 1);
  assert.equal(recipe.openQuestions[0].field, "ingredient:ghee");
  assert.match(recipe.openQuestions[0].question, /Chachi/i);
});

test("does not create questions when all amounts are clearly stated", () => {
  const { recipe } = normalizeAndGuardRecipe(
    {
      dish: "Adrak Chai",
      baseIngredientId: "milk",
      ingredients: [
        { id: "milk", name: "Milk", ratioToBase: 1, displayUnit: "ml", explicitInVideo: true, statedAmountText: "200 ml", vague: false, vagueQuote: "", suggestedRatio: 1, scalesLinearly: true, note: "" },
        { id: "water", name: "Water", ratioToBase: 0.5, displayUnit: "ml", explicitInVideo: true, statedAmountText: "100 ml", vague: false, vagueQuote: "", suggestedRatio: 0.5, scalesLinearly: true, note: "" },
        { id: "sugar", name: "Sugar", ratioToBase: 0.05, displayUnit: "g", explicitInVideo: true, statedAmountText: "10 g", vague: false, vagueQuote: "", suggestedRatio: 0.05, scalesLinearly: true, note: "" },
      ],
      steps: [{ n: 1, text: "Boil", originalQuote: "200 ml doodh, 100 ml paani aur 10 g cheeni", startSec: 0, timerSeconds: 180, sensoryCue: "Amber boil" }],
      openQuestions: [],
    },
    { relativeId: "masi" }
  );

  assert.equal(recipe.openQuestions.length, 0);
  assert.equal(recipe.baseAmountInVideo, 200);
  assert.ok(recipe.confidence >= 0.95);
});

test("parseJsonFromModelText handles markdown fences and trailing commentary", () => {
  const parsed = parseJsonFromModelText("```json\n{\"dish\":\"Rajma\",\"ok\":true}\n```");
  assert.equal(parsed.dish, "Rajma");
  assert.equal(parsed.ok, true);
});

test("parseExplicitAmountNumber converts kg, L, cups, and katori", () => {
  assert.equal(parseExplicitAmountNumber("1.5 kg", "g"), 1500);
  assert.equal(parseExplicitAmountNumber("2 L", "ml"), 2000);
  assert.equal(parseExplicitAmountNumber("2 cups", "ml"), 480);
  assert.equal(parseExplicitAmountNumber("1 katori", "g"), 150);
  assert.equal(parseExplicitAmountNumber("thoda sa", "g"), null);
});

test("detectVagueSpots flags Hinglish vague phrases with timestamps", () => {
  const spots = detectVagueSpots([
    { startSec: 12, text: "Ghee thoda sa daalo" },
    { startSec: 30, text: "200 g paneer daalo" },
  ]);
  assert.equal(spots.length, 1);
  assert.equal(spots[0].startSec, 12);
});

test("sanitizeRelativeId falls back safely for unknown ids", () => {
  assert.equal(sanitizeRelativeId("Nani"), "nani");
  assert.equal(sanitizeRelativeId("../evil"), "dadi");
});
