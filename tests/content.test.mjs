import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validate } from "../scripts/validate.mjs";
const template = readFileSync("dist/index.html", "utf8");
test("Packaged board has game, companion and unique anchors", () =>
	validate(template));
for (const [from, to] of [
	["https://drive.google.com", ""],
	['id="drive-view"', 'id="old-city"'],
	['href="drive.css"', 'href="missing.css"'],
	['id="arrive"', 'id="no-skip"'],
	['id="launch"', 'id="missing"'],
	["noopener noreferrer", "opener"],
	["</footer>", "Powered by Vanguard AI Systems</footer>"],
	['class="card"', ""],
	['id="top"', 'id="story"'],
	['href="#board"', 'href="#missing"'],
	["art/dc.webp", ""],
]) {
	test(`Reject a broken ${from}`, () => {
		const changed = template.replaceAll(from, to);
		assert.notEqual(template, changed);
		assert.throws(() => validate(changed));
	});
}
