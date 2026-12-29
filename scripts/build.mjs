import {
	readFileSync,
	copyFileSync,
	mkdirSync,
	statSync,
	readdirSync,
} from "node:fs";
import { join } from "node:path";
import { validate } from "./validate.mjs";
const fonts = [
	["display", "@fontsource/orbitron", "orbitron", "800"],
	["space", "@fontsource-variable/space-grotesk", "space-grotesk", "wght"],
	["regular", "@fontsource/dm-sans", "dm-sans", "400"],
	["bold", "@fontsource/dm-sans", "dm-sans", "700"],
];
const assets = [
	"index.html",
	"style.css",
	"app.js",
	"compass.svg",
	"art/Horizon-2027.jpg",
	...["dc", "systems", "navy", "phd", "family", "map"].map(
		(a) => `art/${a}.webp`,
	),
];
for (const path of ["dist/art", "dist/fonts"])
	mkdirSync(path, { recursive: true });
for (const a of assets) copyFileSync(`src/${a}`, `dist/${a}`);
const expected = new Set(assets);
for (const [name, pkg, family, weight] of fonts) {
	const root = `node_modules/${pkg}`;
	const target = `fonts/${name}.woff2`;
	const license = `fonts/${family}-LICENSE.txt`;
	copyFileSync(
		`${root}/files/${family}-latin-${weight}-normal.woff2`,
		`dist/${target}`,
	);
	if (!expected.has(license))
		copyFileSync(`${root}/LICENSE`, `dist/${license}`);
	expected.add(target);
	expected.add(license);
}
validate(readFileSync("dist/index.html", "utf8"));
let size = 0;
for (const file of readdirSync("dist", { recursive: true })) {
	const info = statSync(join("dist", file));
	if (info.isDirectory()) continue;
	if (!expected.has(file.replaceAll("\\", "/")))
		throw Error(
			`Unrecognized release file ${file}. Build in an empty dist directory.`,
		);
	size += info.size;
}
if (size > 2000000) throw Error("Over two megabyte budget");
console.log(`Static edition built. ${size} bytes.`);
