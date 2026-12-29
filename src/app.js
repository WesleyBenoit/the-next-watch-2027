import { createGlobe } from "./globe.js";
import { plans } from "./plans.js";
// Story content lives beside its matching card and moves with it.
/** @param {string} id */
function el(id) {
	const node = document.getElementById(id);
	if (!node) throw new Error(`Missing element ${id}`);
	return node;
}
/** @param {string} id */
const button = (id) => /** @type {HTMLButtonElement} */ (el(id));
/** @param {string} id */
const dialog = (id) => /** @type {HTMLDialogElement} */ (el(id));
const sea = el("sea");
const pieces = Array.from(
	document.querySelectorAll(".piece"),
	(n) => /** @type {HTMLElement} */ (n),
);

const deck = pieces.map((piece) => {
	const card = /** @type {HTMLButtonElement} */ (piece.querySelector("button"));
	const fragment = /** @type {HTMLTemplateElement} */ (
		piece.querySelector("template")
	).content;
	/** @param {string} cls */
	const read = (cls) => fragment.querySelector(`.${cls}`)?.textContent || "";
	const name = card.querySelector(".label")?.textContent || "";
	const slug = piece.dataset.id || "";
	const frame = /** @type {HTMLImageElement} */ (el(`frame-${slug}`));
	return {
		name,
		slug,
		frame,
		piece,
		card,
		first: read("first"),
		second: read("second"),
		place: read("station"),
		headline: read("lead"),
		story: read("prose"),
		goal: read("step"),
		letter: read("letter"),
		promise: read("promise"),
		alt: read("desc"),
	};
});
const base = deck.map((_, i) => i);
const layoutKey = "horizon.2027.order";
const family = deck.findIndex((d) => d.slug === "family");
const notice = el("order-status");
const limited = "Order is temporary. Browser storage unavailable.";
function loadLayout() {
	/** @type {string|null|undefined} */ let raw;
	try {
		raw = localStorage.getItem(layoutKey);
	} catch {
		notice.textContent = limited;
	}
	if (raw == null) return [...base];
	try {
		const saved = JSON.parse(raw);
		if (
			Array.isArray(saved) &&
			saved.length === base.length &&
			new Set(saved).size === base.length
		) {
			const ids = saved.map((slug) =>
				deck.findIndex((item) => item.slug === slug),
			);
			if (ids.every((i) => i >= 0)) return ids;
		}
	} catch {
		/* A damaged layout must not affect the journal. */
	}
	notice.textContent = "Saved order unreadable. Showing the original board.";
	return [...base];
}
let order = loadLayout();
/** @type {number[] | null} */
let previousOrder = null;
function isDefault() {
	return order.every((v, i) => v === i);
}
function persist() {
	try {
		if (isDefault()) localStorage.removeItem(layoutKey);
		else
			localStorage.setItem(
				layoutKey,
				JSON.stringify(order.map((i) => deck[i].slug)),
			);
		notice.textContent = "";
	} catch {
		notice.textContent = limited;
	}
}
const guide = el("guide");
const intro = guide.textContent;
const scene = dialog("scene");
const summary = dialog("journey");
const log = dialog("log");
const board = dialog("storyboard");
const stage = el("stage");
const photo = /** @type {HTMLImageElement} */ (el("photo"));
const home = {
	first: "Horizon",
	second: "2027",
	place: el("location").textContent,
	headline: el("story").textContent,
	slug: "home",
};
let active = -1,
	swapping = false,
	picked = -1;
const interval = 3000;
let timer = 0,
	remaining = interval,
	started = 0,
	filming = false;
