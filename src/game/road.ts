// All distances are in metres. Zero heading faces north (-Z). The grid is fictional.
export type Point = { x: number; z: number };
export type Pose = Point & { h: number };
export const sites: Record<string, Point & { label: string }> = {
	dc: { x: 0, z: 0, label: "Capitol Square" },
	systems: { x: 160, z: 0, label: "Arlington Exchange" },
	navy: { x: 160, z: -160, label: "Navy Pier" },
	phd: { x: -80, z: -160, label: "Potomac University" },
	family: { x: -160, z: 80, label: "Sunset Terminal" },
};
export const streets = [-160, -80, 0, 80, 160];
export const palette = [
	"#ff7229",
	"#17cab8",
	"#b7c8ff",
	"#ed435e",
	"#b7e273",
	"#f2c662",
];
export const cards = [
	{ x: -80, z: 40, note: "I’m home in time to help with homework." },
	{ x: 120, z: 80, note: "A teammate ships their first change without me." },
	{ x: 0, z: -120, note: "My daughter asks if stars look different at sea." },
	{ x: -120, z: -80, note: "The first copy of my thesis is for my family." },
	{ x: 40, z: 160, note: "The kids picked the window seats." },
];
export const circuit: Point[] = [
	{ x: 0, z: 80 },
	{ x: 0, z: -80 },
	{ x: 80, z: -80 },
	{ x: 80, z: 80 },
	{ x: 160, z: 80 },
	{ x: 160, z: 160 },
	{ x: 0, z: 160 },
];
export const distance = (a: Point, b: Point) =>
	Math.hypot(a.x - b.x, a.z - b.z);
export const bearing = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z);
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const clamp = (v: number, a: number, b: number) =>
	Math.max(a, Math.min(v, b));
