import assert from "node:assert/strict";
export function validate(markup) {
	assert(markup.includes("art/Horizon-2027.jpg"), "Missing sharing image");
	assert(
		!markup.includes(".codex-attachments") && !markup.includes("file:///"),
		"Private file reference",
	);
	const expected = [
		"https://drive.google.com/file/d/1dFoZ8zQiHN_ab35F-t7wwmUQD7wQUcrl/view?usp=drivesdk",
	];
	for (const url of expected) {
		assert(
			markup.includes(
				`href="${url}" target="_blank" rel="noopener noreferrer"`,
			),
			`Missing or incorrect external link to ${url}`,
		);
	}
	assert(
		!/vanguardaisystems\.ai|powered by vanguard/i.test(markup),
		"Unexpected vendor credit",
	);
	assert(
		markup.includes('id="launch"') &&
			markup.includes('src="play.js"') &&
			markup.includes('id="drive-view"') &&
			markup.includes('href="drive.css"') &&
			markup.includes('id="arrive"'),
		"Missing game",
	);
	assert.equal((markup.match(/class="card"/g) || []).length, 5);
	for (const asset of [
		"dc.webp",
		"map.webp",
		"navy.webp",
		"systems.webp",
		"phd.webp",
		"family.webp",
	])
		assert(markup.includes(`art/${asset}`));
	const ids = Array.from(markup.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
	assert.equal(ids.length, new Set(ids).size);
	for (const [, id] of markup.matchAll(/href="#([^"]+)"/g))
		assert(ids.includes(id));
}
