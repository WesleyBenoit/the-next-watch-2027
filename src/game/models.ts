import * as T from "three";
import { paint } from "./world";
import type { Pose } from "./road";
const lit = (c: string) => new T.MeshLambertMaterial({ color: c });
const led = (c: string) => new T.MeshBasicMaterial({ color: c });
function mesh<TGeo extends T.BufferGeometry>(
	group: T.Object3D,
	shape: TGeo,
	m: T.Material,
	x: number,
	y: number,
	z: number,
) {
	const o = new T.Mesh(shape, m);
	o.position.set(x, y, z);
	group.add(o);
	return o;
}
const brick = (
	g: T.Object3D,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number,
	m: T.Material,
) => mesh(g, new T.BoxGeometry(w, h, d), m, x, y, z);
export function put(o: T.Object3D, p: Pose) {
	o.position.set(p.x, 0.04, p.z);
	o.rotation.y = -p.h;
}
function shade(group: T.Object3D, w: number, d: number) {
	const map = paint(64, 64, (g) => {
		const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
		grad.addColorStop(0, "#000009ff");
		grad.addColorStop(0.62, "#000013c0");
		grad.addColorStop(1, "#00001100");
		g.fillStyle = grad;
		g.fillRect(0, 0, 64, 64);
	});
	const m = new T.MeshBasicMaterial({
		map,
		transparent: true,
		depthWrite: false,
	});
	mesh(group, new T.PlaneGeometry(w, d), m, 0, 0.026, 0).rotation.x =
		-Math.PI / 2;
}
export function coupe(color: string, deluxe = false) {
	const group = new T.Group();
	const metal = new T.MeshPhongMaterial({
		color,
		specular: 0xffe4c2,
		shininess: 48,
	});
	const glass = new T.MeshPhongMaterial({
		color: 0x182639,
		specular: 0x9cbed9,
		shininess: 22,
	});
	const dark = lit("#151924"),
		rubber = lit("#0b0e17"),
		bright = led("#e7faff"),
		rim = lit("#cbd6da"),
		red = led("#ff3135");
	const wheels: T.Group[] = [];
	function skin(stations: number[][], material: T.Material) {
		const points: number[] = [],
			tri: number[] = [];
		for (const [i, [z, w, b, t]] of stations.entries()) {
			const r = (t - b) * 0.17;
			for (const [x, y] of [
				[-w * 0.93, b],
				[-w, b + r],
				[-w * 0.98, t - r],
				[-w * 0.77, t],
				[0, t + 0.025],
				[w * 0.77, t],
				[w * 0.98, t - r],
				[w, b + r],
				[w * 0.93, b],
				[0, b],
			])
				points.push(x, y, z);
			for (let k = 0; k < 10; k++) {
				const a = i * 10 + k,
					b = i * 10 + ((k + 1) % 10);
				if (i > 0) tri.push(a - 10, b - 10, b, a - 10, b, a);
				else if (k > 0 && k < 9) tri.push(0, k, k + 1);
				if (i === stations.length - 1 && k > 0 && k < 9) tri.push(i * 10, b, a);
			}
		}
		const geo = new T.BufferGeometry();
		geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
		geo.setIndex(tri);
		geo.computeVertexNormals();
		material.side = T.DoubleSide;
		mesh(group, geo, material, 0, 0, 0);
	}
	skin(
		[
			[-2.39, 0.84, 0.18, 0.51],
			[-2.16, 1, 0.16, 0.65],
			[-1.4, 1.045, 0.19, 0.83],
			[-0.8, 0.995, 0.2, 0.81],
			[0.3, 0.97, 0.19, 0.83],
			[1.33, 1.09, 0.2, 0.95],
			[2.17, 1.04, 0.19, 0.91],
			[2.32, 0.95, 0.27, 0.83],
		],
		metal,
	);
	skin(
		[
			[-1.05, 0.86, 0.74, 0.8],
			[-0.26, 0.81, 0.8, 1.338],
			[0.36, 0.8, 0.8, 1.38],
			[0.86, 0.82, 0.8, 1.29],
			[1.72, 0.84, 0.83, 0.924],
		],
		glass,
	);
	skin(
		[
			[-0.29, 0.71, 1.3, 1.346],
			[0.36, 0.73, 1.34, 1.407],
			[0.85, 0.74, 1.27, 1.32],
		],
		metal,
	);
	for (const side of [-1, 1]) {
		const mirror = brick(
			group,
			side * 1.04,
			1,
			-0.52,
			0.32,
			0.114,
			0.204,
			metal,
		);
		mirror.rotation.y = side * 0.28;
		brick(
			group,
			side * 0.88,
			1.035,
			0.77,
			0.072,
			0.54,
			0.105,
			metal,
		).rotation.z = side * 0.26;
		brick(
			group,
			side * 0.804,
			1.13,
			1.12,
			0.118,
			0.083,
			1.43,
			metal,
		).rotation.x = 0.431;
		brick(group, side * 0.993, 0.213, 0.015, 0.14, 0.13, 3.33, dark);
		brick(group, side * 0.663, 0.584, -2.281, 0.48, 0.093, 0.13, bright);
		for (const v of [-1.494, 1.46]) {
			const tire = mesh(
				group,
				new T.CylinderGeometry(0.407, 0.407, 0.29, deluxe ? 24 : 10),
				rubber,
				side * 0.974,
				0.417,
				v,
			);
			tire.rotation.z = Math.PI / 2;

			if (!deluxe) continue;
			const x = side * 1.122;
			mesh(
				group,
				new T.CylinderGeometry(0.298, 0.298, 0.022, 24),
				rim,
				x,
				0.417,
				v,
			).rotation.z = Math.PI / 2;
			mesh(
				group,
				new T.CylinderGeometry(0.265, 0.265, 0.026, 24),
				dark,
				x,
				0.417,
				v,
			).rotation.z = Math.PI / 2;
			const spokes = new T.Group();
			spokes.position.set(x + side * 0.018, 0.417, v);
			group.add(spokes);
			wheels.push(spokes);
			for (let n = 0; n < 5; n++)
				brick(spokes, 0, 0, 0, 0.026, 0.53, 0.044, rim).rotation.x =
					(n * Math.PI) / 5;
		}
	}
	brick(group, 0, 0.635, 2.276, 1.87, 0.38, 0.12, dark);
	brick(group, 0, 0.743, 2.342, 1.82, 0.048, 0.032, red);
	brick(group, 0, 0.25, 2.236, 1.98, 0.18, 0.19, dark);
	brick(group, 0, 0.37, -2.356, 1.2, 0.26, 0.13, dark);
	for (const side of [-1, 1]) {
		brick(group, side * 0.632, 0.664, 2.347, 0.51, 0.046, 0.04, red);
		brick(group, side * 0.635, 0.627, 2.347, 0.415, 0.025, 0.048, red);
		if (!deluxe) continue;
		brick(group, side * 0.66, 0.953, 2.13, 0.095, 0.21, 0.185, dark);
		brick(group, side * 0.927, 0.72, 2.15, 0.058, 0.059, 0.38, red);
		for (const i of [0.58, 0.79]) {
			mesh(
				group,
				new T.CylinderGeometry(0.089, 0.089, 0.17, 14),
				rim,
				i * side,
				0.296,
				2.31,
			).rotation.x = Math.PI / 2;
			mesh(
				group,
				new T.CylinderGeometry(0.069, 0.069, 0.19, 14),
				dark,
				i * side,
				0.296,
				2.31,
			).rotation.x = Math.PI / 2;
		}
	}
	if (deluxe) {
		brick(group, 0, 1.067, 2.1, 2.123, 0.064, 0.36, dark).rotation.x = -0.08;
		brick(group, 0, 1.082, 2.28, 1.04, 0.022, 0.024, red);
		for (let i = -3; i <= 3; i++)
			brick(group, i * 0.133, 0.218, 2.19, 0.032, 0.18, 0.4, dark);
		for (let i = 0; i < 5; i++)
			brick(
				group,
				0,
				0.99 + i * 0.038,
				1.59 - i * 0.083,
				1.36,
				0.026,
				0.049,
				dark,
			);
		const tag = paint(256, 86, (g) => {
			g.fillStyle = "#162638";
			g.fillRect(0, 0, 256, 86);
			g.fillStyle = "#fff4cb";
			g.font = "bold 52px Arial";
			g.textAlign = "center";
			g.fillText("WB 2027", 128, 63);
		});
		mesh(
			group,
			new T.PlaneGeometry(0.64, 0.215),
			new T.MeshBasicMaterial({ map: tag }),
			0,
			0.506,
			2.353,
		);
	}
	shade(group, 3.92, 7.2);
	return { group, metal, red, wheels };
}
export function person(shirt: string, hero = false) {
	const group = new T.Group(),
		suit = lit(shirt),
		skin = lit(hero ? "#ac6b48" : "#b87d63"),
		black = lit("#19171c"),
		pants = lit("#252a3d");
	const limbs: T.Group[] = [],
		knees: T.Group[] = [],
		elbows: T.Group[] = [];
	const torso = mesh(
		group,
		new T.CylinderGeometry(0.257, 0.198, 0.612, 8),
		suit,
		0,
		1.134,
		0,
	);
	torso.scale.z = 0.67;
	brick(group, 0, 1.45, 0, 0.155, 0.185, 0.158, skin);
	const head = mesh(
		group,
		new T.SphereGeometry(0.156, 12, 10),
		skin,
		0,
		1.63,
		0,
	);
	head.scale.set(0.87, 1.22, 0.986);
	mesh(
		group,
		new T.SphereGeometry(0.15, 12, 8),
		black,
		0,
		1.717,
		0.015,
	).scale.set(0.905, 0.831, 1);
	if (hero) {
		brick(group, 0, 1.567, -0.096, 0.196, 0.13, 0.113, black);
		const pack = lit("#1a2840"),
			straps = lit("#344862");
		mesh(
			group,
			new T.CapsuleGeometry(0.166, 0.24, 4, 9),
			pack,
			0,
			1.164,
			0.186,
		).scale.set(1.08, 1, 0.56);
		mesh(
			group,
			new T.CapsuleGeometry(0.121, 0.067, 3, 10),
			straps,
			0,
			1.086,
			0.237,
		).scale.set(1.16, 1, 0.55);
		brick(group, 0, 1.237, 0.27, 0.204, 0.02, 0.02, lit("#ffbd67"));
		for (const d of [-1, 1]) {
			brick(group, 0.134 * d, 1.275, -0.106, 0.042, 0.344, 0.046, pack);
			mesh(
				group,
				new T.SphereGeometry(0.036, 6, 5),
				skin,
				d * 0.131,
				1.63,
				0.006,
			).scale.y = 1.44;
		}
		for (const sign of [-1, 1]) {
			mesh(
				group,
				new T.SphereGeometry(0.014, 6, 5),
				black,
				sign * 0.052,
				1.649,
				-0.145,
			);
		}
		brick(group, 0, 1.413, 0, 0.281, 0.104, 0.258, suit);
	}
	for (const side of [-1, 1]) {
		const hip = new T.Group(),
			arm = new T.Group();
		group.add(hip, arm);
		hip.position.set(0.111 * side, 0.892, 0);
		arm.position.set(0.26 * side, 1.37, 0);
		const knee = new T.Group(),
			elbow = new T.Group();
		knee.position.y = -0.379;
		elbow.position.y = -0.273;
		hip.add(knee);
		arm.add(elbow);
		knees.push(knee);
		elbows.push(elbow);
		mesh(hip, new T.CapsuleGeometry(0.106, 0.279, 3, 8), pants, 0, -0.174, 0);
		mesh(
			knee,
			new T.CylinderGeometry(0.099, 0.076, 0.378, 8),
			pants,
			0,
			-0.185,
			0,
		);
		mesh(
			knee,
			new T.SphereGeometry(0.115, 9, 7),
			black,
			0,
			-0.4,
			-0.055,
		).scale.set(0.83, 0.64, 1.39);
		brick(knee, 0, -0.449, -0.053, 0.177, 0.031, 0.275, lit("#b1aa9e"));
		arm.position.x = side * 0.252;
		mesh(arm, new T.CapsuleGeometry(0.083, 0.215, 3, 8), suit, 0, -0.081, 0);
		mesh(elbow, new T.CapsuleGeometry(0.071, 0.194, 3, 8), suit, 0, -0.089, 0);
		mesh(
			elbow,
			new T.SphereGeometry(0.063, 7, 6),
			skin,
			0,
			-0.244,
			-0.012,
		).scale.y = 1.32;
		limbs.push(hip, arm);
	}
	shade(group, 1.2, 1.9);
	return {
		group,
		walk: (t: number, f: number) => {
			limbs.forEach((limb, i) => {
				limb.rotation.x = Math.sin(t) * f * (i === 0 || i === 3 ? 1 : -1);
			});
			knees.forEach((k, i) => {
				k.rotation.x = -Math.max(0, Math.cos(t) * (i ? 1 : -1)) * 0.77 * f;
				elbows[i].rotation.x = 0.21 + f * 0.48;
			});
			torso.position.y = 1.134 + Math.abs(Math.sin(t)) * 0.047 * f;
		},
	};
}