export const snap = (v: number) => clamp(Math.round(v / 80) * 80, -160, 160);
export const spawn = () => ({ x: 3, z: 149, h: 0 });
export type Controls = {
	gas: number;
	steer: number;
	boost: boolean;
	brake: boolean;
};
export type Ride = ReturnType<typeof newRide>;
export function newRide() {
	return {
		car: spawn(),
		walker: spawn(),
		foot: false,
		speed: 0,
		assist: false,
		boost: 1,
		boosting: false,
		time: 0,
		collected: new Set<number>(),
		paint: 0,
		impact: 0,
		routeTime: 0,
		gate: -1,
		sway: 0,
		steps: 0,
		steering: 0,
	};
}
export const driver = (s: Ride) => (s.foot ? s.walker : s.car);
export function routeTo(p: Point, goal: Point): Point[] {
	// Travel on the nearest avenue. Straighten at junctions before making the next turn.
	const x = snap(p.x),
		z = snap(p.z);
	const dx = Math.abs(p.x - x),
		dz = Math.abs(p.z - z);
	const vertical = dx <= dz;
	const out: Point[] = [];
	const add = (a: number, b: number) => {
		const pt = { x: a, z: b };
		if (distance(out.at(-1) ?? p, pt) > 0.1) out.push(pt);
	};
	if ((vertical && dx > 4.5) || (!vertical && dz > 4.5))
		add(vertical ? x : p.x, vertical ? p.z : z);
	if (vertical) add(x, goal.z);
	else add(goal.x, z);
	add(goal.x, goal.z);
	return out.length ? out : [goal];
}
export function clear(p: Point, foot = false) {
	const limit = foot ? 11.3 : 7.6;
	return (
		Math.max(Math.abs(p.x), Math.abs(p.z)) <= 160 + limit &&
		(Math.abs(p.x - snap(p.x)) <= limit || Math.abs(p.z - snap(p.z)) <= limit)
	);
}
export function recover(s: Ride, goal: Point) {
	const p = driver(s);
	p.x = snap(p.x);
	p.z = snap(p.z);
	const dest = routeTo(p, goal)[0];
	if (distance(dest, p) > 0.5) p.h = bearing(p, dest);
	s.speed = s.steering = 0;
	s.assist = false;
	s.sway = 0;
}
export function switchMode(s: Ride) {
	if (s.gate >= 0) return;
	const origin = driver(s);
	if (!s.foot) {
		s.walker = { ...s.car };
		for (const a of [-1, 1]) {
			const pos = {
				x: origin.x + a * 2.1 * Math.cos(origin.h),
				z: origin.z + a * 2.1 * Math.sin(origin.h),
				h: origin.h,
			};
			if (clear(pos, true)) {
				s.walker = pos;
				break;
			}
		}
	} else if (distance(s.car, origin) > 5) {
		const x = snap(origin.x),
			z = snap(origin.z);
		s.car = { x: origin.x, z: origin.z, h: origin.h };
		if (Math.abs(origin.x - x) < Math.abs(origin.z - z)) s.car.x = x;
		else s.car.z = z;
	}
	s.foot = !s.foot;
	s.speed = s.steering = s.sway = 0;
	s.assist = false;
}
export function traffic(i: number, t: number): Pose {
	const d = i % 2 ? 1 : -1;
	const axis = streets[(i * 3 + 1) % 5];
	const v =
		((((i === 2 ? 103 : i * 117 + 55) + t * (6.2 + (i % 4))) % 380) - 190) * d;
	return i % 4 < 2
		? { x: v, z: axis + d * 3.75, h: (d * Math.PI) / 2 }
		: { x: axis - d * 3.75, z: v, h: d > 0 ? Math.PI : 0 };
}
export function pedestrian(i: number, t: number): Pose {
	const a = (i * 3) % 5,
		b = i % 4;
	const v = -120 + 80 * b + Math.sin(t * 0.065 + i * 7) * 25;
	const h = Math.cos(t * 0.065 + i * 7) > 0 ? Math.PI / 2 : -Math.PI / 2;
	return { x: v, z: streets[a] + (i % 3 ? 10 : -10), h };
}
export function race(s: Ride) {
	s.foot = false;
	s.car = spawn();
	s.speed = s.steering = s.sway = s.routeTime = 0;
	s.gate = 0;
	s.assist = false;
	s.boost = 1;
}
export function tick(s: Ride, goal: Point, c: Controls, dt: number) {
	const p = driver(s);
	s.time += dt;
	s.impact = Math.max(0, s.impact - dt);
	if (s.gate >= 0) s.routeTime += dt;
	const old = { ...p };
	if (s.assist) {
		const path = routeTo(p, goal);
		let next = path[0];
		if (distance(p, next) < 3 && path[1]) next = path[1];
		const heading = bearing(p, next);
		const a = angle(heading - p.h);
		p.h += clamp(a, -dt * 4.7, dt * 4.7);
		s.speed +=
			((s.foot ? 6 : 24) * Math.max(0, 1 - Math.abs(a) * 1.2) - s.speed) *
			Math.min(1, dt * 9);
		s.sway = 0;
		s.boosting = false;
	} else {
		s.boosting = c.boost && s.boost > 0 && s.speed > 1 && !s.foot && c.gas > 0;
		s.boost = clamp(
			s.boost + dt * (s.boosting ? -0.32 : c.boost ? 0 : 0.12),
			0,
			1,
		);
		s.steering +=
			(c.steer - s.steering) * (1 - Math.exp(-dt * (s.foot ? 20 : 10)));
		if (s.foot) {
			s.speed +=
				(c.gas * (c.boost ? 8.1 : 4.8) - s.speed) * (1 - Math.exp(-dt * 13));
			p.h += s.steering * dt * 2.95;
		} else {
			const braking = s.speed * c.gas < 0;
			const acc = braking ? 30 : s.boosting ? 23 : c.gas < 0 ? 9 : 13;
			s.speed +=
				dt * (c.gas * acc - s.speed * (c.brake ? 2.6 : c.gas ? 0.33 : 0.74));
			s.speed = clamp(
				s.speed,
				-10.5,
				s.boosting ? 43 : Math.max(30, s.speed - dt * 9),
			);
			if (Math.abs(s.speed) < 0.12 && !c.gas) s.speed = 0;
			const turn =
				Math.min(1, Math.abs(s.speed) / 4) * Math.sign(s.speed) * s.steering;
			p.h += dt * turn * (c.brake ? 2.75 : 2.0 - 0.018 * Math.abs(s.speed));
			s.sway +=
				(-turn * Math.abs(s.speed) * (c.brake ? 0.52 : 0.07) - s.sway) *
				(1 - Math.exp(-dt * (c.brake ? 4 : 9)));
		}
	}
	const vx = Math.sin(p.h) * s.speed + Math.cos(p.h) * s.sway;
	const vz = -Math.cos(p.h) * s.speed + Math.sin(p.h) * s.sway;
	p.x += vx * dt;
	if (!clear(p, s.foot)) p.x = old.x;
	p.z += vz * dt;
	if (!clear(p, s.foot)) p.z = old.z;
	const moved = distance(old, p);
	if (moved < Math.abs(s.speed) * dt * 0.42) {
		if (Math.abs(s.speed) > 5) s.impact = 0.4;
		s.speed *= 0.62;
		s.sway *= 0.45;
	}

	if (s.foot) s.steps += moved * 2.7;
	for (let i = 0; !s.foot && !s.assist && i < 12; i++) {
		const other = traffic(i, s.time);
		if (Math.abs(other.x) > 169 || Math.abs(other.z) > 169) continue;
		const separation = distance(p, other);
		if (
			separation < 2.8 &&
			distance(old, other) > separation &&
			s.impact <= 0
		) {
			s.impact = 0.45;
			s.speed *= -0.3;
			Object.assign(p, old);
		}
	}
	for (const [i, card] of cards.entries()) {
		if (!s.collected.has(i) && distance(p, card) < 6) {
			s.collected.add(i);
			s.paint = s.collected.size;
			return card.note;
		}
	}
	return "";
}