function playLabel() {
	el("playText").textContent = filming
		? timer
			? "Pause film"
			: "Resume film"
		: isDefault()
			? "Play 15s film"
			: "Replay 15s film";
	el("play").classList.toggle("playing", !!timer);
	el("explore").hidden = filming;
	el("skip").hidden = el("film-track").hidden = !filming;
	stage.classList.toggle("filming", filming);
	stage.classList.toggle("paused", filming && !timer);
}
function stopPlay() {
	window.clearTimeout(timer);
	timer = 0;
	if (filming && active >= 0) {
		el("story").textContent = deck[active].headline;
		scheduleSky();
	}
	filming = false;
	playLabel();
}
function renderDeck() {
	const first = order[0] === family;
	const familyButton = el("family-first");
	familyButton.setAttribute("aria-pressed", String(first));
	familyButton
		.querySelector("span")
		?.replaceChildren(
			first
				? previousOrder
					? "Undo family first"
					: "Family leads · reset"
				: "Put family first",
		);

	for (const [index, id] of order.entries()) {
		const { piece, card } = deck[id];
		if (sea.children[index] !== piece)
			sea.insertBefore(piece, sea.children[index] || null);
		const num = card.querySelector(".number");
		if (num) num.textContent = `0${index + 1}`;
		card.setAttribute(
			"aria-pressed",
			String(swapping ? picked === id : id === active),
		);
		card.classList.toggle("selected", swapping && picked === id);
	}
	const pos = order.indexOf(active) + 1;
	el("current").textContent = `0${pos}`;
	el("elapsed").style.width = `${pos * 20}%`;
}
/** @param {boolean} enabled */
function swapMode(enabled) {
	picked = -1;
	swapping = enabled;
	el("swap").setAttribute("aria-pressed", String(enabled));
	el("swap")
		.querySelector("span")
		?.replaceChildren(enabled ? "Cancel" : "Arrange");
	guide.textContent = enabled ? "Select two cards to swap." : intro;
	renderDeck();
}
/** @param {number} a @param {number} b */
function exchange(a, b) {
	const ai = order.indexOf(a),
		bi = order.indexOf(b);
	[order[ai], order[bi]] = [b, a];
	previousOrder = null;
	persist();
	if (active !== -1) display(-1);
	swapMode(false);
	guide.textContent = `${deck[order[0]].name} leads the film and letter.`;
	deck[a].card.focus({ preventScroll: true });
}
el("swap").onclick = () => {
	stopPlay();
	swapMode(!swapping);
};
el("reset").onclick = () => {
	stopPlay();
	order = [...base];
	previousOrder = null;
	persist();
	choose(-1);
	swapMode(false);
	guide.textContent = "Order restored. Your notes are unchanged.";
};
el("family-first").onclick = () => {
	const first = order[0] === family;
	if (first) {
		order = previousOrder ?? [...base];
		previousOrder = null;
	} else {
		previousOrder = [...order];
		order = [family, ...order.filter((id) => id !== family)];
	}
	persist();
	choose(first ? -1 : family);
	guide.textContent = first
		? "Order restored. Drag to change the ending."
		: "My last promise is now to my kids.";
};
const copy = /** @type {HTMLElement} */ (document.querySelector(".copy"));
/** @param {number} id */
function display(id) {
	active = id;
	const item = deck[id] || home;
	stage.dataset.scene = item.slug;
	stage.setAttribute("aria-description", (deck[id] ?? deck[0]).alt);
	scheduleSky();
	deck.forEach((d, i) => {
		d.frame.classList.toggle("visible", i === Math.max(id, 0));
	});
	el("line1").textContent = item.first;
	el("line2").textContent = item.second;
	el("location").textContent = item.place;
	el("story").textContent = filming ? plans[id].film : item.headline;
	el("overview").setAttribute("aria-pressed", String(id === -1));
	el("explore")
		.querySelector("span")
		?.replaceChildren(id === -1 ? "Explore my vision" : "My first step");
	playLabel();
	copy.classList.remove("appear");
	void copy.offsetWidth;
	copy.classList.add("appear");
	if (swapping) swapMode(false);
	renderDeck();
}
/** @param {number} id */
function choose(id) {
	stopPlay();
	display(id);
	if (window.scrollY > 10)
		window.scrollTo({
			top: 0,
			behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
				? "instant"
				: "smooth",
		});
}
function showSummary() {
	stopPlay();
	const strip = el("route");
	strip.replaceChildren();
	for (const id of order) {
		const img = document.createElement("img");
		img.src = deck[id].frame.src;
		img.alt = deck[id].alt;
		strip.append(img);
	}
	el("final-note").textContent = order.map((id) => deck[id].letter).join(" ");
	el("promise").textContent = deck[order[0]].promise;
	summary.showModal();
}
function pauseFilm() {
	if (!timer) return;
	window.clearTimeout(timer);
	timer = 0;
	remaining = Math.max(0, remaining - (performance.now() - started));
	playLabel();
}
function advance() {
	started = performance.now();
	timer = window.setTimeout(() => {
		const next = order[order.indexOf(active) + 1];
		if (next === undefined) {
			showSummary();
			return;
		}
		remaining = interval;
		display(next);
		advance();
	}, remaining);
	scheduleSky();
	playLabel();
}
function play() {
	if (timer) {
		pauseFilm();
		return;
	}
	if (!filming) {
		window.scrollTo({ top: 0, behavior: "instant" });
		filming = true;
		remaining = interval;
		display(order[0]);
	}
	advance();
}
el("play").onclick = play;
for (const id of ["launch", "game-link"]) {
	el(id).addEventListener("click", () => {
		stopPlay();
		if (swapping) swapMode(false);
	});
}
el("replay").onclick = () => {
	summary.close();
	play();
	button("play").focus({ preventScroll: true });
};
el("skip").onclick = showSummary;
document.addEventListener("visibilitychange", () => {
	if (document.hidden) pauseFilm();
});
el("home").onclick = el("overview").onclick = () => choose(-1);
el("summary").onclick = () => {
	if (swapping) swapMode(false);
	showSummary();
};
el("reorder").onclick = () => {
	summary.close();
	swapMode(true);
	el("swap").focus();
};
el("print").onclick = () => window.print();
el("next").onclick = () =>
	choose(order[(order.indexOf(active) + 1) % order.length]);
