export type Value = "Craft" | "Service" | "Family";
export type Moment = { title: string; value: Value; line: string };
export type Chapter = {
	id: string;
	place: string;
	goal: string;
	title: string;
	track: string;
	song: string;
	color: string;
	challenge: string;
	win: string;
	choices: [Moment, Moment];
};
export const chapters: Chapter[] = [
	{
		id: "dc",
		place: "Washington, D.C.",
		goal: "AI engineer",
		title: "First light",
		track: "first-light",
		song: "First Light",
		color: "#77ebff",
		challenge:
			"I’m testing a form reader. Send every result below 90% confidence to a person for review.",
		win: "The prototype works. For once, the person who used to retype every form has a Friday afternoon free. So do I.",
		choices: [
			{
				title: "Polish the demo for Monday",
				value: "Craft",
				line: "I brought a working demo to Washington.",
			},
			{
				title: "Make it home for dinner",
				value: "Family",
				line: "I pulled up my chair before dinner started.",
			},
		],
	},
	{
		id: "systems",
		place: "Arlington, Virginia",
		goal: "Department of War software",
		title: "Common ground",
		track: "common-ground",
		song: "Common Ground",
		color: "#62f4cf",
		challenge:
			"Two teams need the same training record. Turn the six tiles to connect them with one unbroken line.",
		win: "Two teams can finally use one tool. That’s how I imagine building software for the whole Department of War.",
		choices: [
			{
				title: "Teach a third team",
				value: "Service",
				line: "Another team learned to run the tool on its own.",
			},
			{
				title: "Build a reusable toolkit",
				value: "Craft",
				line: "I built the next version for others to reuse.",
			},
		],
	},
	{
		id: "navy",
		place: "North Atlantic",
		goal: "Navy Information Warfare Officer",
		title: "The watch",
		track: "the-watch",
		song: "The Watch",
		color: "#ffd092",
		challenge:
			"A junior Sailor has the floor. Echo their three symbols in order to show you followed their briefing.",
		win: "On my first watch as an officer, I get to listen. The Sailor I mentored just finished the briefing without looking over at me.",
		choices: [
			{
				title: "Coach the next Sailor",
				value: "Service",
				line: "I gave another Sailor the floor.",
			},
			{
				title: "Call home for story time",
				value: "Family",
				line: "Even at sea, I made it back for a story.",
			},
		],
	},
	{
		id: "phd",
		place: "Doctoral defense",
		goal: "Doctorate in AI",
		title: "The defense",
		track: "the-defense",
		song: "The Defense",
		color: "#c9b2ff",
		challenge:
			"Can another engineer reproduce my result? Adjust the trial until both curves match, then defend it.",
		win: "The curves agree. I’ve defended my AI doctorate, and someone else can repeat the experiment. Now I know who I want to tell first.",
		choices: [
			{
				title: "Publish the experiment",
				value: "Craft",
				line: "I published the method, down to the last step.",
			},
			{
				title: "Celebrate with my family",
				value: "Family",
				line: "My kids got to try on my graduation cap.",
			},
		],
	},
	{
		id: "family",
		place: "Santorini, Greece",
		goal: "Family travel",
		title: "One more stop",
		track: "one-more-stop",
		song: "One More Stop",
		color: "#ffbf96",
		challenge:
			"Start at 1. Walk to the dome, visiting both hearts without crossing your path. Move one square at a time.",
		win: "We stop for the third time in half a block. We’ve got one hour before the sun disappears. The best part is that I’m here.",
		choices: [
			{
				title: "Let the kids lead",
				value: "Family",
				line: "We took the long way, just because the kids asked.",
			},
			{
				title: "Help another family take a photo",
				value: "Service",
				line: "I made sure another parent got into the picture, too.",
			},
		],
	},
];
export const values: Value[] = ["Craft", "Service", "Family"];
export const targets = [1, 1, 2];
export function totals(memories: Moment[]) {
	return values.map((v) => memories.filter((m) => m.value === v).length);
}
export function ending(memories: Moment[]) {
	const [craft, service, family] = totals(memories);
	if (family < 2)
		return {
			title: "The empty chair",
			id: "dc",
			body: "I can explain every project I finished. I can’t tell you what made my kids laugh at dinner. If I could have one hour back, I know where I’d spend it.",
			next: "Give at least two hours to family.",
		};
	if (!service)
		return {
			title: "The next voice",
			id: "navy",
			body: "My kids saw me finish what I started. Next time, I want a Sailor I taught to be the one at the front of the room.",
			next: "Save an hour to help someone else grow.",
		};
	if (!craft)
		return {
			title: "The open notebook",
			id: "phd",
			body: "I showed up at home and helped someone else take the lead. I still have an idea in my notebook that deserves one quiet hour.",
			next: "Save an hour to build something that lasts.",
		};
	return {
		title: "In the picture",
		id: "family",
		body: "I wanted to build tools that could help thousands of people. Tonight, three people are squeezing in beside me for a photo. This is the part of 2027 I want to keep.",
		next: "You made time to build, to serve and to be there.",
	};
}
// The route can follow any board order. Each card is played exactly once.
export function itinerary(ids: string[]) {
	const route = ids.map((id) => chapters.find((c) => c.id === id));
	return route.length === 5 && new Set(ids).size === 5 && route.every(Boolean)
		? (route as Chapter[])
		: [...chapters];
}
export function correctReview(confidence: number, review: boolean) {
	return confidence < 90 === review;
}
export function familyStep(path: number[], cell: number) {
	if (path.includes(cell) || cell < 0 || cell > 8) return false;
	const last = path.at(-1) ?? 0;
	return (
		Math.abs((last % 3) - (cell % 3)) +
			Math.abs(Math.floor(last / 3) - Math.floor(cell / 3)) ===
		1
	);
}
