import * as T from "three";
import { streets, sites } from "./road";
export function seeded(seed: number) {
	let n = seed;
	return () => {
		n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
		return n / 4294967296;
	};
}
export function paint(
	w: number,
	h: number,
	draw: (g: CanvasRenderingContext2D) => void,
) {
	const c = document.createElement("canvas");
	c.width = w;
	c.height = h;
	const g = c.getContext("2d");
	if (!g) throw Error("Texture unavailable");
	draw(g);
	const tex = new T.CanvasTexture(c);
	tex.colorSpace = T.SRGBColorSpace;
	tex.anisotropy = 2;
	return tex;
}
export function makeSky(scene: T.Scene) {
	const rand = seeded(22);
	const sky = paint(2048, 768, (g) => {
		const grad = g.createLinearGradient(0, 0, 0, 410);
		for (const [i, c] of [
			"#192e56",
			"#2b5081",
			"#5586ae",
			"#95b5cc",
			"#fec598",
			"#ffb779",
		].entries())
			grad.addColorStop([0, 0.45, 0.69, 0.81, 0.92, 1][i], c);
		g.fillStyle = grad;
		g.fillRect(0, 0, 2048, 768);
		const sun = 1065;
		const glow = g.createRadialGradient(sun, 336, 0, sun, 336, 226);
		glow.addColorStop(0, "#ffffeb");
		glow.addColorStop(0.06, "#fffbbf");
		glow.addColorStop(0.19, "#ffcb79ba");
		glow.addColorStop(0.5, "#ffac6452");
		glow.addColorStop(1, "#ff976000");
		g.fillStyle = glow;
		g.fillRect(0, 0, 2048, 768);
		for (let i = 0; i < 190; i++) {
			const x = rand() * 2048,
				y = 220 + rand() * 148,
				w = rand() * 140 + 20;
			for (let k = 0; k < 26; k++) {
				const dx = x + rand() * w,
					dy = y + (rand() - 0.5) * 10;
				g.fillStyle =
					k % 3 === 0 ? "#fff5d424" : y > 295 ? "#be7f8212" : "#efecf51d";
				for (const off of [0, -2048]) {
					g.beginPath();
					g.ellipse(
						dx + off,
						dy,
						rand() * w * 0.32 + 1,
						rand() * 4 + 0.2,
						-0.02,
						0,
						Math.PI * 2,
					);
					g.fill();
				}
			}
		}
		g.fillStyle = "#fffde6";
		g.beginPath();
		g.arc(sun, 336, 12, 0, 2 * Math.PI);
		g.fill();
	});
	const geo = new T.SphereGeometry(670, 48, 32);
	// Sky follows the camera, so there is no parallax at the horizon.
	const dome = new T.Mesh(
		geo,
		new T.MeshBasicMaterial({
			map: sky,
			side: T.BackSide,
			depthWrite: false,
			fog: false,
		}),
	);
	dome.scale.x = -1;
	dome.rotation.y = -Math.PI / 2;
	dome.renderOrder = -10;
	scene.add(dome);
	return dome;
}
export function scenery(scene: T.Scene) {
	const rand = seeded(513);
	const white = new T.MeshLambertMaterial({ color: 0xffffff });
	const flat = new T.MeshBasicMaterial();
	const cube = new T.BoxGeometry(),
		crown = new T.DodecahedronGeometry(1, 0),
		cyl = new T.CylinderGeometry(1, 1, 1, 12),
		cone = new T.CylinderGeometry(0.38, 1, 1, 10),
		spire = new T.ConeGeometry(1, 1, 5);
	const shape = new T.Object3D();
	const batches = new Map<
		T.BufferGeometry,
		Map<T.Material, { m: T.Matrix4; c: T.Color }[]>
	>();
	function add(
		geo: T.BufferGeometry,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: string | T.Color,
		mat: T.Material = white,
		rot = 0,
		tilt = 0,
		roll = 0,
	) {
		shape.position.set(x, y, z);
		shape.scale.set(w, h, d);
		shape.rotation.set(tilt, rot, roll);
		shape.updateMatrix();
		let group = batches.get(geo);
		if (!group) {
			group = new Map();
			batches.set(geo, group);
		}
		let transforms = group.get(mat);
		if (!transforms) {
			transforms = [];
			group.set(mat, transforms);
		}
		transforms.push({ m: shape.matrix.clone(), c: new T.Color(c) });
	}
	const box = (
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: string | T.Color,
		mat?: T.Material,
		r = 0,
	) => add(cube, x, y, z, w, h, d, c, mat, r);
	const stamp = (
		x: number,
		z: number,
		w: number,
		d: number,
		c: string,
		rot = 0,
		y = 0.027,
	) => box(x, y, z, w, 0.018, d, c, flat, rot);
	const blockers: number[][] = [],
		leaves: number[][] = [];
	const land = paint(256, 256, (g) => {
		g.fillStyle = "#515662";
		g.fillRect(0, 0, 256, 256);
		for (let i = 0; i < 33000; i++) {
			g.fillStyle = i % 2 ? "#21232f39" : "#aaaaae34";
			g.fillRect(
				rand() * 256,
				rand() * 256,
				rand() * 2 + 0.1,
				rand() * 1.6 + 0.2,
			);
		}
	});
	land.wrapS = land.wrapT = T.RepeatWrapping;
	land.repeat.set(45, 45);
	const road = new T.Mesh(
		new T.PlaneGeometry(350, 350),
		new T.MeshBasicMaterial({ map: land }),
	);
	road.rotation.x = -Math.PI * 0.5;
	scene.add(road);
	const water = paint(512, 512, (g) => {
		g.fillStyle = "#43758d";
		g.fillRect(0, 0, 512, 512);
		for (let i = 0; i < 4200; i++) {
			g.fillStyle = i % 4 ? "#bdd3d858" : "#1b435289";
			g.fillRect(rand() * 512, rand() * 512, rand() * 22 + 2, rand() * 2 + 0.4);
		}
	});
	water.wrapS = water.wrapT = T.RepeatWrapping;
	water.repeat.set(34, 34);
	const river = new T.Mesh(
		new T.PlaneGeometry(1280, 1280),
		new T.MeshBasicMaterial({ map: water }),
	);
	river.rotation.x = -Math.PI / 2;
	river.position.y = -1.7;
	scene.add(river);
	box(0, -1.35, 0, 350, 2.6, 350, "#716963");
	// Hand-painted glass and masonry atlases. Each story has its own blinds and warm interior light.
	const facades = [
		["#415578", "#7995ae", "#526a84"],
		["#a88473", "#ba9c89", "#735f58"],
		["#d2c9ba", "#527084", "#414d60"],
		["#526d84", "#98b2bd", "#6386a0"],
		["#854f46", "#3c505b", "#693d33"],
	].map(([frame, glass, line], k) => {
		const tex = paint(256, 384, (g) => {
			g.fillStyle = frame;
			g.fillRect(0, 0, 256, 384);
			const curtain = k === 0 || k === 3;
			for (let i = 0; i < 12; i++)
				for (let j = 0; j < 10; j++) {
					const x = j * 25.6,
						y = i * 32;
					g.fillStyle = line;
					g.fillRect(x, y, 25.6, 2);
					const a = curtain ? 1 : 4,
						b = curtain ? 2 : 6;
					const grad = g.createLinearGradient(0, 0, 0, 384);
					grad.addColorStop(0, k === 1 ? "#7d7775" : "#99b5ca");
					grad.addColorStop(0.36, glass);
					grad.addColorStop(1, "#223449");
					g.fillStyle =
						rand() < 0.18 ? (rand() > 0.5 ? "#ffdb9d" : "#f6b877") : grad;
					g.fillRect(x + a, y + b, 25.6 - a * 2, 32 - b * 1.65);
					g.fillStyle = `rgba(15,22,36,${(rand() * 0.33).toFixed(2)})`;
					g.fillRect(x + a, y + b, 25.6 - a * 2, 32 - b * 1.65);
					g.fillStyle = "#18233970";
					g.fillRect(x + a, y + b, 25.6 - 2 * a, rand() * 6 + 2);
					g.fillStyle = "#fff5cf59";
					g.fillRect(x + a, y + 32 - b * 0.65, 25.6 - a * 2, 1);
					g.fillStyle = "#252837";
					g.fillRect(x + 13, y + b, 1, 32 - 1.65 * b);
					if (curtain) {
						g.fillStyle = "#a9c4d958";
						g.fillRect(x, 0, 1, 384);
					}
				}
		});
		return new T.MeshLambertMaterial({ map: tex });
	});
	const leaf = [
		"#63814e",
		"#b0772e",
		"#d9913b",
		"#ad4124",
		"#d55e26",
		"#8b9a50",
		"#57734c",
	];
	function tree(x: number, z: number, size: number) {
		leaves.push([x, z, size]);
		const col = leaf[Math.floor(rand() * leaf.length)],
			s = size * (0.8 + 0.42 * rand());

		add(cyl, x, 1.9 * s, z, 0.19 * s, 3.8 * s, 0.19 * s, "#4b352f");
		for (let j = 0; j < 6; j++) {
			const a = j * 2.4,
				dx = Math.cos(a) * s,
				dz = Math.sin(a) * s;
			add(
				crown,
				x + dx,
				(4.3 + rand() * 1.4) * s,
				z + dz,
				1.7 * s,
				(1.7 + rand() * 0.9) * s,
				1.65 * s,
				new T.Color(col).multiplyScalar(0.72 + rand() * 0.54),
				white,
				a,
			);
		}
	}
	function lamp(x: number, z: number, a: number) {
		const dx = Math.sin(a),
			dz = Math.cos(a);
		add(cyl, x, 3.5, z, 0.075, 7, 0.075, "#2a3440");
		add(cyl, x, 0.58, z, 0.2, 1.16, 0.2, "#394352");
		box(
			x + dx * 0.9,
			7.03,
			z + dz * 0.9,
			0.11,
			0.13,
			2.03,
			"#303541",
			white,
			a,
		);
		box(
			x + dx * 1.85,
			6.97,
			z + dz * 1.85,
			0.42,
			0.19,
			1.03,
			"#252833",
			white,
			a,
		);
		box(x + dx * 1.85, 6.85, z + dz * 1.85, 0.36, 0.05, 1, "#ffe6ad", flat, a);
	}
	function tower(
		x: number,
		z: number,
		w: number,
		d: number,
		h: number,
		index: number,
	) {
		blockers.push([x, z, w, d, h]);
		const trim = ["#bac8ce", "#d5bd9f", "#e7e2d4", "#617585", "#bc8972"][index];
		box(x, 1.94, z, w - 0.7, 3.6, d - 0.7, "#213447");
		for (let k = -2; k <= 2; k++) {
			box(x + k * w * 0.22, 2, z, 0.3, 4, d, trim);
			box(x, 2, z + k * d * 0.22, w, 4, 0.3, trim);
		}
		box(x, 3.92, z, w + 0.45, 0.38, d + 0.45, trim);
		box(x, 4 + h * 0.5, z, w, h, d, "white", facades[index]);
		box(x, 4 + h, z, w + 0.34, 0.64, d + 0.34, trim);
		box(x, 4.72 + h, z, w * 0.5, 1.8, d * 0.5, "#697484");
		for (const side of [-1, 1]) {
			for (const edge of [-1, 1])
				box(
					x + side * (w * 0.5 - 0.2),
					4 + h * 0.5,
					z + edge * (d * 0.5 - 0.16),
					0.56,
					h,
					0.58,
					trim,
				);
			box(
				x,
				2.99,
				z + side * (d * 0.5 + 0.03),
				w * 0.62,
				0.07,
				0.1,
				"#ffe3ab",
				flat,
			);
		}
		if (index === 2 || index === 4)
			for (let i = 1; i < 5; i++)
				box(x, 4 + (h * i) / 5, z, w + 0.15, 0.22, d + 0.15, trim);
		if (rand() < 0.4) add(cyl, x, 8 + h, z, 0.08, 6, 0.08, "#43536b");
	}
	// Pavement, lane paint, crosswalks and stop lines share a single batch.
	for (const a of streets) {
		for (let k = -170; k <= 170; k += 5) {
			if (Math.abs(k - Math.round(k / 80) * 80) <= 12) continue;
			for (const side of [-1, 1]) {
				stamp(a + side * 0.18, k, 0.11, 5, "#e3b56a");
				stamp(k, a + side * 0.18, 5, 0.11, "#e3b56a");
				stamp(a + side * 7.75, k, 0.16, 5, "#c5c4ba");
				stamp(k, a + side * 7.75, 5, 0.16, "#c5c4ba");
				stamp(a + side * 4.35, k, 0.1, 2.3, "#bebeb9");
				stamp(k, a + side * 4.35, 2.3, 0.1, "#bebeb9");
			}
		}
		for (const b of streets)
			for (const dir of [-1, 1]) {
				for (let k = -7; k <= 7; k += 1.5) {
					stamp(a + k, b + dir * 9, 0.72, 2, "#cbcbc5");
					stamp(a + dir * 9, b + k, 2, 0.72, "#cbcbc5");
				}
				stamp(a + dir * 4, b + dir * 11.4, 7.4, 0.23, "#d5d2c9");
				stamp(a + dir * 11.4, b - dir * 4, 0.23, 7.4, "#d5d2c9");
			}
	}
	for (let i = -2; i < 2; i++)
		for (let j = -2; j < 2; j++) {
			const x = i * 80 + 40,
				z = j * 80 + 40;
			box(x, 0.13, z, 63.5, 0.25, 63.5, "#a6a6a5");
			box(x, 0.25, z, 62.8, 0.1, 62.8, "#b4b1ad");
			for (let v = -30; v <= 30; v += 4) {
				stamp(x + v, z, 0.04, 62.8, "#888784", 0, 0.306);
				stamp(x, z + v, 62.8, 0.04, "#888784", 0, 0.306);
			}
			for (const k of [-1, 1]) {
				for (const b of [-21, 0, 21]) {
					tree(x + 29.9 * k, z + b, 1);
					tree(x + b, z + 29.9 * k, 1);
				}
				for (const v of [-12, 12]) {
					lamp(x + 30.7 * k, z + v, (k * Math.PI) / 2);
					lamp(x + v, z + 30.7 * k, k > 0 ? 0 : Math.PI);
				}
				const sx = x + k * 30,
					sz = z + k * 30;
				add(cyl, sx, 2.8, sz, 0.1, 5.6, 0.1, "#252f39");
				for (const r of [0, Math.PI / 2]) {
					box(sx, 5, sz, 0.55, 1.61, 0.55, "#1e2e3c", white, r);
					for (let p = 0; p < 3; p++)
						box(
							sx + Math.sin(r) * 0.29 * k,
							5.45 - 0.43 * p,
							sz + Math.cos(r) * 0.29 * k,
							0.24,
							0.28,
							0.04,
							p === 2 ? "#43ffb0" : "#603732",
							flat,
							r,
						);
				}
			}
			if (x === 40 && z === -40) {
				capitol(x, z);
				continue;
			}
			if (x === -40 && z === 40) {
				monument(x, z);
				continue;
			}
			if (x === -120 && z === -120) {
				college(x, z);
				continue;
			}
			if (x === -120 && z === 120) {
				park(x, z);
				continue;
			}
			if (x === 120 && z === -120) {
				park(x, z);
				continue;
			}
			for (let a = -1; a <= 1; a += 2)
				for (let b = -1; b <= 1; b += 2) {
					const h =
						9 + rand() * 23 + (x === 120 || z === 120 ? rand() * 16 : 0);
					tower(
						x + a * 14,
						z + b * 14,
						21 + rand() * 5,
						20 + rand() * 6,
						h,
						Math.floor(rand() * 5),
					);
				}
		}
	function park(x: number, z: number) {
		box(x, 0.32, z, 54, 0.17, 54, "#7c985c");
		box(x, 0.42, z, 5, 0.12, 54, "#ccb997");
		box(x, 0.42, z, 54, 0.12, 5, "#ccb997");
		for (let i = 0; i < 26; i++) {
			const a = rand() * 6.28,
				r = 10 + rand() * 15;
			tree(x + Math.sin(a) * r, z + Math.cos(a) * r, 0.67 + rand() * 0.7);
		}
		add(cyl, x, 0.79, z, 7, 0.9, 7, "#d6c9ae");
		add(cyl, x, 1.28, z, 6.5, 0.09, 6.5, "#549cb5");
		add(cyl, x, 2.3, z, 0.5, 3, 0.5, "#efdebc");
		add(cone, x, 3.7, z, 1, 0.77, 1, "#e7d8b8");
	}
	function monument(x: number, z: number) {
		park(x, z);
		const cream = "#fff0d4";
		add(cyl, x, 0.65, z, 11, 1.4, 11, cream);
		add(
			new T.CylinderGeometry(2.6, 4.3, 1, 4),
			x,
			30,
			z,
			1,
			58,
			1,
			cream,
			white,
			Math.PI / 4,
		);
		add(
			new T.ConeGeometry(2.63, 4.6, 4),
			x,
			61.3,
			z,
			1,
			1,
			1,
			cream,
			white,
			Math.PI / 4,
		);
		for (let j = 0; j < 3; j++)
			box(x + (j - 1) * 0.8, 57, z, 0.36, 0.55, 4, "#494449");
	}
	function college(x: number, z: number) {
		const stone = "#efe0c6";
		box(x, 0.35, z, 54, 0.12, 54, "#83975e");
		for (const side of [-1, 1]) tower(x + side * 18, z, 14, 31, 11, 4);
		box(x, 7, z, 32, 14, 19, "#91483c");
		box(x, 2, z, 18, 4, 26, stone);
		box(x, 13, z, 33, 1, 24, stone);
		for (let i = -4; i <= 4; i++)
			add(cyl, x + i * 3.4, 7, z - 11, 0.56, 11, 0.56, stone);
		add(cyl, x, 18, z, 4.3, 9, 4.3, stone);
		add(spire, x, 27, z, 5, 12, 5, "#394656");
		add(cyl, x, 34, z, 0.12, 4, 0.12, "#d09652");
	}
	function capitol(x: number, z: number) {
		const stone = "#f6e8d5";
		box(x, 0.31, z, 55, 0.14, 55, "#9ca878");
		box(x, 5, z, 49, 9.8, 23, stone);
		box(x, 8, z, 22, 15, 26, stone);
		for (const side of [-1, 1]) {
			for (let i = -10; i <= 10; i++) {
				box(x + i * 2.2, 6, z + side * 11.51, 0.88, 3.5, 0.08, "#625856");
				if (Math.abs(i) < 5)
					add(cyl, x + i * 2.15, 8, z + side * 14, 0.53, 12, 0.53, stone);
			}
			box(x, 14.2, z + side * 13, 22, 0.9, 4.4, stone);
			for (let step = 0; step < 8; step++)
				box(
					x,
					1.45 - step * 0.13,
					z + side * (15 + step * 0.88),
					18,
					2,
					1,
					stone,
				);
		}
		add(cyl, x, 17, z, 9, 5, 9, stone);
		add(cyl, x, 21, z, 7.3, 5, 7.3, "#827b77");
		for (let i = 0; i < 24; i++) {
			const a = (i * Math.PI) / 12;
			add(
				cyl,
				x + 7.5 * Math.cos(a),
				21,
				z + 7.5 * Math.sin(a),
				0.47,
				5,
				0.47,
				stone,
			);
		}
		add(cyl, x, 23.7, z, 8.4, 1, 8.4, stone);
		add(
			new T.SphereGeometry(1, 28, 14, 0, 2 * Math.PI, 0, Math.PI / 2),
			x,
			24,
			z,
			7.65,
			10,
			7.65,
			stone,
		);
		add(cyl, x, 34, z, 1.5, 3, 1.5, stone);
		add(spire, x, 37, z, 1.25, 4, 1, "#5f625a");
	}
	for (const side of [-1, 1]) {
		box(171 * side, 0.13, 0, 5, 0.3, 347, "#bdb4ab");
		box(0, 0.13, 171 * side, 347, 0.3, 5, "#bdb4ab");
		for (const h of [0.5, 1.25]) {
			box(173 * side, h, 0, 0.14, 0.1, 348, "#616a70");
			box(0, h, 173 * side, 348, 0.1, 0.14, "#616a70");
		}
		for (let a = -171; a <= 171; a += 6) {
			box(173 * side, 0.73, a, 0.12, 1.35, 0.12, "#444e51");
			box(a, 0.73, 173 * side, 0.12, 1.35, 0.12, "#444e51");
			if (a % 24 === -3 || a % 24 === 21) {
				lamp(a, 171 * side, side > 0 ? Math.PI : 0);
				lamp(171 * side, a, (-side * Math.PI) / 2);
			}
		}
	}
	// Waterfront and a ship at the naval pier
	box(214, -0.55, -135, 25, 6, 103, "#4c6473");
	box(214, 2.6, -135, 24, 0.4, 102, "#9fadb4");
	box(214, 5.4, -126, 15, 6, 36, "#8598a5");
	box(214, 11, -140, 12, 7, 16, "#a3b3bc");
	box(214, 14, -140, 15, 2, 17, "#304655");
	box(214, 15.2, -140, 15, 0.5, 17, "#b0bcc1");
	add(cyl, 214, 20, -140, 0.4, 19, 0.4, "#545c6b");
	box(214, 23, -140, 10, 0.5, 2, "#9caaad");
	for (let i = 0; i < 30; i++)
		box(180 + i * 1.2, 0, -124, 1.2, 1, 9, "#74655d");
	for (let i = 0; i < 50; i++) {
		const a = (i * Math.PI * 2) / 50,
			r = 247 + rand() * 40;
		const x = Math.cos(a) * r,
			z = Math.sin(a) * r;
		const h = rand() * 36 + 6;
		box(
			x,
			h / 2 - 2,
			z,
			15 + rand() * 21,
			h,
			19 + rand() * 12,
			"#8192a3",
			facades[i % 5],
		);
		box(x, 0, z, 50, 6, 50, "#817971");
	}
	// Quayside observation wheel
	const wheel = new T.Group();
	wheel.position.set(-196, 21, 93);
	wheel.rotation.y = 1.18;
	scene.add(wheel);
	const light = new T.MeshBasicMaterial({ color: "#ffe0a6" });
	const rim = new T.Mesh(new T.TorusGeometry(19, 0.27, 6, 72), light);
	wheel.add(rim);
	for (let i = 0; i < 12; i++) {
		const a = (i * Math.PI) / 12,
			part = new T.Mesh(cube, light);
		part.scale.set(0.13, 38, 0.13);
		part.rotation.z = a;
		wheel.add(part);
		for (const m of [-1, 1]) {
			const pod = new T.Mesh(crown, light);
			pod.position.set(Math.sin(a) * m * 19, Math.cos(a) * m * 19, 0);
			pod.scale.set(1.1, 1, 1.25);
			wheel.add(pod);
		}
	}
	box(-196, 8, 93, 2, 25, 3, "#7c7e83");
	box(-196, 0, 93, 21, 2, 46, "#737884");
	// Destination signs are readable from either approach.
	for (const [id, p] of Object.entries(sites)) {
		const sx = p.x + (p.x === 160 ? -10 : 10),
			sz = p.z + (p.z === 160 ? -11 : 11);
		add(cyl, sx, 3.5, sz, 0.12, 7, 0.12, "#354453");
		const map = paint(512, 110, (g) => {
			g.fillStyle = "#102a40";
			g.fillRect(0, 0, 512, 110);
			g.strokeStyle = "#acedef";
			g.lineWidth = 6;
			g.strokeRect(4, 4, 504, 102);
			g.fillStyle = "#f9f6e8";
			g.font = "bold 42px Arial";
			g.textAlign = "center";
			g.fillText(p.label, 256, 70, 465);
		});
		const sign = new T.MeshBasicMaterial({ map });
		box(
			sx,
			6.6,
			sz,
			7.8,
			1.65,
			0.16,
			"white",
			sign,
			id === "systems" || id === "family" ? Math.PI / 2 : 0,
		);
	}
	// Bake warm directional shadows once. No per-frame shadow pass or remote textures.
	const shadows = paint(1536, 1536, (g) => {
		const scale = 1536 / 350;
		g.translate(768, 768);
		g.scale(scale, scale);
		g.fillStyle = "#0f183263";
		g.beginPath();
		for (const [x, z, w, d, h] of blockers) {
			const a = x - w / 2,
				b = z - d / 2,
				q = h * 0.48,
				t = h * 0.41;
			g.moveTo(a, b);
			g.lineTo(a + w, b);
			g.lineTo(a + w, b + d);
			g.lineTo(a + w - q, b + d + t);
			g.lineTo(a - q, b + d + t);
			g.lineTo(a - q, b + t);
			g.closePath();
		}
		g.fill();
		g.fillStyle = "#0b142944";
		for (const [x, z, k] of leaves) {
			g.beginPath();
			g.moveTo(x - 0.16, z - 0.12);
			g.lineTo(x + 0.16, z + 0.1);
			g.lineTo(x - 3 * k, z + 2.4 * k);
			g.closePath();
			g.fill();
			g.beginPath();
			g.ellipse(
				x - 3.3 * k,
				z + 2.85 * k,
				3.65 * k,
				2 * k,
				-0.58,
				0,
				Math.PI * 2,
			);
			g.fill();
		}
		for (const a of streets) {
			for (const side of [-1, 1]) {
				const start = a + 8 * side;
				const grad = g.createLinearGradient(start, 0, start - 2.4 * side, 0);
				grad.addColorStop(0, "#1014268a");
				grad.addColorStop(1, "#11153400");
				g.fillStyle = grad;
				g.fillRect(start, -174, -side * 2.4, 349);
			}
		}
	});
	const shadowMap = new T.MeshBasicMaterial({
		map: shadows,
		transparent: true,
		depthWrite: false,
	});
	{
		const shadow = new T.Mesh(new T.PlaneGeometry(350, 350), shadowMap);
		shadow.rotation.x = -Math.PI / 2;
		shadow.position.y = 0.05;
		shadow.renderOrder = -1;

		scene.add(shadow);
	}
	for (const [geo, group] of batches)
		for (const [mat, transforms] of group) {
			const mesh = new T.InstancedMesh(geo, mat, transforms.length);
			transforms.forEach(({ m, c }, i) => {
				mesh.setMatrixAt(i, m);
				mesh.setColorAt(i, c);
			});
			scene.add(mesh);
		}
	return wheel;
}
