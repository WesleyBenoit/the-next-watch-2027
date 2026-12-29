import { challenge, element, control } from "./challenges";
import {
	type Chapter,
	type Moment,
	ending,
	itinerary,
	targets,
	totals,
	values,
} from "./journey";
import { atmosphere } from "./atmosphere";
import { slot, encode, decode } from "./save";
import { cityGame } from "./city";
import { Score } from "./score";
import { poster } from "./souvenir";

function find<T extends HTMLElement = HTMLElement>(id: string) {
	const e = document.getElementById(id);
	if (!e) throw Error(`Missing game control ${id}`);
	return e as T;
}
const dialog = find<HTMLDialogElement>("adventure"),
	root = find("horizon"),
	theater = find("theater"),
	canvas = find<HTMLCanvasElement>("weather"),
	still = find<HTMLImageElement>("place-shot"),
	memory = find<HTMLImageElement>("memory-scene");
const hud = find("missions"),
	puzzle = find("puzzle"),
	feedback = find("feedback"),
	pause = find("break-screen"),
	inspect = find("in-scene"),
	thought = find("thought");
const air = atmosphere(canvas);
still.onerror = () => {
	if (!still.getAttribute("src")?.startsWith("worlds/")) return;
	still.src = `art/${root.dataset.place}.webp`;
};
memory.onerror = () => {
	memory.hidden = true;
};
let route: Chapter[] = [],
	memories: Moment[] = [];
let phase: "drive" | "play" | "decision" | "end" | "reel" = "play";
let turns = 0,
	resumeTarget: HTMLElement | null = null;

