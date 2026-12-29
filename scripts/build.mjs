import {
	readFileSync,
	copyFileSync,
	mkdirSync,
	statSync,
	readdirSync,
} from "node:fs";
import { join } from "node:path";
import { validate } from "./validate.mjs";

const fonts = ["archivo-black", "dm-sans"];
const assets = [
	"index.html",
	"style.css",
	"app.js",
	"compass.svg",
	...["wake", "chart", "scenes", "map", "start"].map((a) => `art/${a}.webp`),
];
for (const path of ["dist/art", "dist/fonts"])
	mkdirSync(path, { recursive: true });
for (const a of assets) copyFileSync(`src/${a}`, `dist/${a}`);
for (const [name, i, w] of [
	["display", 0, 400],
	["regular", 1, 400],
	["bold", 1, 700],
]) {
	const family = fonts[i];
	copyFileSync(
		`node_modules/@fontsource/${family}/files/${family}-latin-${w}-normal.woff2`,
		`dist/fonts/${name}.woff2`,
	);
}
for (const f of fonts)
	copyFileSync(
		`node_modules/@fontsource/${f}/LICENSE`,
		`dist/fonts/${f}-LICENSE.txt`,
	);
validate(readFileSync("dist/index.html", "utf8"));
const size = readdirSync("dist", { recursive: true }).reduce(
	(sum, f) => sum + statSync(join("dist", f)).size,
	0,
);
if (size > 2000000) throw Error("Over two megabyte budget");
console.log(`Static edition built. ${size} bytes.`);
