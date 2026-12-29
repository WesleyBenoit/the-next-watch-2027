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
	await page.clock.fastForward(9200);
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "systems");
	await page.locator("#play").click();
	await page.clock.fastForward(30000);
	await expect(page.locator("#stage")).toHaveAttribute("data-scene", "systems");
	await page.locator("#play").click();
	for (let k = 0; k < 4; k++) await page.clock.fastForward(9300);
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
	await expect(page.locator("footer a")).toHaveAttribute(
		"href",
		"https://VanguardAISystems.ai",
	);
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