const music = find("music");
const score = new Score((mode) => {
	const text =
		mode === "off"
			? "Music off"
			: mode === "unavailable"
				? "Retry music"
				: mode === "paused"
					? "Paused"
					: "Music on";
	music.setAttribute("aria-pressed", String(mode === "on"));
	music.setAttribute("aria-label", text);
	music.querySelector("span")?.replaceChildren(text);
	root.dataset.audio = mode;
});
let driving = true;
const city = cityGame(score, (skip) => {
	if (skip) driving = false;
	enterMission();
});
const glimpses: Record<string, string> = {
	dc: "It’s early enough that the coffee is still hot. I keep thinking about the person who fills out this form every Friday. I want to give that hour back.",
	systems:
		"The pencil stops at the same step twice. Two teams have been typing the same record. That’s where my first piece of software should start.",
	navy: "There’s a pause before the Sailor begins. Every part of me wants to fill it. I wait. That little bit of silence belongs to them.",
	phd: "I’ve been rehearsing the hard questions for weeks. The one I care about most is simple. Can somebody else get the same result?",
	family:
		"My daughter’s glasses are sitting beside the hats. We have no schedule today. I want my children to remember that I was the last one ready to leave.",
};
function peek(open: boolean) {
	thought.hidden = !open;
	inspect.setAttribute("aria-expanded", String(open));
	inspect
		.querySelector("b")
		?.replaceChildren(open ? "Back to play" : "Look closer");
	inspect.querySelector("span")?.replaceChildren(open ? "−" : "+");
	root.classList.toggle("looking", open);
	hud.inert = open;
}
inspect.onclick = () => peek(Boolean(thought.hidden));
function stage(chapter: Chapter) {
	still.src = `worlds/${chapter.id}.webp`;
	still.alt = `${chapter.place} imagined in 2027`;
	thought.textContent = glimpses[chapter.id];
	inspect.hidden = false;
	peek(false);
	air.play(chapter.id);
}
function say(text: string) {
	feedback.textContent = text;
}
function info(zone: string, heading: string, description: string) {
	find("zone").textContent = zone;
	find("level").textContent = heading;
	find("mission").textContent = description;
	puzzle.replaceChildren();
	say("");
	dialog.scrollTop = 0;
	hud.focus({ preventScroll: true });
}
function photo(id: string) {
	air.stop();
	peek(false);
	inspect.hidden = true;
	theater.hidden = true;
	memory.hidden = false;
	memory.src = `art/${id}.webp`;
	memory.alt = "";
}
function counters() {
	const count = totals(memories);
	find("values").replaceChildren(
		...values.map((v, i) => {
			const n = element("span", "", `${v} `);
			const amount = element(
				"b",
				"",
				count[i] >= targets[i]
					? `${count[i]}h ✓`
					: `${count[i]} / ${targets[i]}`,
			);
			if (count[i] >= targets[i]) n.className = "earned";
			n.append(amount);
			return n;
		}),
	);
	find("chapters").replaceChildren(
		...route.map((c, i) => {
			const mark = element(
				"span",
				i < memories.length ? "past" : i === memories.length ? "now" : "",
				i < memories.length ? "✓" : String(i + 1),
			);
			mark.setAttribute("role", "img");
			mark.setAttribute(
				"aria-label",
				c.goal +
					(i < memories.length
						? " completed"
						: i === memories.length
							? " in progress"
							: " ahead"),
			);
			return mark;
		}),
	);
}
function progress(f: number) {
	root.style.setProperty("--done", `${Math.round(100 * f)}%`);
}
function begin() {
	const chapter = route[memories.length];
	turns++;
	progress(0);
	phase = driving ? "drive" : "play";
	root.dataset.phase = phase;
	root.dataset.place = chapter.id;
	root.style.setProperty("--tone", chapter.color);
	memory.hidden = true;
	theater.hidden = false;
	pause.hidden = true;
	setBlocked(false);
	counters();
	find("song-name").textContent = chapter.song;
	score.play(chapter.track);
	if (driving) {
		theater.hidden = true;
		peek(false);
		city.open(chapter, memories.length);
		return;
	}
	enterMission();
}
function enterMission() {
	const chapter = route[memories.length];
	phase = "play";
	root.dataset.phase = phase;
	theater.hidden = false;
	info(
		`0${memories.length + 1} / 05   ·   ${chapter.place}`,
		chapter.goal,
		chapter.challenge,
	);
	const serial = turns;
	challenge(chapter.id, {
		host: puzzle,
		say,
		progress,
		win: () => {
			if (turns !== serial || phase !== "play") return;
			phase = "decision";
			root.dataset.phase = phase;
			photo(chapter.id);
			info(`${chapter.goal}   /   Complete`, "One hour back", chapter.win);
			const q = element("p", "invest", "Where should I spend it?");
			const picks = chapter.choices.map((m) => {
				const b = control(
					m.title,
					() => {
						if (phase !== "decision" || serial !== turns) return;
						memories.push(m);
						if (memories.length === route.length) finish();
						else begin();
					},
					"pick",
				);
				b.append(element("small", "", `${m.value} +1`));
				return b;
			});
			puzzle.append(q, ...picks);
			say("Aim for 1 craft hour, 1 service hour and 2 family hours.");
		},
	});
	stage(chapter);
}
function finish() {
	city.close();
	turns++;
	const serial = turns;
	phase = "end";
	root.dataset.phase = phase;
	const result = ending(memories);
	root.dataset.place = result.id;
	root.style.setProperty("--tone", "#ffce93");
	photo(result.id);
	counters();
	find("song-name").textContent = "In the Picture";
	score.play("in-the-picture");
	info("My December 2027   /   5 goals reached", result.title, result.body);
	const choices = control("Relive my five choices", () => rewind(0), "revisit");
	const save = control(
		"Save my ending",
		async () => {
			save.disabled = true;
			say("Creating a keepsake…");
			try {
				const blob = await poster(route, memories, result);
				if (!dialog.open || serial !== turns) return;
				const url = URL.createObjectURL(blob);
				const link = element("a");
				link.href = url;
				link.download = "Horizon-2027-my-ending.png";
				link.click();
				window.setTimeout(() => URL.revokeObjectURL(url), 30000);
				say("Your keepsake is ready.");
			} catch {
				if (serial === turns)
					say("The image could not be made. Take a screenshot or try again.");
			} finally {
				save.disabled = false;
			}
		},
		"major",
	);
	const row = element("div", "option-row");
	row.append(save, control("Play again", start));
	puzzle.append(element("p", "earned-note", result.next), choices, row);
}
// Inside the ending, replay a single hour, or try the life that the other decision would have created.
function rewind(i: number) {
	turns++;
	const chapter = route[i],
		past = memories[i],
		other = chapter.choices.find((m) => m !== past);
	if (!other) return;
	phase = "reel";
	root.dataset.phase = phase;
	root.dataset.place = chapter.id;
	root.style.setProperty("--tone", chapter.color);
	photo(chapter.id);
	score.play(chapter.track);
	find("song-name").textContent = chapter.song;
	info(`Hour 0${i + 1} / 05   ·   ${chapter.place}`, chapter.title, past.line);
	const offer = control(
		other.title,
		() => {
			memories[i] = other;
			finish();
		},
		"pick",
	);
	offer.append(element("small", "", `${other.value} +1`));
	const nav = element("div", "option-row");
	nav.append(
		control(i === 0 ? "My ending" : "Previous hour", () =>
			i === 0 ? finish() : rewind(i - 1),
		),
		control(
			i === 4 ? "My ending" : "Next hour",
			() => (i === 4 ? finish() : rewind(i + 1)),
			"major",
		),
	);
	puzzle.append(
		element("p", "invest", "What if I spent that hour differently?"),
		offer,
		nav,
	);
	say("Change one choice to see the new ending.");
}
function setBlocked(value: boolean) {
	for (const el of root.querySelectorAll<HTMLElement>(
		".gamehead,.playfield,.gamefoot,#drive-view",
	))
		el.inert = value;
}
function readSlot() {
	try {
		return decode(localStorage.getItem(slot));
	} catch {
		return undefined;
	}
}
const checkpoint = find("save-ride"),
	erase = find("clear-ride"),
	advice = find("saved-note");
