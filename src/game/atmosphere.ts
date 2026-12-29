// Artwork stays still. Particles move independently on the glass or in the light.
export function atmosphere(surface: HTMLCanvasElement) {
	let frame = 0,
		t0 = 0,
		previous = 0;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const ctx = surface.getContext("2d");
	const drops = Array.from({ length: 70 }, (_, i) => ({
		x: (i * 0.618034) % 1,
		y: (i * 0.149237) % 1,
		d: 0.25 + ((i * 31) % 73) / 96,
	}));
	function stop() {
		cancelAnimationFrame(frame);
		frame = 0;
	}
	function play(id: string) {
		stop();
		if (!ctx) return;
		const g = ctx;
		g.clearRect(0, 0, surface.width, surface.height);
		if (reduced.matches || document.hidden) return;
		const rain = id === "dc" || id === "navy" || id === "systems";
		t0 = performance.now();
		function draw(now: number) {
			if (reduced.matches || document.hidden) {
				stop();
				return;
			}
			frame = requestAnimationFrame(draw);
			if (now - previous < 40) return;
			previous = now;
			const w = surface.clientWidth,
				h = surface.clientHeight;
			if (!w || !h) return;
			if (surface.width !== w || surface.height !== h) {
				surface.width = w;
				surface.height = h;
			}
			const t = (now - t0) / 1000;
			g.clearRect(0, 0, w, h);
			for (const [i, p] of drops.entries()) {
				if (rain) {
					const y =
						h *
						((p.y + t * 0.041 * p.d + Math.sin(t * 0.7 + p.x * 15) * 0.011) %
							1);
					const x = w * p.x + Math.sin(t * p.d * 0.32 + i) * 1.4;
					const cutoff =
						h * (id === "dc" ? 0.51 : id === "systems" ? 0.285 : 0.41);
					if (y > cutoff || x < w * 0.36) continue;
					const length = 2 + 17 * p.d * p.d;
					const streak = g.createLinearGradient(x, y - length, x, y);
					streak.addColorStop(0, "#d6f3ff00");
					streak.addColorStop(1, "#c1e5ff42");
					g.fillStyle = streak;
					g.fillRect(x, y - length, p.d * 1.28, length);
					g.beginPath();
					g.ellipse(x, y, p.d, 1.7 * p.d, 0, 0, Math.PI * 2);
					g.fillStyle = "#daeeff64";
					g.fill();
				} else {
					const sway = Math.sin(t * 0.4 + i);
					const x = w * ((p.x + t * 0.008 * p.d) % 1),
						y = h * p.y + 8 * sway;
					g.fillStyle = `rgba(255,232,178,${0.17 + 0.16 * sway})`;
					g.beginPath();
					g.arc(x, y, 0.32 + p.d * 1.4, 0, Math.PI * 2);
					g.fill();
				}
			}
		}
		frame = requestAnimationFrame(draw);
	}
	return { play, stop };
}
