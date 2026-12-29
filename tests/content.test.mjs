import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validate } from "../scripts/validate.mjs";
const template = readFileSync("dist/index.html", "utf8");
test("Packaged board has required credit, companion and unique anchors", () =>
	validate(template));
for (const [from, to] of [
	["https://drive.google.com", ""],
	["https://VanguardAISystems.ai", "https://example.org"],
	["noopener noreferrer", "opener"],
	["Powered by Vanguard AI Systems", ""],
	['class="card"', ""],
	['id="top"', 'id="story"'],
	['href="#board"', 'href="#missing"'],
	["art/wake.webp", ""],
]) {
	test(`Reject a broken ${from}`, () => {
		const changed = template.replaceAll(from, to);
		assert.notEqual(template, changed);
		assert.throws(() => validate(changed));
	});
}
