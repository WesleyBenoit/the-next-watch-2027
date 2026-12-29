import * as T from "three";
import {
	palette,
	angle,
	bearing,
	cards,
	distance,
	driver,
	pedestrian,
	routeTo,
	type Point,
	type Ride,
	traffic,
} from "./road";
import { coupe, person, put } from "./models";
import { makeSky, scenery } from "./world";
export function buildView(canvas: HTMLCanvasElement) {
	const renderer = new T.WebGLRenderer({
		canvas,
		antialias: true,
		alpha: false,
		powerPreference: "high-performance",
	});
	renderer.setClearColor(0x97bfdf);
	const scene = new T.Scene();
	scene.fog = new T.FogExp2(0xe6bfab, 0.0056);
	const camera = new T.PerspectiveCamera(61, 1, 0.11, 825);
	const hemi = new T.HemisphereLight(0xfff7fa, 0x9b8baa, 1.86);
	const sun = new T.DirectionalLight(0xffdfa4, 2.04);
	sun.position.set(85, 79, -56);
	scene.add(hemi, sun);
	const sky = makeSky(scene),
		wheel = scenery(scene);
	const main = coupe(palette[0], true),
		hero = person("#175983", true);
	scene.add(main.group, hero.group);
	const vehicles = Array.from({ length: 12 }, (_, i) =>
		coupe(
			["#dee8f2", "#2d4458", "#e9b555", "#497b96", "#852b21", "#b7aca4"][i % 6],
		),
	);
	const locals = Array.from({ length: 11 }, (_, i) =>
		person(["#197969", "#ce7122", "#8e4675", "#4c6995"][i % 4]),
	);
	for (const obj of [...vehicles, ...locals]) scene.add(obj.group);
	const marker = new T.Group();
	scene.add(marker);
	const neon = new T.MeshBasicMaterial({ color: 0x66fbff });
	const circle = new T.Mesh(new T.TorusGeometry(8.1, 0.185, 7, 56), neon);
	circle.position.y = 0.26;
	circle.rotation.x = Math.PI * 0.5;
	marker.add(circle);
	const pillar = new T.Mesh(
		new T.CylinderGeometry(7, 8.1, 3, 42, 1, true),
		new T.MeshBasicMaterial({
			color: 0x26e3fa,
			transparent: true,
			opacity: 0.135,
			side: T.DoubleSide,
			depthWrite: false,
		}),
	);
	pillar.position.y = 1.5;
	marker.add(pillar);
	const arrow = new T.Mesh(new T.OctahedronGeometry(1.3), neon);
	marker.add(arrow);
	const pickups = cards.map((c) => {
		const group = new T.Group();
		const ring = new T.Mesh(
			new T.TorusGeometry(1.4, 0.096, 6, 32),
			new T.MeshBasicMaterial({ color: 0xffcf69 }),
		);
		const token = new T.Mesh(
			new T.OctahedronGeometry(0.69),
			new T.MeshPhongMaterial({ color: 0xffc63f, emissive: 0xac5910 }),
		);
		group.add(ring, token);
		scene.add(group);
		group.position.set(c.x, 1.7, c.z);
		return group;
	});
	const arrows = Array.from({ length: 11 }, () => {
		const o = new T.Group();
		for (const d of [-1, 1]) {
			const m = new T.Mesh(new T.BoxGeometry(1.09, 0.036, 0.232), neon);
			m.position.set(d * 0.435, 0, 0);
			m.rotation.y = -d * 0.58;
			o.add(m);
		}
		scene.add(o);
		return o;
	});
	let yaw = 0,
		initial = true,
		lastFoot = false;
	const target = new T.Vector3();
	let quality = 1,
		slow = 0;
	function draw(
		s: Ride,
		goal: Point,
		dt: number,
		orbit: number,
		reduce: boolean,
		leg = 0,
	) {
		const width = canvas.clientWidth,
			height = canvas.clientHeight;
		if (!width || !height) return;
		if (dt > 0.052) slow += 1;
		else slow = Math.max(0, slow - 0.5);
		if (slow >= 6) {
			quality = Math.max(0.49, quality * 0.76);
			slow = 0;
		}
		const density =
			quality *
			Math.min(
				window.devicePixelRatio || 1,
				1.4,
				Math.sqrt(1160000 / (width * height)),
			);
		const w = Math.round(width * density),
			h = Math.round(height * density);
		if (canvas.width !== w || canvas.height !== h) {
			renderer.setSize(w, h, false);
			camera.aspect = width / height;
			camera.updateProjectionMatrix();
		}
		hemi.color.set(
			["#fff7fa", "#f4fbff", "#deeaff", "#ffebd7", "#ffd9ce"][leg],
		);
		sun.color.set(["#ffdfa4", "#fff1d6", "#ffce9e", "#ffc68f", "#ffaf70"][leg]);
		sky.material.color.set(
			["#ffffff", "#d8f1ff", "#b4caeb", "#ffdcc3", "#ffb598"][leg],
		);
		scene.fog?.color.set(
			["#e6bfab", "#b1c3cd", "#9496b6", "#c6a49c", "#d28a86"][leg],
		);
		put(main.group, s.car);
		put(hero.group, s.walker);
		hero.group.visible = s.foot;
		main.metal.color.set(palette[s.paint]);
		if (!s.foot)
			for (const wheel of main.wheels)
				wheel.rotation.x -= (s.speed * dt) / 0.407;
		main.red.color.set(s.boosting ? "#fffbaa" : "#ff3135");
		hero.walk(s.steps, Math.min(1, Math.abs(s.speed) * 0.135));
		const p = driver(s);
		vehicles.forEach((v, i) => {
			const q = traffic(i, s.time);
			v.group.visible =
				Math.max(Math.abs(q.x), Math.abs(q.z)) < 168 &&
				distance(p, q) < 120 &&
				distance(s.car, q) > 2.6;
			put(v.group, q);
		});
		locals.forEach((v, i) => {
			const q = pedestrian(i, s.time);
			v.group.visible = distance(q, p) < 76;
			put(v.group, q);
			v.group.position.y = 0.34;
			v.walk(s.time * 4.7 + i, 0.4);
		});
		wheel.rotation.z = reduce ? 0 : s.time * 0.095;
		marker.position.set(goal.x, 0, goal.z);
		arrow.position.y = 4.1 + (reduce ? 0 : Math.sin(s.time * 3) * 0.41);
		arrow.rotation.y = reduce ? 0 : s.time;
		pickups.forEach((v, i) => {
			v.visible = !s.collected.has(i);
			v.rotation.y = reduce ? 0 : s.time * 1.6;
			v.position.y = 1.86 + (reduce ? 0 : Math.sin(i + s.time * 3) * 0.2);
		});
		const path = routeTo(p, goal);
		let b = p as Point,
			idx = 0;
		for (const a of path) {
			const r = bearing(b, a),
				d = distance(b, a);
			for (let k = idx ? 3 : 6; k < d - 1 && idx < arrows.length; k += 7) {
				const o = arrows[idx++];
				o.visible = true;
				o.rotation.y = -r;
				o.position.set(b.x + Math.sin(r) * k, 0.087, b.z - Math.cos(r) * k);
			}
			b = a;
		}
		for (; idx < arrows.length; idx++) arrows[idx].visible = false;
		if (initial || lastFoot !== s.foot || reduce) {
			yaw = p.h + orbit;
			initial = false;
		} else yaw += angle(p.h + orbit - yaw) * (1 - Math.exp(-dt * 8));
		lastFoot = s.foot;
		const portrait = width / height < 0.85;
		const back = (s.foot ? 4.66 : 7.3) + (portrait ? 1.15 : 0);
		const lift = s.foot ? 2.36 : 3.5;
		let safe = back;
		for (let k = 1; k <= back; k += 0.35) {
			const cx = p.x - Math.sin(yaw) * k,
				cz = p.z + Math.cos(yaw) * k;
			if (
				Math.abs(cx - Math.round(cx / 80) * 80) > 12 &&
				Math.abs(cz - Math.round(cz / 80) * 80) > 12
			) {
				safe = Math.max(1.6, k - 0.5);
				break;
			}
		}
		camera.position.set(
			p.x - Math.sin(yaw) * safe,
			lift + (back - safe) * 0.4,
			p.z + Math.cos(yaw) * safe,
		);
		const reach = s.foot ? 4.3 : 7;
		target.set(
			p.x + Math.sin(yaw) * reach,
			s.foot ? 1.19 : 1.04,
			p.z - Math.cos(yaw) * reach,
		);
		camera.lookAt(target);
		const fov = (portrait ? 73 : 60) + (s.boosting && !reduce ? 7 : 0);
		camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 6));
		camera.updateProjectionMatrix();
		sky.position.copy(camera.position);
		renderer.render(scene, camera);
	}
	function dispose() {
		const materials = new Set<T.Material>(),
			geometry = new Set<T.BufferGeometry>();
		scene.traverse((o) => {
			if (o instanceof T.Mesh) {
				geometry.add(o.geometry);
				for (const mat of Array.isArray(o.material) ? o.material : [o.material])
					materials.add(mat);
				if (o instanceof T.InstancedMesh) o.dispose();
			}
		});
		for (const mat of materials) {
			if ("map" in mat && mat.map instanceof T.Texture) mat.map.dispose();
			mat.dispose();
		}
		for (const g of geometry) g.dispose();
		renderer.dispose();
	}
	return { draw, dispose };
}
