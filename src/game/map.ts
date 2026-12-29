import {
	cards,
	driver,
	routeTo,
	streets,
	traffic,
	type Ride,
	type Point,
} from "./road";
export function mapView(
	c: HTMLCanvasElement,
	s: Ride,
	goal: Point,
	full = false,
) {
	const g = c.getContext("2d");
	if (!g) return;
	const p = driver(s);
	if (full) {
		const scale = Math.min(1.5, window.devicePixelRatio || 1),
			w = Math.floor(c.clientWidth * scale),
			h = Math.floor(c.clientHeight * scale);
		if (w !== c.width || h !== c.height) {
			c.width = w;
			c.height = h;
		}
	}
	const w = c.width,
		h = c.height;
	const scale = full ? Math.max(w, h) / 230 : w / 405;
	g.setTransform(1, 0, 0, 1, 0, 0);
	g.fillStyle = full ? "#184259" : "#0a2334";
	g.fillRect(0, 0, w, h);
	g.translate(w / 2, h / 2);
	g.scale(scale, scale);
	if (full) {
		g.rotate(-p.h);
		g.translate(-p.x, -p.z);
	}
	function rect(x: number, z: number, a: number, b: number, color: string) {
		if (!g) return;
		g.fillStyle = color;
		g.fillRect(x - a / 2, z - b / 2, a, b);
	}
	rect(0, 0, 350, 350, "#122334");
	for (const x of streets) {
		rect(x, 0, full ? 17 : 11, 340, "#475667");
		rect(0, x, 340, full ? 17 : 11, "#475667");
		if (full) {
			rect(x, 0, 0.35, 340, "#cba965");
			rect(0, x, 340, 0.35, "#cba965");
		}
	}
	for (const x of [-120, -40, 40, 120])
		for (const z of [-120, -40, 40, 120]) {
			const park =
				(x === -40 && z === 40) ||
				(x === 120 && z === -120) ||
				(x === -120 && z === 120);
			rect(x, z, 61, 61, park ? "#2d6561" : "#203a4e");
			if (full)
				for (const dx of [-14, 14])
					for (const dz of [-14, 14]) {
						rect(x + dx - 2, z + dz + 2, 24, 24, "#0e1f2d");
						rect(x + dx, z + dz, 24, 24, park ? "#498376" : "#35546b");
						rect(x + dx, z + dz - 10, 24, 2, park ? "#639878" : "#668391");
					}
		}
	const path = routeTo(p, goal);
	g.beginPath();
	g.moveTo(p.x, p.z);
	for (const q of path) g.lineTo(q.x, q.z);
	g.lineJoin = "round";
	g.strokeStyle = "#53f4ff";
	g.lineWidth = full ? 1 : 5.7;
	g.stroke();
	const dot = (q: Point, r: number, color: string) => {
		g.beginPath();
		g.arc(q.x, q.z, r, 0, 2 * Math.PI);
		g.fillStyle = color;
		g.fill();
	};
	for (const [i, q] of cards.entries())
		if (!s.collected.has(i)) {
			dot(q, full ? 2.7 : 7.9, "#ffc65e");
			dot(q, full ? 1.1 : 3, "#7b5220");
		}
	dot(goal, full ? 9 : 13, "#79faff");
	dot(goal, full ? 6 : 6, "#0e6677");
	if (full) {
		for (let i = 0; i < 12; i++) {
			const v = traffic(i, s.time);
			if (Math.max(Math.abs(v.x), Math.abs(v.z)) <= 168)
				rect(v.x, v.z, i % 4 < 2 ? 4 : 2, i % 4 < 2 ? 2 : 4, "#c7def2");
		}
	}
	if (s.foot) dot(s.car, full ? 2.5 : 8, "#fd7c51");
	g.translate(p.x, p.z);
	g.rotate(p.h);
	if (full && !s.foot) {
		g.scale(1.22, 1.22);
		rect(0, 0, 2.58, 5.03, "#ff914e");
		rect(0, -0.27, 2.24, 2.85, "#142c44");
		rect(0, 2, 2.4, 0.39, "#ff3133");
		rect(0, -2.28, 2.4, 0.34, "#ffffcc");
		return;
	}
	const a = full ? 3 : 14;
	g.beginPath();
	g.moveTo(0, -a * 1.5);
	g.lineTo(a, a);
	g.lineTo(0, a * 0.66);
	g.lineTo(-a, a);
	g.closePath();
	g.fillStyle = "#fff";
	g.lineWidth = full ? 0.42 : 3;
	g.strokeStyle = "#041427";
	g.stroke();
	g.fill();
}
