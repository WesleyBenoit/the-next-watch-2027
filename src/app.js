// Each postcard contains its own text so moving it also moves its story.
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
	const photo = /** @type {HTMLElement} */ (piece.querySelector(".photo"));
	const fragment = /** @type {HTMLTemplateElement} */ (
		piece.querySelector("template")
	).content;
	/** @param {string} cls */
	const copy = (cls) => fragment.querySelector(`.${cls}`)?.textContent || "";
	return {
		piece,
		card,
		photo,
		name: card.querySelector(".cardline span:nth-child(2)")?.textContent || "",
		promise: copy("promise"),
		letter: copy("letter"),
		original: copy("original"),
		action: copy("act"),
		result: copy("result"),
		goal: copy("goal"),
		place: copy("place"),
		before: photo.getAttribute("aria-label") || "",
		after: fragment.querySelector(".original")?.getAttribute("data-alt") || "",
	};
});
const base = deck.map((_, index) => index);
let order = [...base];
const done = new Set();
const guide = el("guide");
const intro = guide.textContent;
const scene = dialog("scene");
const summary = dialog("journey");
const log = dialog("log");
let active = 0;
let swapping = false;
let picked = -1;
function draw() {
	const area = sea.getBoundingClientRect();
	const pts = order.map((id) => {
		const box = deck[id].card.getBoundingClientRect();
		return {
			x: box.x - area.x + box.width / 2,
			y: box.y - area.y + box.height / 2,
		};
	});
	let line = `M -4 ${area.height * 0.55}`;
	let x0 = 0,
		y0 = area.height * 0.55;
	for (const { x, y } of pts) {
		const mid = (x0 + x) / 2;
		line += ` C ${mid} ${y0 - 18} ${mid} ${y + 18} ${x} ${y}`;
		x0 = x;
		y0 = y;
	}
	line += ` Q ${x0 + 36} ${y0 - 8} ${area.width + 8} ${area.height * 0.5}`;
	for (const id of ["underway", "sailed"]) el(id).setAttribute("d", line);
}
function renderDeck() {
	for (const [index, id] of order.entries()) {
		const { piece, card, photo, before, after } = deck[id];
		const shown = done.has(id);
		if (sea.children[index + 1] !== piece)
			sea.insertBefore(piece, sea.children[index + 1] || null);
		piece.classList.toggle("revealed", shown);
		card.setAttribute(
			"aria-description",
			(swapping ? "Select for swap. " : "Open story. ") +
				(shown ? after : before),
		);
		photo.setAttribute("aria-label", shown ? after : before);
		const n = card.querySelector(".number");
		if (n) n.textContent = shown ? "✓" : `0${index + 1}`;
	}
	el("count").textContent = `${done.size} of 4 stories revealed`;
	const summaryLabel = el("summary").firstChild;
	if (summaryLabel)
		summaryLabel.nodeValue =
			done.size === 4 ? "Read my postcard " : "Follow my route ";
	draw();
}
/** @param {boolean} on */
function swapMode(on) {
	picked = -1;
	swapping = on;
	el("swap").setAttribute("aria-pressed", String(on));
	guide.textContent = on
		? "Choose two postcards to exchange their places."
		: intro;
	for (const item of deck) item.card.classList.remove("selected");
	renderDeck();
}
/** @param {number} a @param {number} b */
function exchange(a, b) {
	const i = order.indexOf(a),
		j = order.indexOf(b);
	[order[i], order[j]] = [b, a];
	swapMode(false);
	guide.textContent = `${deck[a].name} and ${deck[b].name} switched places. ${done.size === 4 ? "Your postcard has changed." : "Open all four to write your postcard."}`;
	deck[a].card.focus({ preventScroll: true });
}
el("swap").onclick = () => swapMode(!swapping);
el("reset").onclick = () => {
	order = [...base];
	done.clear();
	swapMode(false);
	guide.textContent = "Original route restored. Your journal is unchanged.";
};
function showSummary() {
	const strip = el("route");
	strip.replaceChildren();
	for (const id of order) {
		const photo = document.createElement("span");
		photo.className = `photo p${id} later`;
		photo.setAttribute("role", "img");
		photo.setAttribute("aria-label", deck[id].after);
		strip.append(photo);
	}
	el("final-note").textContent = order.map((id) => deck[id].letter).join(" ");
	el("promise").textContent = deck[order[0]].promise;
	summary.showModal();
}
el("print").onclick = () => window.print();
function nextStop() {
	const at = order.indexOf(active);
	const sequence = order.slice(at + 1).concat(order.slice(0, at));
	return sequence.find((id) => !done.has(id));
}
/** @param {boolean} revealed */
function renderScene(revealed) {
	const item = deck[active];
	const art = el("illustration");
	art.className = `photo p${active}${revealed ? " later" : ""}`;
	art.setAttribute("aria-label", revealed ? item.after : item.before);
	el("location").textContent =
		`${item.place}   /   ${revealed ? "After" : "Before"}`;
	el("story-title").textContent = `${item.name}.`;
	el("story").textContent = revealed ? item.result : item.original;
	el("commitment").textContent = revealed ? item.goal : "";
	button("back").hidden = !revealed;
	const next = nextStop();
	el("act").textContent =
		`${revealed ? (next === undefined ? "Read my postcard" : `Next · ${deck[next].place}`) : item.action}  →`;
	scene.scrollTop = 0;
}
/** @param {number} id */
function openScene(id) {
	active = id;
	renderScene(done.has(id));
	if (!scene.open) scene.showModal();
	button("act").focus({ preventScroll: true });
}
el("act").onclick = () => {
	if (!done.has(active)) {
		done.add(active);
		renderDeck();
		renderScene(true);
		return;
	}
	const next = nextStop();
	if (next === undefined) {
		scene.close();
		showSummary();
	} else openScene(next);
};
el("back").onclick = () => {
	done.delete(active);
	renderDeck();
	renderScene(false);
	button("act").focus({ preventScroll: true });
};
el("summary").onclick = () => {
	if (swapping) swapMode(false);
	const first = order.find((id) => !done.has(id));
	if (first === undefined) showSummary();
	else openScene(first);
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
		moving = true;
		piece.classList.add("moving");
		card.style.translate = `${dx}px ${dy}px`;
		const hit = target(e.clientX, e.clientY);
		deck.forEach((d, n) => {
			d.piece.classList.toggle("drop", hit === n && n !== id);
		});
		draw();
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
		else draw();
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
			openScene(id);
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
		card.classList.add("selected");
		guide.textContent = `${name} selected. Pick another postcard to swap.`;
	};
}
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape" && swapping) swapMode(false);
});
for (const modal of [scene, summary, log]) {
	modal.querySelectorAll("[data-close]").forEach((b) => {
		b.addEventListener("click", () => modal.close());
	});
	modal.onclick = (e) => {
		if (e.target === modal) modal.close();
	};
}
renderDeck();
new ResizeObserver(draw).observe(sea);
const comparison = /** @type {HTMLInputElement} */ (el("compare"));
function compare() {
	el("follow").style.clipPath =
		`inset(0 ${100 - Number(comparison.value)}% 0 0)`;
	comparison.setAttribute("aria-valuetext", `${comparison.value}% next moment`);
}
comparison.oninput = compare;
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
		`${months[i].textContent} · Who got to lead? What was I there for?`;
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
		if (summary.open) summary.close();
		selectMonth(month);
		log.showModal();
	});
});
el("export").onclick = () => {
	const data = [
		"The Next Watch | 2027",
		"My route",
		order.map((id) => deck[id].name).join(" → "),
		...notes.map((v, i) => `${months[i].textContent}\n${v}`),
	].join("\n\n");
	const url = URL.createObjectURL(
		new Blob([data], { type: "text/plain;charset=utf-8" }),
	);
	const a = document.createElement("a");
	a.href = url;
	a.download = "watch-log-2027.txt";
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 30000);
};
