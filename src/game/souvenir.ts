import type { Chapter, Moment } from "./journey";
export async function poster(
	route: Chapter[],
	moments: Moment[],
	result: { title: string; id: string },
) {
	const pictures = await Promise.all(
		[result.id, ...route.map((c) => c.id)].map(async (id) => {
			const image = new Image();
			image.src = `art/${id}.webp`;
			await image.decode();
			return image;
		}),
	);
	const c = document.createElement("canvas");
	c.width = 1440;
	c.height = 2160;
	const g = c.getContext("2d");
	if (!g) throw Error();
	await document.fonts.ready;
	g.fillStyle = "#050e1c";
	g.fillRect(0, 0, c.width, c.height);
	const crop = (
		img: HTMLImageElement,
		x: number,
		y: number,
		w: number,
		h: number,
	) => {
		const sw = (img.naturalHeight * w) / h;
		g.drawImage(
			img,
			Math.max(0, img.naturalWidth - sw) * 0.89,
			0,
			sw,
			img.naturalHeight,
			x,
			y,
			w,
			h,
		);
	};
	crop(pictures[0], 0, 0, 1440, 926);
	const bg = g.createLinearGradient(0, 430, 0, 930);
	bg.addColorStop(0, "#050e1c00");
	bg.addColorStop(1, "#050e1c");
	g.fillStyle = bg;
	g.fillRect(0, 420, 1440, 530);
	function text(
		s: string,
		x: number,
		y: number,
		size: number,
		color: string,
		face = "Space",
	) {
		if (!g) return;
		g.fillStyle = color;
		g.font = `700 ${size}px ${face}`;
		g.fillText(s, x, y, 1360 - x);
	}
	text("H O R I Z O N   /   2 0 2 7", 86, 764, 34, "#8deff4");
	text(result.title, 80, 885, 96, "#fff");
	text("Five goals. Five hours I got to choose.", 86, 975, 43, "#ffdbab");
	for (const [i, m] of moments.entries()) {
		const y = 1060 + i * 184;
		crop(pictures[i + 1], 86, y, 264, 150);
		text(
			"0" +
				(i + 1) +
				"    /    " +
				route[i].goal.toUpperCase() +
				"    +1 " +
				m.value.toUpperCase(),
			397,
			y + 51,
			28,
			route[i].color,
		);
		text(m.line, 397, y + 112, 36, "#fff");
	}
	text("WESLEY BENOIT    /    AN IMAGINED DECEMBER", 86, 2070, 29, "#b6c8de");
	return new Promise<Blob>((ok, no) =>
		c.toBlob((data) => (data ? ok(data) : no()), "image/png"),
	);
}