function savedLabel() {
	const data = readSlot();
	erase.hidden = !data;
	for (const id of ["launch", "game-link"]) {
		const b = find(id);
		if (b.lastChild?.nodeType === Node.TEXT_NODE)
			b.lastChild.nodeValue = data ? " Continue game" : " Play my future";
	}
	return data;
}
savedLabel();
checkpoint.onclick = () => {
	if (memories.length >= route.length) return;
	const { collected, paint } = city.snapshot();
	try {
		localStorage.setItem(
			slot,
			encode(route, memories, collected, paint, driving),
		);
		if (!savedLabel()) throw Error("Storage unavailable");
		advice.textContent =
			"Saved on this device. Continue game resumes this chapter from the last stop.";
	} catch {
		advice.textContent =
			"Couldn’t save on this device. Stay in the game to keep playing.";
	}
};
erase.onclick = () => {
	try {
		localStorage.removeItem(slot);
		savedLabel();
		advice.textContent =
			"Saved checkpoint cleared. Your current game is still open.";
	} catch {
		advice.textContent = "Couldn’t clear the checkpoint. Check site storage.";
	}
};
function rest() {
	if (!pause.hidden || !dialog.open) return;
	checkpoint.hidden = memories.length >= route.length;
	const data = savedLabel();
	advice.textContent =
		(data ? `Saved through ${data.choices.length} of 5 goals. ` : "") +
		(checkpoint.hidden
			? "Save your ending from the final scene."
			: "Save completed goals and unlocked colors here. Your current mission restarts when you return.");
	resumeTarget = document.activeElement as HTMLElement;
	air.stop();
	city.pause(true);
	score.pause(true);
	pause.hidden = false;
	setBlocked(true);
	find("resume-game").focus();
}
function resume() {
	pause.hidden = true;
	setBlocked(false);
	score.pause(false);
	city.pause(false);
	if (phase === "play") air.play(route[memories.length].id);
	(resumeTarget && root.contains(resumeTarget) ? resumeTarget : hud).focus({
		preventScroll: true,
	});
}
function start() {
	city.close();
	driving = true;
	memories = [];
	route = itinerary(
		Array.from(
			document.querySelectorAll<HTMLElement>(".piece"),
			(p) => p.dataset.id || "",
		),
	);
	if (!dialog.open) dialog.showModal();
	begin();
}
function closeGame() {
	dialog.close();
}
function leave() {
	turns++;
	city.close();
	score.close();
	air.stop();
	peek(false);
	setBlocked(false);
	pause.hidden = true;
	puzzle.replaceChildren();
	memory.removeAttribute("src");
}
find("exit-game").onclick = find("leave-game").onclick = closeGame;
find("restart-game").onclick = start;
find("launch").onclick = find("game-link").onclick = () => {
	const data = savedLabel();
	if (!data) {
		start();
		return;
	}
	city.close();
	route = data.route;
	memories = data.choices;
	driving = data.driving;
	city.restore(data.collected, data.paint, route[memories.length - 1]?.id);
	dialog.showModal();
	begin();
};
find("resume-game").onclick = resume;
find("rest").onclick = rest;
music.onclick = () => score.toggle();
dialog.onclose = () => {
	if (!dialog.open) leave();
};
document.addEventListener("visibilitychange", () => {
	if (document.hidden && dialog.open) rest();
});
dialog.addEventListener("keydown", (e) => {
	if (e.target instanceof HTMLInputElement) return;
	if (e.key === "p" || e.key === "P") {
		e.preventDefault();
		if (pause.hidden) rest();
		else resume();
	}
	if (e.key === "Escape" && !thought.hidden) {
		e.preventDefault();
		peek(false);
		inspect.focus();
	}
});
