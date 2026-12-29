import { familyStep, correctReview } from "./journey";
export function element<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	cl = "",
	label = "",
) {
	const n = document.createElement(tag);
	n.className = cl;
	n.textContent = label;
	return n;
}
export function control(label: string, run: () => void, cl = "") {
	const b = element("button", cl, label);
	b.onclick = run;
	return b;
}
type Puzzle = {
	host: HTMLElement;
	say: (x: string) => void;
	progress: (p: number) => void;
	win: () => void;
};
function triage({ host, progress, say, win }: Puzzle) {
	const forms = [
		["Training date", 96],
		["Course title", 72],
		["Hours completed", 90],
	] as const;
	let current = 0;
	const panel = element("div", "scan"),
		row = element("div", "option-row");
	function update() {
		const [field, value] = forms[current];
		const meter = element("div", "confidence");
		meter.style.setProperty("--confidence", `${value}%`);
		panel.replaceChildren(
			element("small", "", `FIELD 0${current + 1} / 03`),
			element("strong", "", field),
			element("span", "", `${value}%`),
			meter,
		);
	}
	function decide(human: boolean) {
		if (!correctReview(forms[current][1], human)) {
			say(
				human
					? "At 90% or higher the form can pass."
					: "Below 90% needs a second pair of eyes.",
			);
			return;
		}
		current++;
		progress(current / 3);
		if (current === 3) {
			win();
			return;
		}
		say(
			human
				? "Flagged for a human. One field left."
				: "Accepted. Check the next field.",
		);
		update();
	}
	row.append(
		control("Human review", () => decide(true)),
		control("Accept field", () => decide(false)),
	);
	host.append(panel, row);
	update();
}
// All elbows open to two adjacent sides. Trace the actual connected prefix.
function circuit({ host, progress, say, win }: Puzzle) {
	const order = [0, 3, 4, 1, 2, 5],
		correct = [2, 1, 2, 0, 3, 0];
	const angle = [1, 1, 0, 3, 2, 3],
		names = ["up and right", "right and down", "down and left", "left and up"];
	const net = element("div", "net");
	const tiles = angle.map((_, i) => {
		const tile = control("", () => {
			angle[i] = (angle[i] + 1) % 4;
			draw();
		});
		tile.innerHTML =
			'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 -1V18 Q32 32 46 32H65"/><circle cx="35" cy="28" r="4"/></svg>';
		return tile;
	});
	function draw() {
		let prefix = 0;
		while (prefix < 6 && angle[order[prefix]] === correct[order[prefix]])
			prefix++;
		for (const [i, b] of tiles.entries()) {
			b.setAttribute(
				"aria-label",
				`Tile ${i + 1}, ${names[angle[i]]}, turn clockwise`,
			);
			b.style.setProperty("--angle", `${angle[i] * 90}deg`);
			b.classList.toggle("linked", order.indexOf(i) < prefix);
			b.classList.toggle("needed", order[prefix] === i);
		}
		progress(prefix / 6);
		if (prefix === 6) {
			win();
			return;
		}
		say(`${prefix} / 6 linked. Turn the dotted tile clockwise.`);
	}
	net.append(...tiles);
	const board = element("div", "network");
	board.append(element("strong", "", "A"), net, element("strong", "", "B"));
	host.append(board);
	draw();
}
const marks = [
	'<path d="M12 2 22 12 12 22 2 12Z"/><circle cx="12" cy="12" r="3"/>',
	'<path d="M2 9q2-3 5 0t5 0 5 0 5 0M2 15q2-3 5 0t5 0 5 0 5 0"/>',
	'<path d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>',
];
function echo({ host, say, progress, win }: Puzzle) {
	const labels = ["Compass", "Wave", "Star"];
	const pattern = [1, 2, 0];
	let current = 0;
	const ribbon = element("div", "ribbon"),
		row = element("div", "echo-buttons");
	const notes = pattern.map((i) => element("span", "", labels[i]));
	function tap(i: number) {
		if (i !== pattern[current]) {
			say("Give them another listen. Start with Wave.");
			current = 0;
		} else {
			current++;
			say("That’s it. Keep the same order.");
		}
		progress(current / 3);
		if (current === 3) {
			win();
			return;
		}
		notes.forEach((n, i) => {
			n.classList.toggle("heard", i < current);
		});
	}
	ribbon.append(...notes);
	labels.forEach((name, i) => {
		const b = control(name, () => tap(i));
		b.innerHTML =
			'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">' +
			marks[i] +
			"</svg>" +
			name;
		row.append(b);
	});
	host.append(ribbon, row);
	say("Read the sequence above, then echo it below.");
}
function experiment({ host, say, progress, win }: Puzzle) {
	const chart = element("div", "graph"),
		slider = element("input"),
		line = element("div", "data-row"),
		readout = element("strong");
	slider.type = "range";
	slider.min = "0";
	slider.max = "10";
	slider.value = "2";
	slider.setAttribute("aria-label", "Trial setting");
	function plot(n: number) {
		const path = (v: number) =>
			Array.from({ length: 146 }, (_, i) => [
				i * 2 + 3,
				34 + 16 * Math.sin(i * 0.084 + v * 0.53) + 6 * Math.sin(i * 0.178),
			])
				.map(([x, y], i) => `${(i ? "L" : "M") + x} ${y.toFixed(2)}`)
				.join("");
		chart.innerHTML = `<svg viewBox="0 0 296 68" aria-hidden="true"><path d="${path(7)}" stroke="#fff" stroke-width="3" stroke-dasharray="4 4" fill="none"/><path d="${path(n)}" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;
		readout.textContent = n === 7 ? "Match" : `Trial ${n} / 10`;
		slider.setAttribute(
			"aria-valuetext",
			n === 7 ? "Match" : `${n} of 10, ${n < 7 ? "increase" : "decrease"}`,
		);
		progress(1 - Math.abs(7 - n) / 7);
		say(
			n === 7
				? "The result holds. Defend your work."
				: n < 7
					? "Increase the trial setting."
					: "Move back a little.",
		);
	}
	line.append(element("span", "", "Original · · ·"), readout);
	slider.oninput = () => plot(+slider.value);
	host.append(
		chart,
		line,
		slider,
		control(
			"Defend my research",
			() =>
				+slider.value === 7
					? win()
					: say("The lines still differ. Try another setting."),
			"major",
		),
	);
	plot(2);
}
function wander({ host, progress, say, win }: Puzzle) {
	const path = [0],
		board = element("div", "streets");
	const labels = [
		"Harbor",
		"Lane",
		"Heart",
		"Steps",
		"Plaza",
		"Steps",
		"Heart",
		"Lane",
		"Dome",
	];
	const tiles = labels.map((v, i) => {
		const b = control("", () => {
			if (i === path.at(-1) && path.length > 1) {
				path.pop();
				draw();
				return;
			}
			if (!familyStep(path, i)) {
				say("Choose an adjacent stop. No diagonals.");
				return;
			}
			path.push(i);
			draw();
		});
		b.setAttribute("aria-label", `Stop ${i + 1}, ${v}`);
		return b;
	});
	function draw() {
		tiles.forEach((b, i) => {
			const step = path.indexOf(i);
			b.textContent =
				step >= 0
					? String(step + 1)
					: i === 8
						? "Dome"
						: i === 2 || i === 6
							? "♥"
							: "·";
			b.className = step >= 0 ? "visited" : familyStep(path, i) ? "near" : "";
			b.setAttribute("aria-pressed", String(step >= 0));
		});
		const count = Number(path.includes(2)) + Number(path.includes(6));
		progress((count + Number(path.at(-1) === 8)) / 3);
		if (path.at(-1) === 8 && count === 2) {
			win();
			return;
		}
		say(`${count} / 2 hearts. Follow the highlighted squares.`);
	}
	board.append(...tiles);
	host.append(
		board,
		control(
			"Start path over",
			() => {
				path.splice(1);
				draw();
			},
			"quiet",
		),
	);
	draw();
}
const challenges: Record<string, (p: Puzzle) => void> = {
	dc: triage,
	systems: circuit,
	navy: echo,
	phd: experiment,
	family: wander,
};
export function challenge(id: string, p: Puzzle) {
	challenges[id](p);
}
