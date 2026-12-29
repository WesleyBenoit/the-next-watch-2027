// Orthographic projection of a unit sphere. Draw only when the camera changes.
/** @typedef {[number,number,number]} Point */
const rad = Math.PI / 180;
/** @param {number} lat @param {number} lon @returns {Point} */
function xyz(lat, lon) {
	const a = lat * rad,
		b = lon * rad;
	return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
}
/** @param {Point} a @param {Point} b */
function flight(a, b) {
	// Normalized chords trace the shorter great circle, with a slight lift.
	return Array.from({ length: 81 }, (_, i) => {
		const t = i / 80;
		const p = a.map((v, j) => v * (1 - t) + b[j] * t);
		const scale = (1 + 0.064 * Math.sin(t * Math.PI)) / Math.hypot(...p);
		return /** @type {Point} */ (p.map((v) => v * scale));
	});
}
/**
 * @param {HTMLCanvasElement} canvas
 * @param {{lat:number,lon:number}[]} stops
 * @param {(id:number)=>void} choose
 * @param {HTMLElement} hint
 */
export function createGlobe(canvas, stops, choose, hint) {
	const ctx = canvas.getContext("2d");
	if (!ctx) {
		canvas.hidden = true;
		hint.textContent = "3D view unavailable. Choose any goal to see its plan.";
		return { center() {}, stop() {} };
	}
	const c = ctx;
	const pins = stops.map((p) => xyz(p.lat, p.lon));
	const grid = [
		...Array.from({ length: 12 }, (_, i) =>
			Array.from({ length: 91 }, (_, k) => xyz(k * 2 - 90, i * 30)),
		),
		...Array.from({ length: 5 }, (_, i) =>
			Array.from({ length: 181 }, (_, k) => xyz(i * 30 - 60, k * 2)),
		),
	];
	/** @type {Point[]} */
	const dots = [];
	/** @type {Point[][]} */
	let paths = [];
	/** @type {{x:number,y:number,id:number}[]} */
	let targets = [];
	let frame = 0,
		lon = 0,
		lat = 0,
		active = -1,
		ready = false;
	const size = 900,
		r = 380;
	canvas.width = canvas.height = size;
	async function land() {
		try {
			const response = await fetch("./land.json");
			if (!response.ok) throw Error();
			const rows = await response.json();
			for (const [y, ...xs] of rows)
				for (const x of xs) dots.push(xyz(y / 10, x / 10));
			canvas.dataset.land = "loaded";
			if (canvas.closest("dialog[open]")) draw();
		} catch {
			hint.textContent =
				"Land detail unavailable. The stops and plan still work.";
		}
	}
	function draw() {
		c.setTransform(1, 0, 0, 1, size / 2, size / 2);
		c.clearRect(-size / 2, -size / 2, size, size);
		const l = lon * rad,
			a = lat * rad,
			sl = Math.sin(l),
			cl = Math.cos(l),
			sa = Math.sin(a),
			ca = Math.cos(a);
		/** @param {Point} p @returns {Point} */
		function view([x, y, z]) {
			const front = x * sl + z * cl;
			return [
				(x * cl - z * sl) * r,
				(front * sa - y * ca) * r,
				front * ca + y * sa,
			];
		}
		/** @param {number} x @param {number} y @param {number} radius */
		function disk(x, y, radius) {
			c.beginPath();
			c.arc(x, y, radius, 0, Math.PI * 2);
		}
		const ocean = c.createRadialGradient(-184, -204, 8, 0, 0, r);
		ocean.addColorStop(0, "#105879");
		ocean.addColorStop(0.7, "#072448");
		ocean.addColorStop(0.95, "#031933");
		ocean.addColorStop(1, "#11678a");
		c.shadowColor = "#23bfffaa";
		c.shadowBlur = 44;
		disk(0, 0, r);
		c.fillStyle = ocean;
		c.fill();
		c.shadowBlur = 0;
		c.lineWidth = 2.3;
		c.strokeStyle = "#93f6ff";
		c.stroke();
		c.lineWidth = 1.2;
		c.strokeStyle = "#9ecbfd66";
		/** @param {Point[]} line */
		function trace(line) {
			let visible = false;
			c.beginPath();
			for (const p of line) {
				const [x, y, z] = view(p);
				if (z < 0) {
					visible = false;
					continue;
				}
				if (visible) c.lineTo(x, y);
				else c.moveTo(x, y);
				visible = true;
			}
			c.stroke();
		}
		for (const line of grid) trace(line);
		c.fillStyle = "#6cecff";
		for (const dot of dots) {
			const [x, y, z] = view(dot);
			if (z <= 0) continue;
			c.globalAlpha = 0.32 + z * 0.62;
			disk(x, y, 1.15 + z * 1.8);
			c.fill();
		}
		c.globalAlpha = 1;
		c.strokeStyle = "#ffcb81";
		c.lineWidth = 2.7;
		c.shadowColor = "#ff9932";
		c.shadowBlur = 9;
		for (const line of paths) trace(line);
		c.shadowBlur = 0;
		targets = [];
		for (const [id, p] of pins.entries()) {
			const [x, y, z] = view(p);
			if (z < 0) continue;
			targets.push({ x, y, id });
			if (id === active) continue;
			c.fillStyle = "#ffe3b3";
			disk(x, y, 7);
			c.fill();
			c.strokeStyle = "#ffcb85";
			c.lineWidth = 2;
			disk(x, y, 13);
			c.stroke();
		}
		const selected = targets.find((p) => p.id === active);
		if (selected) {
			const { x, y } = selected;
			disk(x, y, 35);
			c.fillStyle = "#ffae4326";
			c.fill();
			c.strokeStyle = "#ffcf83";
			c.lineWidth = 2.4;
			c.stroke();
			disk(x, y, 14);
			c.fillStyle = "#ffac46";
			c.fill();
			c.strokeStyle = "#ffefcf";
			c.lineWidth = 4;
			c.stroke();
		}
	}
	function stop() {
		cancelAnimationFrame(frame);
		frame = 0;
		pointer = -1;
	}
	/** @param {number} id @param {number[]} route */
	function center(id, route) {
		stop();
		active = id;
		paths = route.slice(1).map((v, i) => flight(pins[route[i]], pins[v]));
		const from = lon,
			start = lat,
			dest = stops[id];
		const diff = dest.lon - from - 360 * Math.round((dest.lon - from) / 360);
		const animate =
			ready && !matchMedia("(prefers-reduced-motion: reduce)").matches;
		const time = performance.now();
		function step() {
			const t = animate ? Math.min(1, (performance.now() - time) / 710) : 1;
			const k = t * t * (3 - 2 * t);
			lon = from + diff * k;
			lat = start + (dest.lat - start) * k;
			draw();
			if (t < 1) frame = requestAnimationFrame(step);
		}
		step();
		if (!ready) {
			ready = true;
			land();
		}
	}
	let pointer = -1,
		x0 = 0,
		y0 = 0,
		l0 = 0,
		a0 = 0,
		dragging = false;
	/** @param {number} x @param {number} y */
	function turn(x, y) {
		lon = x;
		lat = Math.max(-87, Math.min(87, y));
		draw();
	}
	canvas.onpointerdown = (e) => {
		if (!e.isPrimary || e.button !== 0) return;
		stop();
		pointer = e.pointerId;
		canvas.setPointerCapture(pointer);
		x0 = e.clientX;
		y0 = e.clientY;
		l0 = lon;
		a0 = lat;
		dragging = false;
	};
	canvas.onpointermove = (e) => {
		if (pointer !== e.pointerId) return;
		const dx = e.clientX - x0,
			dy = e.clientY - y0;
		if (!dragging && Math.hypot(dx, dy) < 5) return;
		dragging = true;
		const scale = 155 / canvas.clientWidth;
		turn(l0 - dx * scale, a0 + dy * scale);
	};
	canvas.onpointerup = (e) => {
		if (pointer !== e.pointerId) return;
		pointer = -1;
		if (dragging) return;
		const rect = canvas.getBoundingClientRect(),
			x = ((e.clientX - rect.left) / rect.width - 0.5) * size,
			y = ((e.clientY - rect.top) / rect.height - 0.5) * size;
		const nearby = targets.filter((t) => Math.hypot(t.x - x, t.y - y) < 46);
		// Washington and Arlington share a marker at this scale.
		const hit = nearby.find((t) => t.id !== active) ?? nearby[0];
		if (hit) choose(hit.id);
	};
	canvas.onlostpointercapture = canvas.onpointercancel = () => {
		pointer = -1;
	};
	canvas.onkeydown = (e) => {
		if (
			!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(
				e.key,
			)
		)
			return;
		e.preventDefault();
		stop();
		if (e.key === "Home") choose(active);
		else
			turn(
				lon + (e.key === "ArrowLeft" ? -12 : e.key === "ArrowRight" ? 12 : 0),
				lat + (e.key === "ArrowUp" ? 12 : e.key === "ArrowDown" ? -12 : 0),
			);
	};
	return { center, stop };
}
