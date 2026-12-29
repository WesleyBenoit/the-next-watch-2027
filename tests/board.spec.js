import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFileSync } from "node:fs";

test.beforeEach(async ({ page }) => {
	await page.goto("./");
	await expect(page.locator("#count")).toContainText("0 of 4");
	await page.evaluate(() => document.fonts.ready);
});
async function complete(page) {
	await page.locator("#summary").click();
	for (let i = 0; i < 4; i++) {
		await expect(page.locator("#location")).toContainText("Before");
		await page.locator("#act").click();
		await expect(page.locator("#location")).toContainText("After");
		await expect(page.locator("#commitment")).not.toBeEmpty();
		await page.locator("#act").click();
	}
	await expect(page.locator("#journey")).toBeVisible();
}
const card = (page, id) => page.locator(`[data-id="${id}"] button`);
test("Drag changes the route, the postcard and its final promise", async ({
	page,
}) => {
	await page.locator(".intro a").click();
	await card(page, 3).dragTo(card(page, 0), { steps: 16 });
	await expect(page.locator("#scene")).not.toBeVisible();
	await expect(page.locator(".card").first()).toContainText("Fill the chair");
	await complete(page);
	await expect(page.locator("#final-note")).toHaveText(/^When the story/);
	await expect(page.locator("#promise")).toContainText("seat");
	await expect(page.locator("#route .photo")).toHaveCount(4);
	await expect(page.locator("#route .photo").first()).toHaveClass(/p3/);
	await page.emulateMedia({ media: "print" });
	await expect(page.locator("main")).toBeHidden();
	await expect(page.locator("#final-note")).toBeVisible();
	await page.emulateMedia({ media: "screen" });
	await page.keyboard.press("Escape");
	await card(page, 3).dragTo(card(page, 0), { steps: 12 });
	await page.locator("#summary").click();
	await expect(page.locator("#promise")).toContainText("next voice");
	await expect(page.locator("#final-note")).toHaveText(/^The Sailor/);
});
test("Select and swap with the keyboard, reverse a reveal, restore focus, reset the board", async ({
	page,
}) => {
	const key = async (selector) => page.locator(selector).press("Enter");
	await key("#swap");
	await card(page, 0).press("Space");
	await card(page, 2).press("Enter");
	await expect(page.locator(".card").first()).toContainText("Trade places");
	await expect(card(page, 0)).toBeFocused();
	await card(page, 2).press("Enter");
	await key("#act");
	await key("#back");
	await expect(page.locator("#location")).toContainText("Before");
	await key("#act");
	await page.keyboard.press("Escape");
	await expect(card(page, 2)).toBeFocused();
	await expect(page.locator("#count")).toContainText("1 of 4");
	await key("#reset");
	await expect(page.locator("#count")).toContainText("0 of 4");
	await expect(page.locator(".card").first()).toContainText("Pass the pencil");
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
	await page.locator("#compare").press("End");
	await expect(page.locator("#compare")).toHaveAttribute(
		"aria-valuetext",
		"100% next moment",
	);
	await page.locator("#compare").press("Home");
	await expect(page.locator("#compare")).toHaveAttribute(
		"aria-valuetext",
		"0% next moment",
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
test("Automated WCAG A and AA checks for board, both story states, postcard and journal", async ({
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
	await page.locator("#summary").click();
	await scan();
	await page.locator("#act").click();
	await scan();
	for (let i = 0; i < 7; i++) await page.locator("#act").click();
	await scan();
	await page.locator("#journey [data-log]").click();
	await scan();
});
test.describe("Phone controls", () => {
	test.use({
		viewport: { width: 390, height: 844 },
		isMobile: true,
		hasTouch: true,
	});
	test("Tap swap, complete the custom route and reach log", async ({
		page,
	}) => {
		await page.locator(".intro a").tap();
		await page.locator("#swap").tap();
		await card(page, 1).tap();
		await card(page, 0).tap();
		await expect(page.locator(".card").first()).toContainText("An hour back");
		await complete(page);
		await expect(page.locator("#promise")).toContainText("an hour");
		await page.locator("#journey [data-log]").tap();
		await expect(page.locator("#note")).toBeVisible();
	});
});
test("A missing image leaves the text and journal usable", async ({ page }) => {
	await page.route("**/*.webp", (route) => route.abort());
	await page.reload();
	await complete(page);
	await expect(page.locator("#promise")).toContainText("next voice");
	await page.locator("#journey [data-log]").click();
	await expect(page.locator("#note")).toBeEditable();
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
