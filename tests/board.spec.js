import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFileSync } from "node:fs";

test.beforeEach(async ({ page }) => {
	await page.goto("./");
	await expect(page.locator(".card")).toHaveCount(5);
	await page.evaluate(() => document.fonts.ready);
});

const card = (page, id) => page.locator(`[data-id="${id}"] button`);
test("Drag the family card first and follow each vision into a letter", async ({
	page,
}) => {
	await card(page, "family").dragTo(card(page, "dc"), { steps: 12 });
	await expect(page.locator(".card").first()).toContainText("Family Travel");
	await page.locator("#explore").click();
	for (const name of [
		"Family Travel",
		"Department of War",
		"Navy Leadership",
		"Doctorate in AI",
		"AI Engineering",
	]) {
		await expect(page.locator("#story-title")).toHaveText(name);
		await expect(page.locator("#commitment")).not.toBeEmpty();
		await expect(page.locator("#aspiration")).toHaveText(/I want/);
		await page.locator("#act").click();
	}
	await expect(page.locator("#final-note")).toHaveText(/^All four/);
	await expect(page.locator("#promise")).toContainText("say yes");
	await expect(page.locator("#route img").first()).toHaveAttribute(
		"src",
		/family.webp/,
	);
	await page.emulateMedia({ media: "print" });
	await expect(page.locator("main")).toBeHidden();
	await expect(page.locator("#final-note")).toBeVisible();
	await page.emulateMedia({ media: "screen" });
	await page.keyboard.press("Escape");
	await page.locator("#reset").click();
	await page.locator("#summary").click();
	await expect(page.locator("#final-note")).toHaveText(/^You brought/);
});
test("Keyboard swap, arrow controls, dialog focus and overview", async ({
	page,
}) => {
	await page.locator("#swap").press("Enter");
	await card(page, "dc").press("Space");
	await card(page, "phd").press("Enter");
	await expect(card(page, "dc")).toBeFocused();
	await expect(page.locator(".card").first()).toContainText("Doctorate in AI");
	await page.keyboard.press("ArrowRight");
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "phd");
	await page.locator("#explore").press("Enter");
	await page.keyboard.press("Escape");
	await expect(page.locator("#explore")).toBeFocused();
	await page.keyboard.press("ArrowLeft");
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "family");
	await page.locator("#home").click();
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "home");
});
test("Playback pauses, resumes and ends after five scenes", async ({
	page,
}) => {
	await page.clock.install();
	await page.locator("#play").click();
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "dc");
	await page.clock.fastForward(3050);
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "systems");
	await page.locator("#play").click();
	await page.clock.fastForward(30000);
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "systems");
	await page.locator("#play").click();
	for (let k = 0; k < 4; k++) await page.clock.fastForward(3050);
	await expect(page.locator("#journey")).toBeVisible();
});
test("Export desktop and phone PNGs, cover changes with order", async ({
	page,
}) => {
	await page.locator("#download").click();
	test.setTimeout(75000);
	const preview = () =>
		page
			.locator("#poster")
			.evaluate((c) =>
				c.getContext("2d").getImageData(1840, 440, 1, 1).data.join(),
			);
	let pixel;
	for (const [selector, width, height] of [
		["wide", 2560, 1440],
		["tall", 1440, 2560],
	]) {
		await page.locator(`#${selector}`).click();
		await expect(page.locator("#png")).toBeEnabled({ timeout: 20000 });
		if (selector === "wide") pixel = await preview();
		const wait = page.waitForEvent("download", { timeout: 18000 });
		await page.locator("#png").click();
		const file = readFileSync(await (await wait).path());
		expect(file.readUInt32BE(16)).toBe(width);
		expect(file.readUInt32BE(20)).toBe(height);
	}
	await page.keyboard.press("Escape");
	await card(page, "family").dragTo(card(page, "dc"), { steps: 10 });
	await page.locator("#download").click();
	await expect(page.locator("#png")).toBeEnabled({ timeout: 20000 });
	expect(await preview()).not.toBe(pixel);
});
test("Journal keeps months separate and exports only on request", async ({
	page,
}) => {
	const outgoing = [];
	page.on("request", (req) => {
		if (req.method() !== "GET" || req.url().includes("synthetic"))
			outgoing.push(req.url());
	});
	const open = () => page.locator("header [data-log]").click();
	await open();
	const note = page.locator("#note");
	await expect(note).toHaveValue("");
	await note.fill("synthetic January <test>");
	await page.locator('[data-month="1"]').click();
	await expect(note).toHaveValue("");
	await note.fill("synthetic February");
	await page.keyboard.press("Escape");
	await page.locator("#reset").click();
	await page.reload();
	await open();
	await expect(note).toHaveValue("synthetic January <test>");
	const download = page.waitForEvent("download");
	await page.locator("#export").click();
	const result = await download;
	expect(result.suggestedFilename()).toBe("watch-log-2027.txt");
	const text = readFileSync(await result.path(), "utf8");
	expect(text).toContain("synthetic January <test>");
	expect(text).toContain("synthetic February");
	await note.fill("");
	await page.reload();
	await open();
	await expect(note).toHaveValue("");
	expect(outgoing).toEqual([]);
});
test("Denied browser storage visibly warns and keeps a temporary draft", async ({
	page,
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, "localStorage", {
			get() {
				throw new Error("Denied");
			},
		});
	});
	await page.reload();
	await page.locator("header [data-log]").click();
	await page.locator("#note").fill("temporary");
	await expect(page.locator("#saved")).toContainText("Export before leaving");
	await page.locator('[data-month="1"]').click();
	await page.locator('[data-month="0"]').click();
	await expect(page.locator("#note")).toHaveValue("temporary");
	await expect(page.locator("#saved")).toContainText("unavailable");
});
test("Compare both art stages with the keyboard and check external destinations", async ({
	page,
}) => {
	await page.locator("#about").click();
	await page.locator("#compare").press("End");
	await expect(page.locator("#compare")).toHaveAttribute(
		"aria-valuetext",
		"100% family scene",
	);
	await page.locator("#compare").press("Home");
	await expect(page.locator("#compare")).toHaveAttribute(
		"aria-valuetext",
		"0% family scene",
	);
	await expect(page.locator("footer")).not.toContainText(/powered by/i);
	await expect(page.locator("footer a")).toHaveCount(0);
	for (const a of await page.locator('a[target="_blank"]').all()) {
		await expect(a).toHaveAttribute("aria-label", /new tab/);
		await expect(a).toHaveAttribute("rel", "noopener noreferrer");
		expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(44);
	}
});
test("No horizontal scrolling at phone, tablet and desktop sizes", async ({
	page,
}) => {
	for (const width of [320, 390, 680, 760, 850, 920, 1080, 1440, 1920]) {
		await page.setViewportSize({ width, height: 800 });
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
			String(width),
		).toBeLessThanOrEqual(width);
	}
});
test("Automated WCAG A and AA checks for board, detail, letter, log, process and export", async ({
	page,
}) => {
	test.setTimeout(90000);
	async function scan() {
		const r = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
			.analyze();
		expect(
			r.violations.map((v) => [
				v.id,
				v.nodes.map((n) => [n.target, n.failureSummary]),
			]),
		).toEqual([]);
	}

	await scan();
	for (const open of [
		"#explore",
		"#summary",
		"header [data-log]",
		"#about",
		"#atlas",
		"#download",
	]) {
		await page.locator(open).click();
		await scan();
		await page.keyboard.press("Escape");
	}
});
test.describe("Phone controls", () => {
	test.use({
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
	});
	test("Swap by tap, open a scene and access the letter", async ({ page }) => {
		await page.locator("#swap").tap();
		await card(page, "family").tap();
		await card(page, "dc").tap();
		await expect(page.locator(".card").first()).toContainText("Family Travel");
		await card(page, "family").tap();
		await expect(page.locator("#story")).toContainText("my children");
		await page.locator("#summary").tap();
		await expect(page.locator("#promise")).toContainText("say yes");
		await page.locator("#journey [data-log]").tap();
		await expect(page.locator("#note")).toBeVisible();
	});
});
test("Unavailable art leaves the stories readable and export clearly unavailable", async ({
	page,
}) => {
	await page.route("**/*.webp", (route) => route.abort());
	await page.reload();
	await page.locator("#download").click();
	await expect(page.locator("#result")).toContainText("could not load");
	await expect(page.locator("#png")).toBeDisabled();
	await page.keyboard.press("Escape");
	await page.locator("#explore").click();
	await expect(page.locator("#commitment")).not.toBeEmpty();
});
test("A successful second save cannot hide an earlier storage failure", async ({
	page,
}) => {
	await page.evaluate(() => {
		const store = Storage.prototype.setItem;
		Storage.prototype.setItem = function (key, value) {
			if (key.endsWith(".0")) throw new Error("Full");
			return store.call(this, key, value);
		};
	});
	await page.locator("header [data-log]").click();
	await page.locator("#note").fill("temporary");
	await page.locator('[data-month="1"]').click();
	await page.locator("#note").fill("persistent");
	await expect(page.locator("#saved")).toContainText("Export before leaving");
	await page.locator('[data-month="0"]').click();
	await expect(page.locator("#saved")).toContainText("Storage unavailable");
});
test("Every card order makes a distinct matching letter with its own lead promise", async ({
	page,
}) => {
	const result = await page.evaluate(() => {
		const pieces = () => [...document.querySelectorAll(".piece")];
		const byId = (id) => document.getElementById(id);
		const all = (arr) =>
			arr.length === 0
				? [[]]
				: arr.flatMap((v) =>
						all(arr.filter((other) => v !== other)).map((tail) => [v, ...tail]),
					);
		const letters = new Set(),
			promises = new Set();
		for (const permutation of all(pieces())) {
			for (const [i, piece] of permutation.entries()) {
				const alt = pieces()[i];
				if (alt === piece) continue;
				byId("swap").click();
				alt.querySelector("button").click();
				piece.querySelector("button").click();
			}
			byId("summary").click();
			const pictures = [...byId("route").children];
			if (
				pictures.length !== 5 ||
				pictures.some(
					(img, j) => !img.src.endsWith(`${permutation[j].dataset.id}.webp`),
				)
			)
				throw Error("Mismatched illustrations");
			const line = (p, field) =>
				p.querySelector("template").content.querySelector(field).textContent;
			if (byId("promise").textContent !== line(permutation[0], ".promise"))
				throw Error("Mismatched promise");
			if (
				byId("final-note").textContent !==
				permutation.map((p) => line(p, ".letter")).join(" ")
			)
				throw Error("Story order mismatch");
			letters.add(byId("final-note").textContent);
			promises.add(byId("promise").textContent);
			byId("journey").close();
		}
		return [letters.size, promises.size];
	});
	expect(result).toEqual([120, 5]);
});
test("Last scene replay always starts at the new lead, and the film takes 15 seconds", async ({
	page,
}) => {
	await page.clock.install({ time: new Date("2027-01-01T00:00:00Z") });
	await page.clock.pauseAt(new Date("2027-01-01T00:01:00Z"));
	await card(page, "family").click();
	await page.locator("#swap").click();
	await card(page, "navy").click();
	await card(page, "dc").click();
	await page.locator("#play").click();
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "navy");
	await page.clock.runFor(14999);
	await expect(page.locator("#journey")).toBeHidden();
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "family");
	await page.clock.runFor(1);
	await expect(page.locator("#journey")).toBeVisible();
	await page.locator("#replay").click();
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "navy");
	await page.locator("#skip").click();
	await expect(page.locator("#promise")).toContainText("next voice");
});
test("Family first drives all priority controls and undo restores the prior custom layout", async ({
	page,
}) => {
	await card(page, "navy").dragTo(card(page, "phd"), { steps: 10 });
	const order = () =>
		page
			.locator(".piece")
			.evaluateAll((nodes) => nodes.map((n) => n.dataset.id));
	const initial = await order();
	await page.locator("#family-first").click();
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "family");
	expect(await order()).toEqual(["family", ...initial.slice(0, 4)]);
	await page.locator("#atlas").click();
	await expect(page.locator("#stops button").first()).toContainText("Family");
	await expect(page.locator("#city")).toContainText("Santorini");
	await page.keyboard.press("Escape");
	await page.locator("#summary").click();
	await expect(page.locator("#promise")).toContainText("say yes");
	await page.keyboard.press("Escape");
	await page.locator("#family-first").click();
	expect(await order()).toEqual(initial);
	await page.reload();
	expect(await order()).toEqual(initial);
	await page.locator("#reset").click();
	await page.reload();
	expect(await order()).toEqual(["dc", "systems", "navy", "phd", "family"]);
});
test("Corrupt or unavailable saved layouts leave the board usable", async ({
	page,
}) => {
	for (const raw of [
		"{",
		"{}",
		'["dc","systems","phd","navy","unknown"]',
		'["dc","dc","phd","navy","family"]',
	]) {
		await page.evaluate(
			(v) => localStorage.setItem("horizon.2027.order", v),
			raw,
		);
		await page.reload();
		await expect(page.locator("#order-status")).toContainText("unreadable");
		await expect(page.locator(".card").first()).toContainText("AI Engineering");
	}
	await page.addInitScript(() => {
		Object.defineProperty(window, "localStorage", {
			get() {
				throw new Error("denied");
			},
		});
	});
	await page.reload();
	await page.locator("#family-first").click();
	await expect(page.locator("#order-status")).toContainText("temporary");
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "family");
});
test("All five globe stops have four milestones, plus drag, keyboard, recenter and missing-map fallback", async ({
	page,
}) => {
	await page.locator("#atlas").click();
	const earth = page.locator("#earth");
	await expect(earth).toHaveAttribute("data-land", "loaded");
	const drawing = () => earth.evaluate((c) => c.toDataURL());
	const start = await drawing();
	await earth.press("ArrowRight");
	expect((await drawing()) !== start).toBeTruthy();
	await earth.press("Home");
	expect((await drawing()) === start).toBeTruthy();
	await earth.dragTo(earth, {
		sourcePosition: { x: 100, y: 130 },
		targetPosition: { x: 180, y: 140 },
		steps: 6,
	});
	expect((await drawing()) !== start).toBeTruthy();
	const unique = new Set();
	for (const b of await page.locator("#stops button").all()) {
		await b.click();
		await expect(page.locator("#plan-name")).toHaveText(await b.textContent());
		await expect(page.locator("#quarters strong")).toHaveText([
			"Q4",
			"Q3",
			"Q2",
			"Q1",
		]);
		for (const item of await page.locator("#quarters button").allTextContents())
			unique.add(item);
	}
	expect(unique.size).toBe(20);
	await page.route("**/land.json", (route) => route.abort());
	await page.reload();
	await page.locator("#atlas").click();
	await expect(page.locator("#map-help")).toContainText("unavailable");
	await expect(page.locator("#quarters button")).toHaveCount(4);
});
test("Milestones only append on request, honor month, capacity and duplicates", async ({
	page,
}) => {
	await page.locator("header [data-log]").click();
	const editor = page.locator("#note");
	await editor.fill("previous January");
	await page.locator('[data-month="1"]').click();
	await editor.fill("x".repeat(800));
	await page.keyboard.press("Escape");
	await page.locator("#atlas").click();
	await page.locator("#quarters button").last().click();
	await expect(editor).toHaveValue("previous January");
	const action = await page.locator("#suggested").textContent();
	await page.locator('[data-month="1"]').click();
	await expect(page.locator("#append")).toBeDisabled();
	await expect(editor).toHaveValue("x".repeat(800));
	await page.locator('[data-month="0"]').click();
	await page.locator("#append").click();
	await expect(editor).toHaveValue(`previous January\n${action}`);
	await page.reload();
	await page.locator("#explore").click();
	await page.locator("#see-plan").click();
	await page.locator("#quarters button").last().click();
	await expect(page.locator("#append")).toBeDisabled();
	await expect(page.locator("#append-status")).toContainText("Already");
	await page.locator("#dismiss").click();
	await expect(editor).toHaveValue(`previous January\n${action}`);
});
test("Portrait, prompt refinements and both ends of the art comparison", async ({
	page,
}) => {
	await page.locator("#about").click();
	await expect(page.locator("#compare")).toHaveValue("100");
	for (const choice of await page.locator("#prompts button").all()) {
		await choice.click();
		await expect(page.locator("#quote")).not.toBeEmpty();
		await expect(page.locator("#reason")).not.toBeEmpty();
	}
	await page.locator("#before").click();
	await expect(page.locator("#compare")).toHaveValue("0");
	await page.locator("#after").click();
	await expect(page.locator("#compare")).toHaveValue("100");
});
test("Five cards fit on a standard phone. Story actions stay reachable on short phones", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(card(page, "family")).toBeInViewport({ ratio: 1 });
	await expect(page.locator("#guide")).toBeInViewport({ ratio: 1 });
	for (const size of [
		{ width: 320, height: 568 },
		{ width: 844, height: 390 },
	]) {
		await page.setViewportSize(size);
		await page.locator("#home").click();
		await page.locator("#explore").click();
		for (let i = 0; i < 5; i++) {
			await expect(page.locator("#commitment")).toBeInViewport({ ratio: 1 });
			await expect(page.locator("#act")).toBeInViewport({ ratio: 1 });
			await expect(page.locator("#see-plan")).toBeInViewport({ ratio: 1 });
			await page.locator("#act").click();
		}
		await page.keyboard.press("Escape");
	}
});
test("A milestone preview returns to the matching plan without writing a journal entry", async ({
	page,
}) => {
	await page.locator("#atlas").click();
	await page.locator("#stops button").last().click();
	await page.locator("#quarters button").first().click();
	await expect(page.locator("#append")).toContainText("Oct");
	await page.keyboard.press("Escape");
	await expect(page.locator("#city")).toContainText("Santorini");
	expect(
		await page.evaluate(() => localStorage.getItem("next-watch.2027.note.9")),
	).toBeNull();
});
test("The 3D map is optional when canvas is unavailable", async ({ page }) => {
	await page.addInitScript(() => {
		HTMLCanvasElement.prototype.getContext = () => null;
	});
	await page.reload();
	await page.locator("#atlas").click();
	await expect(page.locator("#map-help")).toContainText("3D view unavailable");
	await page.locator("#stops button").last().click();
	await expect(page.locator("#city")).toContainText("Santorini");
});
