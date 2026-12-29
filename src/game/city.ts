import {
	palette,
	angle,
	bearing,
	cards,
	circuit,
	clamp,
	distance,
	driver,
	newRide,
	race,
	recover,
	routeTo,
	sites,
	switchMode,
	tick,
	type Ride,
	type Point,
} from "./road";
import { mapView } from "./map";
import type { Chapter } from "./journey";
import type { Score } from "./score";
import type { buildView } from "./drive";
const el = (id: string) => document.getElementById(id) as HTMLElement;
const text = (id: string, value: string) => {
	const n = el(id);
	if (n.textContent !== value) n.textContent = value;
};
const pads = [
	"ArrowLeft",
	"ArrowRight",
	"ArrowUp",
	"ArrowDown",
	"KeyW",
	"KeyA",
	"KeyS",
	"KeyD",
	"Space",
	"ShiftLeft",
	"ShiftRight",
];

const names = ["Sunset", "Sea glass", "Silver", "Cherry", "Lime", "Gold"];
export function cityGame(score: Score, onArrival: (skip: boolean) => void) {
	const city = el("drive-view"),
		guide = el("road-tools"),
		street = el("boulevard") as HTMLCanvasElement,
		overhead = el("overhead") as HTMLCanvasElement,
		radar = el("radar") as HTMLCanvasElement;
	const keys = new Set<string>(),
		touches = new Map<number, string>();
	const motion = matchMedia("(prefers-reduced-motion: reduce)");
	let s = newRide(),
		place = sites.dc,
		chapter: Chapter,
		index = 0,
		previous: Ride | undefined;
	let view: ReturnType<typeof buildView> | undefined;
	let stale = 0,
		active = false,
		paused = false,
		loading = false,
		lost = false;
	let frame = 0,
		last = 0,
		toast = 0,
		orbit = 0,
		drag: number | undefined,
		px = 0,
		lastHUD = 0;
	let best = 0;
	const dest = () => circuit[s.gate] ?? place;
	const raceMode = () => s.gate >= 0;
	const blocked = () => paused || !active || !guide.hidden;
	function notify(msg: string, seconds = 3.8) {
		text("street-note", msg);
		el("street-note").hidden = false;
		toast = s.time + seconds;
	}
	function resetKeys() {
		keys.clear();
		touches.clear();
		drag = undefined;
		orbit = 0;
		for (const pad of document.querySelectorAll("#drive-view .pressed"))
			pad.classList.remove("pressed");
	}
	function toggleGuide(value: boolean) {
		resetKeys();
		guide.hidden = !value;
		for (const n of city.children)
			if (n instanceof HTMLElement && n !== guide) n.inert = value;
		if (value) {
			score.engine(0, false);
			el("to-road").focus();
			text("race", raceMode() ? "Leave time trial" : "Time trial");
			const colors = el("paints");
			colors.replaceChildren();
			text(
				"prize",
				raceMode()
					? "Drive through seven gates as fast as you can. The clock runs only while you play."
					: `Gold memories · ${s.collected.size} / 5. Each one unlocks a new paint color.`,
			);
			for (let i = 0; i <= s.collected.size; i++) {
				const b = document.createElement("button");
				b.style.setProperty("--paint", palette[i]);
				b.setAttribute("aria-label", names[i]);
				b.setAttribute("aria-pressed", String(s.paint === i));
				b.onclick = () => {
					s.paint = i;
					toggleGuide(false);
				};
				colors.append(b);
			}
		} else {
			last = 0;
			if (active) city.focus({ preventScroll: true });
		}
	}
	function title() {
		const trial = raceMode();
		text(
			"leg-index",
			trial
				? `Time trial   /   Gate 0${s.gate + 1} · 07`
				: `Drive   /   0${index + 1} of 05`,
		);
		text("destination", trial ? "Potomac Circuit" : chapter.goal);
		text("district", trial ? "" : place.label);
		text("arrive", trial ? "End trial" : "Skip drive");
		el("pilot").hidden = el("mode").hidden = trial;
		el("drive-view").dataset.trial = trial ? "yes" : "no";
	}
	function recoverRide() {
		recover(s, dest());
		resetKeys();
		notify("Back on the road.", 1.5);
	}
	function mode() {
		if (raceMode()) return;
		switchMode(s);
		resetKeys();
		notify(
			s.foot
				? "On foot · Hold Shift or Run to sprint."
				: "Back behind the wheel.",
			2.6,
		);
	}
	function controls() {
		const down = (code: string) =>
			keys.has(code) || [...touches.values()].includes(code);
		return {
			gas:
				Number(down("ArrowUp") || down("KeyW")) -
				Number(down("ArrowDown") || down("KeyS")),
			steer:
				Number(down("ArrowRight") || down("KeyD")) -
				Number(down("ArrowLeft") || down("KeyA")),
			brake: down("Space"),
			boost: down("ShiftLeft") || down("ShiftRight"),
		};
	}
	function stop() {
		active = false;
		cancelAnimationFrame(frame);
		resetKeys();
		score.engine(0, false);
		city.hidden = true;
		el("street-note").hidden = true;
	}
	function arrive(skip = false) {
		if (!active) return;
		if (raceMode()) endTrial(false);
		s.speed = s.sway = s.steering = 0;
		s.assist = false;
		s.boosting = false;
		const p = driver(s);
		p.x = place.x;
		p.z = place.z;
		stop();
		onArrival(skip);
	}
	function beginTrial() {
		previous = s;
		s = newRide();
		s.collected = new Set(previous.collected);
		s.paint = previous.paint;
		race(s);
		title();
		notify("Seven gates · Follow the blue arrows. Go!", 2.4);
	}
	function endTrial(finished: boolean) {
		const number = s.routeTime;
		if (!previous) return;
		previous.collected = s.collected;
		previous.paint = s.paint;
		s = previous;
		previous = undefined;
		s.speed = 0;
		s.assist = false;
		title();
		resetKeys();
		if (finished) {
			const record = !best || number < best;
			if (record) best = number;
			notify(
				`Finish · ${number.toFixed(2)}s   /   ${record ? "New best!" : `Best ${best.toFixed(2)}s`}`,
				6,
			);
		} else notify("Back to the story.", 2);
	}
	function fallback() {
		view?.dispose();
		view = undefined;
		lost = true;
		street.hidden = true;
		overhead.hidden = false;
		city.dataset.view = "map";
	}
	async function ready() {
		if (view || loading || lost) return;
		loading = true;
		const serial = stale;
		try {
			if (!window.WebGL2RenderingContext) throw Error("Map mode");
			const m = await import("./drive.js");
			if (serial !== stale || lost || !active) return;
			const v = m.buildView(street);
			view = v;
			street.hidden = false;
			overhead.hidden = true;
			city.dataset.view = "3d";
			last = 0;
		} catch {
			if (serial === stale) fallback();
		} finally {
			if (serial === stale) loading = false;
		}
	}
	street.addEventListener("webglcontextlost", (e) => {
		e.preventDefault();
		fallback();
	});
	function updateHud(goal: Point) {
		const p = driver(s),
			path = routeTo(p, goal),
			a = path[0];
		const dist = path.reduce(
			(d, b, i) => d + distance(i ? path[i - 1] : p, b),
			0,
		);
		const heading = angle(bearing(p, a) - p.h);
		el("bearing").style.transform = `rotate(${heading}rad)`;
		text("distance", `${Math.ceil(dist)} m`);
		if (raceMode()) text("district", `${s.routeTime.toFixed(1)} s`);
		text("tokens", `◆  ${s.collected.size} / ${cards.length}`);
		text("mph", String(Math.round(Math.abs(s.speed) * 2.237)).padStart(2, "0"));
		text("unit", s.foot ? "Foot" : "MPH");
		el("power").style.setProperty("--charge", `${s.boost * 100}%`);
		text(
			"mode",
			s.foot ? (distance(s.car, p) > 5 ? "Call car" : "Get in") : "Get out",
		);
		text("nitro", s.foot ? "Run" : "Boost");
		text(
			"pilot",
			s.assist ? "Take control" : s.foot ? "Auto-walk" : "Auto-drive",
		);
		el("pilot").setAttribute("aria-pressed", String(s.assist));
		city.classList.toggle("turbo", s.boosting);
		if (s.time > toast) el("street-note").hidden = true;
		text(
			"key-tip",
			s.assist
				? "Steer to take control"
				: s.foot
					? "WASD to walk  ·  Shift to run  ·  E for car"
					: "WASD to drive  ·  Shift to boost  ·  Space to drift",
		);
		score.engine(Math.abs(s.speed), !s.foot);
		mapView(radar, s, goal);
	}
	function loop(now: number) {
		if (!active) return;
		frame = requestAnimationFrame(loop);
		if (blocked()) {
			last = 0;
			return;
		}
		const dt = last ? Math.min(0.28, (now - last) / 1000) : 1 / 60;
		last = now;
		if (drag === undefined) orbit *= Math.exp(-dt * 5);
		const control = controls();
		if (control.gas || control.steer || control.brake) s.assist = false;
		const n = Math.ceil(dt * 60);
		for (let i = 0; i < n; i++) {
			const msg = tick(s, dest(), control, dt / n);
			if (msg) notify(`◆   ${msg}   ·   ${names[s.paint]} unlocked`, 4.2);
			if (distance(driver(s), dest()) < (raceMode() ? 10 : 9)) {
				if (!raceMode()) {
					arrive();
					return;
				}
				s.gate++;
				if (s.gate === circuit.length) {
					endTrial(true);
					break;
				}
				title();
				notify(`Gate ${s.gate}   /   ${s.routeTime.toFixed(1)} s`, 1.1);
			}
		}
		if (view) {
			try {
				view.draw(s, dest(), dt, orbit, motion.matches, index);
			} catch {
				fallback();
			}
		}
		if (!view) mapView(overhead, s, dest(), true);
		if (now - lastHUD >= 65 || !lastHUD) {
			lastHUD = now;
			updateHud(dest());
		}
	}
	function open(c: Chapter, i: number) {
		chapter = c;
		index = i;
		place = sites[c.id];
		paused = false;
		active = true;
		city.hidden = false;
		const p = driver(s);
		if (i > 0) p.h = bearing(p, routeTo(p, place)[0]);
		toggleGuide(false);
		title();
		lastHUD = 0;
		city.dataset.view = view ? "3d" : lost ? "map" : "loading";
		street.hidden = !view;
		overhead.hidden = !!view;
		updateHud(dest());
		void ready();
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(loop);
	}
	function close() {
		stop();
		stale++;
		loading = false;
		view?.dispose();
		view = undefined;
		previous = undefined;
		guide.hidden = true;
		s = newRide();
	}
	function pause(value: boolean) {
		paused = value;
		last = 0;
		resetKeys();
		if (value) score.engine(0, false);
	}
	el("arrive").onclick = () => (raceMode() ? endTrial(false) : arrive());
	el("pilot").onclick = () => {
		s.assist = !s.assist;
		resetKeys();
		updateHud(dest());
		city.focus({ preventScroll: true });
	};
	el("city-guide").onclick = () => toggleGuide(true);
	el("to-road").onclick = () => toggleGuide(false);
	el("tow").onclick = () => {
		toggleGuide(false);
		if (raceMode()) {
			race(s);
			title();
			notify("Circuit restarted.");
		} else recoverRide();
	};
	el("race").onclick = () => {
		toggleGuide(false);
		if (raceMode()) endTrial(false);
		else beginTrial();
	};
	el("quick").onclick = () => {
		toggleGuide(false);
		arrive(true);
	};
	el("mode").onclick = () => {
		mode();
		city.focus({ preventScroll: true });
	};
	window.addEventListener("blur", resetKeys);
	window.addEventListener("keyup", (e) => keys.delete(e.code));
	window.addEventListener("keydown", (e) => {
		if (!active || paused || e.altKey || e.metaKey || e.ctrlKey) return;
		if (e.code === "Escape" && !guide.hidden) {
			e.preventDefault();
			toggleGuide(false);
			return;
		}
		if (!guide.hidden) return;
		if (pads.includes(e.code)) {
			if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
			e.preventDefault();
			keys.add(e.code);
		} else if (!e.repeat) {
			if (e.code === "KeyE") mode();
			if (e.code === "KeyR" && !raceMode()) recoverRide();
			if (e.code === "KeyM") toggleGuide(true);
		}
	});
	for (const pad of city.querySelectorAll<HTMLElement>("[data-press]")) {
		pad.addEventListener("pointerdown", (e) => {
			e.preventDefault();
			pad.setPointerCapture(e.pointerId);
			touches.set(e.pointerId, pad.dataset.press ?? "");
			pad.classList.add("pressed");
		});
		pad.addEventListener("lostpointercapture", (e) => {
			touches.delete(e.pointerId);
			pad.classList.remove("pressed");
		});
	}
	street.addEventListener("pointerdown", (e) => {
		drag = e.pointerId;
		px = e.clientX;
		street.setPointerCapture(e.pointerId);
	});
	street.addEventListener("pointermove", (e) => {
		if (drag === e.pointerId) {
			orbit = clamp(orbit + (px - e.clientX) * 0.009, -3.14, 3.14);
			px = e.clientX;
		}
	});
	street.addEventListener("lostpointercapture", () => {
		drag = undefined;
	});
	function snapshot() {
		return { collected: [...s.collected], paint: s.paint };
	}
	function restore(collected: number[], paint: number, last?: string) {
		s.collected = new Set(collected);
		s.paint = paint;
		if (last) {
			s.car.x = sites[last].x;
			s.car.z = sites[last].z;
		}
	}
	return { open, close, pause, snapshot, restore };
}
