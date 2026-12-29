import assert from "node:assert/strict";
export function validate(markup) {
	const expected = [
		"https://drive.google.com/file/d/1dFoZ8zQiHN_ab35F-t7wwmUQD7wQUcrl/view?usp=drivesdk",
		"https://VanguardAISystems.ai",
	];
	for (const url of expected) {
		assert(
			markup.includes(
				`href="${url}" target="_blank" rel="noopener noreferrer"`,
			),
			`Missing or incorrect external link to ${url}`,
		);
	}
	assert(markup.includes(">Powered by Vanguard AI Systems "));
	assert.equal((markup.match(/class="card"/g) || []).length, 4);
	for (const asset of ["wake.webp", "map.webp", "scenes.webp"])
		assert(markup.includes(`art/${asset}`));
	const ids = Array.from(markup.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
	assert.equal(ids.length, new Set(ids).size);
	for (const [, id] of markup.matchAll(/href="#([^"]+)"/g))
		assert(ids.includes(id));
}