el("prev").onclick = () =>
	choose(
		order[Math.max(0, order.indexOf(active)) - 1] ?? order[order.length - 1],
	);
/** @param {number} id */
function openScene(id) {
	stopPlay();
	display(id);
	const item = deck[id];
	photo.src = item.frame.src;
	photo.alt = item.alt;
	el("where").textContent = `2027 goal · ${item.place}`;
	el("aspiration").textContent = item.headline;
	el("story-title").textContent = item.name;
	el("detail").textContent = item.story;
	el("commitment").textContent = item.goal;
	const next = order[order.indexOf(id) + 1];
	el("act")
		.querySelector("span")
		?.replaceChildren(
			next === undefined ? "Read my future letter" : "Next vision",
		);
	if (!scene.open) scene.showModal();
	scene.scrollTop = 0;
}
el("explore").onclick = () => openScene(active < 0 ? order[0] : active);
el("act").onclick = () => {
	const next = order[order.indexOf(active) + 1];
	if (next === undefined) {
		scene.close();
		showSummary();
	} else openScene(next);
};
for (const [id, { piece, card, name }] of deck.entries()) {
	let x = 0,
		y = 0,
		moving = false,
		suppress = false,
		pointer = -1;
	card.onpointerdown = (e) => {
		if (swapping || e.button !== 0 || !e.isPrimary) return;
		suppress = false;
		x = e.clientX;
		y = e.clientY;
		pointer = e.pointerId;
		card.setPointerCapture(pointer);
	};
	/** @param {number} px @param {number} py */
	function target(px, py) {
		let nearest = -1,
			distance = Infinity;
		const box = sea.getBoundingClientRect();
		if (px < box.left || px > box.right || py < box.top || py > box.bottom)
			return -1;
		for (const [n, item] of deck.entries()) {
			const b = item.piece.getBoundingClientRect();
			const d = Math.hypot(px - b.x - b.width / 2, py - b.y - b.height / 2);
			if (d < distance) {
				distance = d;
				nearest = n;
			}
		}
		return nearest;
	}
	card.onpointermove = (e) => {
		if (pointer !== e.pointerId) return;
		const dx = e.clientX - x,
			dy = e.clientY - y;
		if (!moving && Math.hypot(dx, dy) < 7) return;
		if (!moving) stopPlay();
		moving = true;
		piece.classList.add("moving");
		card.style.translate = `${dx}px ${dy}px`;
		const hit = target(e.clientX, e.clientY);
		deck.forEach((d, n) => {
			d.piece.classList.toggle("drop", hit === n && n !== id);
		});
	};
	/** @param {PointerEvent} e */
	function finish(e) {
		if (e.pointerId !== pointer) return;
		pointer = -1;
		if (!moving) return;
		moving = false;
		suppress = true;
		const hit = target(e.clientX, e.clientY);
		piece.classList.remove("moving");
		for (const d of deck) d.piece.classList.remove("drop");
		card.style.translate = "";
		if (e.type === "pointerup" && hit >= 0 && hit !== id) exchange(id, hit);
	}
	card.onpointerup = finish;
	card.onpointercancel = finish;
	card.onlostpointercapture = finish;
	card.onclick = (e) => {
		if (suppress && e.detail > 0) {
			suppress = false;
			return;
		}
		if (!swapping) {
			choose(id);
			return;
		}
		if (picked === id) {
			swapMode(false);
			card.focus();
			return;
		}
		if (picked >= 0) {
			exchange(picked, id);
			return;
		}
		picked = id;
		renderDeck();

		guide.textContent = `${name} selected. Pick a second card.`;
	};
}

