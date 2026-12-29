import test from "node:test";
import assert from "node:assert/strict";
import {
	newRide,
	sites,
	tick,
	distance,
	driver,
	clear,
	cards,
	traffic,
	race,
	circuit,
	spawn,
	switchMode,
	recover,
	bearing,
} from "../src/game/road.ts";
const idle = { gas: 0, steer: 0, boost: false, brake: false };
test("Auto-drive and auto-walk connect every pair of story stops", () => {
	for (const foot of [false, true])
		for (const a of [...Object.values(sites), spawn()])
			for (const b of Object.values(sites)) {
				if (a === b) continue;
				const s = newRide();
				s.foot = foot;
				Object.assign(driver(s), a);
				driver(s).h = 1.3;
				s.assist = true;
				for (let i = 0; i < 60 * 125 && distance(driver(s), b) >= 9; i++) {
					tick(s, b, idle, 1 / 60);
					assert.ok(clear(driver(s), foot));
				}
				assert.ok(
					distance(driver(s), b) < 9,
					`${a.label} to ${b.label} on foot=${foot}`,
				);
			}
});
test("The arcade car accelerates, turns, boosts, brakes, and stays on the roads", () => {
	const s = newRide();
	for (let i = 0; i < 55; i++)
		tick(s, sites.dc, { ...idle, gas: 1, boost: true }, 1 / 60);
	assert.ok(s.speed > 10 && s.boost < 1 && s.car.z < 146);
	for (let i = 0; i < 14; i++)
		tick(s, sites.dc, { gas: 1, steer: 1, boost: false, brake: true }, 1 / 60);
	assert.ok(s.car.h > 0.2 && s.speed < 15);
	for (let i = 0; i < 850; i++) {
		tick(s, sites.dc, { ...idle, gas: 1 }, 1 / 60);
		assert.ok(clear(s.car));
	}
	switchMode(s);
	assert.ok(s.foot);
	s.walker = { x: 9, z: -115, h: 1 };
	switchMode(s);
	assert.ok(clear(s.car));
	recover(s, sites.dc);
	assert.equal(s.speed, 0);
});
test("A memory unlocks one color, even on return, and circuit mode keeps its own clock", () => {
	const s = newRide();
	for (const [i, c] of cards.entries()) {
		Object.assign(s.car, c);
		assert.equal(tick(s, sites.dc, idle, 1 / 60), c.note);
		assert.equal(s.paint, i + 1);
		assert.equal(tick(s, sites.dc, idle, 1 / 60), "");
	}
	race(s);
	assert.equal(s.gate, 0);
	assert.equal(s.collected.size, 5);
	switchMode(s);
	assert.equal(s.foot, false);
	for (const gate of circuit) {
		s.car.h = bearing(s.car, gate);
		for (let i = 0; i < 1300 && distance(s.car, gate) > 6; i++)
			tick(s, gate, { ...idle, gas: 1 }, 1 / 60);
		assert.ok(distance(s.car, gate) < 7, JSON.stringify(gate));
		s.speed = 0;
		s.gate++;
	}
	assert.ok(s.routeTime > 10);
	assert.notDeepEqual(traffic(1, 1), traffic(1, 2));
});
