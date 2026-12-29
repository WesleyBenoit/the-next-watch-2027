import { chapters, itinerary, type Chapter, type Moment } from "./journey";
export const slot = "horizon.2027.city.save";
export function encode(
	route: Chapter[],
	choices: Moment[],
	collected: number[],
	paint: number,
	driving: boolean,
) {
	return JSON.stringify({
		ids: route.map((c) => c.id),
		picks: choices.map((m, i) => route[i].choices.indexOf(m)),
		collected,
		paint,
		driving,
	});
}
export function decode(raw: string | null) {
	if (!raw || raw.length > 640) return;
	try {
		const { ids, picks, collected, paint, driving } = JSON.parse(raw);
		if (
			!Array.isArray(ids) ||
			ids.length !== chapters.length ||
			!Array.isArray(picks) ||
			picks.length >= chapters.length ||
			!picks.every((i) => i === 0 || i === 1)
		)
			return;
		const route = itinerary(ids);
		if (!route.every((c, i) => c.id === ids[i])) return;
		if (
			typeof driving !== "boolean" ||
			!Array.isArray(collected) ||
			new Set(collected).size !== collected.length ||
			!collected.every((i) => Number.isInteger(i) && i >= 0 && i < 5) ||
			!Number.isInteger(paint) ||
			paint < 0 ||
			paint > collected.length
		)
			return;
		return {
			route,
			choices: picks.map((v: number, i: number) => route[i].choices[v]),
			collected: collected as number[],
			paint: paint as number,
			driving: driving as boolean,
		};
	} catch {
		return;
	}
}