document.addEventListener("keydown", (e) => {
	if (
		document.querySelector("dialog[open]") ||
		e.altKey ||
		e.metaKey ||
		e.ctrlKey
	)
		return;
	if (e.key === "Escape") {
		stopPlay();
		if (swapping) swapMode(false);
		else choose(-1);
	}
	if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
		if (swapping) return;
		e.preventDefault();
		button(e.key === "ArrowLeft" ? "prev" : "next").click();
	}
});
for (const modal of document.querySelectorAll("dialog")) {
	modal.querySelectorAll("[data-close]").forEach((b) => {
		b.addEventListener("click", () => modal.close());
	});
	modal.onclick = (e) => {
		if (e.target === modal) modal.close();
	};
}
el("about").onclick = () => {
	stopPlay();
	dialog("making").showModal();
	dialog("making").scrollTop = 0;
};
renderDeck();
playLabel();

const comparison = /** @type {HTMLInputElement} */ (el("compare"));
function compare() {
	el("follow").style.clipPath =
		`inset(0 ${100 - Number(comparison.value)}% 0 0)`;
	comparison.setAttribute(
		"aria-valuetext",
		`${comparison.value}% family scene`,
	);
}
comparison.oninput = compare;
el("before").onclick = () => {
	comparison.value = "0";
	compare();
};
el("after").onclick = () => {
	comparison.value = "100";
	compare();
};
compare();

// Each month has a separate key so changing one cannot overwrite other months.
const months = Array.from(
	document.querySelectorAll("[data-month]"),
	(n) => /** @type {HTMLButtonElement} */ (n),
);
const editor = /** @type {HTMLTextAreaElement} */ (el("note"));
const key = "next-watch.2027.note.";
let month = 0;
const unsaved = new Set();
const notes = months.map((_, i) => {
	try {
		return (localStorage.getItem(key + i) || "").slice(0, 800);
	} catch {
		unsaved.add(i);
		return "";
	}
});
const transient = "Storage unavailable. Export before leaving.";
function noteStatus() {
	updatePreview();
	if (unsaved.size > 0 && !unsaved.has(month))
		el("saved").textContent =
			"Other notes may be unsaved. Export before leaving.";
	el("length").textContent = `${editor.value.length} / 800`;
	months.forEach((b, i) => {
		b.classList.toggle("has-note", !!notes[i]);
		b.setAttribute("aria-pressed", String(i === month));
	});
}
function save() {
	notes[month] = editor.value;
	try {
		if (editor.value) localStorage.setItem(key + month, editor.value);
		else localStorage.removeItem(key + month);
		unsaved.delete(month);
		el("saved").textContent = editor.value
			? "Saved in this browser."
			: "Note cleared.";
	} catch {
		unsaved.add(month);
		el("saved").textContent = transient;
	}
	noteStatus();
}
/** @param {number} i */
function selectMonth(i) {
	month = i;
	editor.value = notes[i];
	el("prompt").textContent =
		`${months[i].textContent} · What did I build? Who was I there for?`;
	el("saved").textContent = !unsaved.has(i)
		? editor.value
			? "Saved in this browser."
			: "No note yet."
		: transient;
	noteStatus();
}
editor.oninput = save;

