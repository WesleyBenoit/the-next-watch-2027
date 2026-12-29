import {
	readFileSync,
	writeFileSync,
	copyFileSync,
	mkdirSync,
	statSync,
	readdirSync,
} from "node:fs";
import { join } from "node:path";
import { feature } from "topojson-client";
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
	"globe.js",
	"plans.js",
	"compass.svg",
	"art/Horizon-2027.jpg",
	...["dc", "systems", "navy", "phd", "family", "map"].map(
		(a) => `art/${a}.webp`,
	),
];
for (const path of ["dist/art", "dist/fonts"])
	mkdirSync(path, { recursive: true });
for (const a of assets) copyFileSync(`src/${a}`, `dist/${a}`);
const expected = new Set([...assets, "land.json", "atlas-LICENSE.txt"]);
copyFileSync("node_modules/world-atlas/LICENSE", "dist/atlas-LICENSE.txt");

// Sample the land polygons once at build time. Rows contain the latitude
// and the longitudes of their dots, in tenths of a degree.
const atlas = JSON.parse(
	readFileSync("node_modules/world-atlas/land-110m.json", "utf8"),
);
const rows = [];
const rings = feature(atlas, atlas.objects.land).features.flatMap(
	({ geometry: g }) =>
		g.type === "MultiPolygon" ? g.coordinates.flat() : g.coordinates,
);
for (let lat = -887; lat < 900; lat += 13) {
	const cuts = [];
	for (const ring of rings) {
		for (let i = 1; i < ring.length; i++) {
			const [x0, y0] = ring[i - 1],
				[x1, y1] = ring[i];
			if (y0 > lat / 10 !== y1 > lat / 10)
				cuts.push(x0 + ((x1 - x0) * (lat / 10 - y0)) / (y1 - y0));
		}
	}
	cuts.sort((a, b) => a - b);
	const row = [lat];
	const gap = 1.3 / Math.cos((lat * Math.PI) / 1800);
	for (let i = 0; i + 1 < cuts.length; i += 2) {
		for (let x = Math.ceil(cuts[i] / gap) * gap; x < cuts[i + 1]; x += gap)
			row.push(Math.round(x * 10));
	}
	if (row.length > 1) rows.push(row);
}
if (rows.flat().length < 5000) throw Error("Incomplete globe data");
writeFileSync("dist/land.json", JSON.stringify(rows));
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
