import assert from "node:assert/strict";
import test from "node:test";
import {
	chapters,
	ending,
	itinerary,
	correctReview,
	familyStep,
} from "../src/game/journey.ts";
test("All 32 paths lead to consistent endings, whatever the chapter order", () => {
	const reached = new Set();
	for (let mask = 0; mask < 2 ** chapters.length; mask++) {
		const memories = chapters.map((c, i) => c.choices[(mask >> i) & 1]);
		const result = ending(memories);
		reached.add(result.title);
		const hours = memories.map((m) => m.value);
		const balanced =
			hours.includes("Service") &&
			hours.includes("Craft") &&
			hours.filter((v) => v === "Family").length >= 2;
		assert.equal(result.title === "In the picture", balanced);
		assert.deepEqual(ending(memories.reverse()), result);
	}
	assert.equal(reached.size, 4);
});
test("Invalid board orders recover and valid orders persist", () => {
	const reverse = chapters.map((c) => c.id).reverse();
	assert.deepEqual(itinerary(reverse), [...chapters].reverse());
	for (const ids of [
		[],
		[...reverse.slice(1), "family", "dc"],
		[...reverse.slice(1), "unknown"],
		Array(5).fill("dc"),
	])
		assert.deepEqual(itinerary(ids), chapters);
});
test("Review boundary and map edges", () => {
	assert.ok(correctReview(89, true));
	assert.ok(correctReview(90, false));
	assert.ok(!correctReview(90, true));
	assert.ok(!familyStep([0, 1, 2], 3));
	assert.ok(!familyStep([0, 1, 2], 1));
	assert.ok(familyStep([0, 1, 2], 5));
});