months.forEach((b, i) => {
	b.onclick = () => selectMonth(i);
});
document.querySelectorAll("[data-log]").forEach((b) => {
	b.addEventListener("click", () => {
		stopPlay();
		if (summary.open) summary.close();
		selectMonth(month);
		el("preview").hidden = true;
		log.showModal();
	});
});
el("export").onclick = () => {
	const data = [
		"Horizon 2027",
		"My route",
		order.map((id) => deck[id].name).join(" → "),
		...notes.map((v, i) => `${months[i].textContent}\n${v}`),
	].join("\n\n");
	downloadFile(
		new Blob([data], { type: "text/plain;charset=utf-8" }),
		"watch-log-2027.txt",
	);
};
// All downloads are generated in this browser. Journal text never enters the visual export.
/** @param {Blob} data @param {string} filename */
function downloadFile(data, filename) {
	const url = URL.createObjectURL(data);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const poster = /** @type {HTMLCanvasElement} */ (el("poster"));
let generation = 0;
/** @type {Blob | null} */
let output = null;
/** @param {boolean} tall */
async function designPoster(tall) {
	const version = ++generation;
	output = null;
	button("png").disabled = true;
	poster.hidden = true;
	el("result").textContent = "Preparing your layout…";
	el("tall").setAttribute("aria-pressed", String(tall));
	el("wide").setAttribute("aria-pressed", String(!tall));
	try {
		await Promise.all([
			...deck.map((d) => d.frame.decode()),
			document.fonts.load("800 96px Orbitron"),
			document.fonts.load("700 40px Space"),
		]);
		if (version !== generation) return;
		const context = poster.getContext("2d", { willReadFrequently: true });
		if (!context) throw Error("Canvas unavailable");
		const p = context;
		poster.width = tall ? 1440 : 2560;
		poster.height = tall ? 2560 : 1440;
		const W = poster.width,
			H = poster.height;
		p.fillStyle = "#040a14";
		p.fillRect(0, 0, W, H);
		const main = deck[order[0]];
		/** @param {typeof main} item @param {number} x @param {number} y @param {number} w @param {number} h @param {boolean} feature */
		function pane(item, x, y, w, h, feature) {
			const img = item.frame,
				scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
			const dx =
				(img.naturalWidth * scale - w) *
				({ dc: 0.74, navy: 0.86, systems: 0.69, phd: 0.79, family: 0.99 }[
					item.slug
				] ?? 0.72);
			const dy = (img.naturalHeight * scale - h) * 0.22;
			p.save();
			p.beginPath();
			p.roundRect(x, y, w, h, feature ? 0 : 24);
			p.clip();
			p.drawImage(
				img,
				x - dx,
				y - dy,
				img.naturalWidth * scale,
				img.naturalHeight * scale,
			);
			const grad = p.createLinearGradient(0, y, 0, y + h);
			grad.addColorStop(0, "#050d1911");
			grad.addColorStop(0.48, "#050d1900");
			grad.addColorStop(1, feature ? "#040a14" : "#020815f9");
			p.fillStyle = grad;
			p.fillRect(x, y, w, h);
			p.restore();
		}
		const margin = tall ? 70 : 115;
		const mainH = tall ? 1140 : 1000;
		pane(main, 0, 0, W, mainH, true);
		if (!tall) {
			const dark = p.createLinearGradient(0, 0, W * 0.64, 0);
			dark.addColorStop(0, "#040a14f5");
			dark.addColorStop(0.57, "#040a14ac");
			dark.addColorStop(1, "#040a1400");
			p.fillStyle = dark;
			p.fillRect(0, 0, W, mainH);
		}
		const y = tall ? 998 : 207;
		p.fillStyle = "#9aeeff";
		p.font = "700 32px Space";
		p.letterSpacing = "6px";
		p.fillText("WESLEY BENOIT   /   MY GOALS", margin, y);
		p.font = `800 ${tall ? 119 : 175}px Orbitron`;
		p.letterSpacing = "-4px";
		p.fillStyle = "#fff";
		p.fillText("HORIZON", margin, y + (tall ? 155 : 218));
		p.fillStyle = "#7eeeff";
		p.fillText("2027", margin, y + (tall ? 292 : 405));
		p.letterSpacing = "0px";
		p.fillStyle = "#f2f8ff";
		p.font = "700 48px Space";
		p.fillText(`01   /   ${main.name}`, margin, y + (tall ? 390 : 530));
		const gap = 24,
			cols = tall ? 2 : 4,
			width = (W - 2 * margin - (cols - 1) * gap) / cols;
		const top = tall ? 1480 : 960,
			height = tall ? 427 : 345;
		order.slice(1).forEach((id, k) => {
			const x = margin + (k % cols) * (width + gap),
				yy = top + Math.floor(k / cols) * (height + gap);
			pane(deck[id], x, yy, width, height, false);
			p.font = "700 34px Space";
			p.fillStyle = "#fff";
			p.fillText(`0${k + 2}   ${deck[id].name}`, x + 32, yy + height - 35);
		});
		p.fillStyle = "#aabfd5";
		p.font = "500 29px Space";
		p.fillText(
			"My 2027 vision board     /     Washington, D.C. and beyond",
			margin,
			H - (tall ? 98 : 60),
		);
		poster.hidden = false;
		el("result").textContent = "Preparing download…";
		const blob = await new Promise((resolve) =>
			poster.toBlob(resolve, "image/png"),
		);
		if (version !== generation) return;
		if (!blob) throw Error("Could not encode image");
		output = blob;
		button("png").disabled = false;
		el("result").textContent = "";
	} catch {
		if (version === generation)
			el("result").textContent =
				"The artwork could not load. Check your connection and select a size to retry.";
	}
}
el("download").onclick = () => {
	stopPlay();
	board.showModal();
	designPoster(window.innerWidth < 700);
};
board.onclose = () => {
	generation++;
	output = null;
	poster.width = 0;
	poster.height = 0;
};
el("wide").onclick = () => designPoster(false);
el("tall").onclick = () => designPoster(true);
el("png").onclick = () => {
	const file = poster.width > poster.height ? "desktop" : "phone";
	if (output) downloadFile(output, `Horizon-2027-${file}.png`);
};
// A subtle sky layer reacts to the pointer. It runs only while the points settle.
const sky = /** @type {HTMLCanvasElement} */ (el("stars"));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const stars = Array.from({ length: 110 }, (_, k) => ({
	x: (k * 0.618034) % 1,
	y: ((k * 73.159) % 113) / 175,
	depth: ((k % 13) + 1) / 13,
}));
let tx = 0,
	ty = 0,
	ox = 0,
	oy = 0,
	frame = 0;
function paint() {
	frame = 0;
	const ctx = sky.getContext("2d");
	if (!ctx) return;
	const dpr = Math.min(2, window.devicePixelRatio);
	const w = sky.clientWidth,
		h = sky.clientHeight;
	if (sky.width !== Math.round(w * dpr) || sky.height !== Math.round(h * dpr)) {
		sky.width = Math.round(w * dpr);
		sky.height = Math.round(h * dpr);
	}
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	ctx.clearRect(0, 0, w, h);
	if (reduced.matches) return;
	if (filming) {
		// Move a point of light through a perspective star field. The original
		// illustrations stay still, including faces in the family portrait.
		const phase = Math.min(
			1,
			(interval - remaining + (timer ? performance.now() - started : 0)) /
				interval,
		);
		const tint = active === family ? "255,209,142" : "133,237,255";
		const alpha = Math.max(0, Math.sin(phase * Math.PI));
		ctx.lineWidth = 1.25;
		for (const s of stars) {
			const z = 1.45 - ((s.depth + phase * 0.34) % 1);
			const x = w * (0.5 + (s.x - 0.5) / z),
				y = h * (0.29 + (s.y - 0.33) / z);
			if (y > h * 0.59 || x > w * 0.63) continue;
			ctx.fillStyle = `rgba(${tint},${alpha * 0.72})`;
			ctx.beginPath();
			ctx.arc(x, y, Math.min(1.25, 0.67 / z), 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.shadowColor = `rgb(${tint})`;
		ctx.shadowBlur = 9;
		for (let k = 0; k < 44; k++) {
			const t = phase - k * 0.0034;
			if (t < 0) break;
			const x = w * (0.025 + 0.68 * t),
				y = h * (0.46 - 0.26 * Math.sin(t * 2.05) - 0.08 * t);
			ctx.fillStyle = `rgba(${tint},${alpha * (1 - k / 44)})`;
			ctx.beginPath();
			ctx.arc(x, y, k === 0 ? 2.8 : 1.2 - k * 0.017, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.shadowBlur = 0;
		if (timer) scheduleSky();
		return;
	}
	if (active !== -1) return;
	ox += (tx - ox) * 0.12;
	oy += (ty - oy) * 0.12;
	for (const s of stars) {
		ctx.fillStyle = `rgba(186,229,255,${0.23 + s.depth * 0.68})`;
		ctx.beginPath();
		ctx.arc(
			s.x * w + ox * s.depth,
			s.y * h + oy * s.depth,
			0.25 + s.depth * 0.88,
			0,
			Math.PI * 2,
		);
		ctx.fill();
	}
	if (Math.abs(tx - ox) + Math.abs(ty - oy) > 0.08) scheduleSky();
}
function scheduleSky() {
	if (!frame) frame = requestAnimationFrame(paint);
}
stage.addEventListener("pointermove", (e) => {
	if (e.pointerType !== "mouse" || reduced.matches || active !== -1) return;
	tx = (e.clientX / window.innerWidth - 0.5) * 24;
	ty = (e.clientY / window.innerHeight - 0.5) * 20;
	scheduleSky();
});
new ResizeObserver(scheduleSky).observe(sky);
reduced.addEventListener("change", scheduleSky);
// Keep a single order for the cover, film, globe, and December letter.
if (!isDefault()) {
	display(order[0]);
	guide.textContent = "Order restored from this browser.";
}
const world = dialog("world");
const globe = createGlobe(
	/** @type {HTMLCanvasElement} */ (el("earth")),
	plans,
	showPlan,
	el("map-help"),
);
/** @param {string} text @param {()=>void} action */
function control(text, action) {
	const b = document.createElement("button");
	b.textContent = text;
	b.onclick = action;
	return b;
}
/** @param {string} parent @param {number} index */
function markChoice(parent, index) {
	Array.from(el(parent).children).forEach((b, i) => {
		b.setAttribute("aria-pressed", String(i === index));
	});
}
for (const [id, d] of deck.entries()) {
	const pick = () => {
		markChoice("prompts", id);
		el("quote").textContent = `“${plans[id].quote}”`;
		el("reason").textContent = plans[id].reason;
	};
	el("prompts").append(control(d.name, pick));
	if (id === family) pick();
}
/** @param {number} id */
function showPlan(id) {
	const plan = plans[id];
	markChoice("stops", order.indexOf(id));
	el("city").textContent = plan.city;
	el("plan-name").textContent = deck[id].name;
	el("december").textContent = `“${deck[id].letter}”`;
	const list = el("quarters");
	list.replaceChildren();
	for (let q = 3; q >= 0; q--) {
		const entry = document.createElement("li");
		const action = plan.steps[q];
		const milestone = control(action, () => {
			selectMonth(q * 3);
			el("suggested").textContent = `${deck[id].name} · ${action}`;
			el("preview").hidden = false;
			updatePreview();
			log.showModal();
			log.scrollTop = 0;
		});
		const label = document.createElement("strong");
		label.textContent = `Q${q + 1}`;
		milestone.prepend(label);
		entry.append(milestone);
		list.append(entry);
	}
	globe.center(id, order);
}
function openWorld() {
	stopPlay();
	if (scene.open) scene.close();
	if (swapping) swapMode(false);
	el("stops").replaceChildren(
		...order.map((id) => control(deck[id].name, () => showPlan(id))),
	);
	world.showModal();
	world.scrollTop = 0;
	showPlan(active < 0 ? order[0] : active);
}
el("atlas").onclick = el("see-plan").onclick = openWorld;
world.onclose = globe.stop;

function updatePreview() {
	if (el("preview").hidden) return;
	el("append-status").textContent = "";
	const add = button("append");
	add.textContent = `+ Add to ${months[month].textContent}`;
	const text = el("suggested").textContent ?? "";
	const duplicate = editor.value.split("\n").includes(text);
	const next = editor.value ? `${editor.value}\n${text}` : text;
	add.disabled = duplicate || next.length > editor.maxLength;
	if (add.disabled)
		el("append-status").textContent = duplicate
			? "Already in this month."
			: "Not enough space. Choose another month or shorten the note.";
	return next;
}
el("append").onclick = () => {
	const next = updatePreview();
	if (!next || button("append").disabled) return;
	editor.value = next;
	save();
	el("preview").hidden = true;
	editor.focus();
};
el("dismiss").onclick = () => {
	el("preview").hidden = true;
	editor.focus();
};
