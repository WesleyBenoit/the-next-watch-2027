import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFileSync } from "node:fs";
const themes = [
	"first-light",
	"common-ground",
	"the-watch",
	"the-defense",
	"one-more-stop",
	"in-the-picture",
];
test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		window.started = [];
		if (typeof AudioContext === "undefined") {
			const original = HTMLMediaElement.prototype.play;
			HTMLMediaElement.prototype.play = async function () {
				await original.call(this);
				window.gameMedia = this;
				if (!this.dataset.seen) {
					this.dataset.seen = "1";
					window.started.push({
						duration: this.duration,
						loop: this.loop,
						audible: this.readyState >= 2 && !this.muted && this.volume > 0,
						track: new URL(this.src).pathname.split("/").pop().split(".")[0],
					});
				}
			};
			return;
		}
		const play = AudioBufferSourceNode.prototype.start;
		AudioBufferSourceNode.prototype.start = function (...args) {
			const samples = this.buffer.getChannelData(0);
			window.started.push({
				duration: this.buffer.duration,
				loop: this.loop,
				audible: samples.some((x) => Math.abs(x) > 0.02),
			});
			window.gameAudio = this.context;
			return play.apply(this, args);
		};
	});
	await page.goto("./");
	await expect(page.locator("#launch")).toBeVisible();
});
function playback(page) {
	return page.evaluate(() => {
		const m = window.gameMedia;
		if (!m) return window.gameAudio?.state;
		if (!m.hasAttribute("src")) return "closed";
		return m.paused ? "suspended" : "running";
	});
}
const play = async (page) => {
	await page.locator("#launch").click();
	await page.locator("#city-guide").click();
	await page.locator("#quick").click();
};
const solveDC = async (page) => {
	const b = page.locator("#puzzle .option-row button");
	for (const i of [1, 0, 1]) await b.nth(i).click();
};
test("Play all five goals with real decoded music, rewind an hour and export the ending", async ({
	page,
}) => {
	test.setTimeout(90000);
	const songs = [];
	page.on("response", (r) => {
		if (r.url().endsWith(".mp3") && r.ok())
			songs.push(r.url().split("/").at(-1).split(".")[0]);
	});
	const heard = async (n) => {
		await expect
			.poll(() => page.evaluate(() => window.started.length), {
				timeout: 12500,
			})
			.toBe(n);
		const native = await page.evaluate(() => window.started.at(-1).track);
		if (native)
			await expect
				.poll(() => page.evaluate(() => window.gameMedia.currentTime))
				.toBeGreaterThan(0);
		expect(native ?? songs[n - 1]).toBe(themes[n - 1]);
	};
	const choice = (i) => page.locator("#puzzle .pick").nth(i).click();
	await play(page);
	await heard(1);
	await page.locator(".option-row button").first().click();
	await expect(page.locator("#feedback")).toContainText("90%");
	await solveDC(page);
	await choice(0);
	await heard(2);
	for (const i of [0, 3, 4, 2, 2, 5])
		await page.locator(".net button").nth(i).click();
	await choice(0);
	await heard(3);
	await page.locator(".echo-buttons button").first().click();
	await expect(page.locator("#feedback")).toContainText("Wave");
	for (const n of [1, 2, 0])
		await page.locator(".echo-buttons button").nth(n).click();
	await choice(1);
	await heard(4);
	await page.locator("#puzzle .major").click();
	await expect(page.locator("#feedback")).toContainText("differ");
	await page.locator("#puzzle input").fill("7");
	await page.locator("#puzzle .major").click();
	await choice(1);
	await heard(5);
	for (const i of [1, 2, 5, 4, 3, 6, 7, 8])
		await page.locator(".streets button").nth(i).click();
	await choice(0);
	await heard(6);
	await expect(page.locator("#level")).toHaveText("In the picture");
	expect(
		await page.evaluate(() =>
			window.started.every((s) => s.loop && s.audible && s.duration > 17),
		),
	).toBe(true);
	const file = page.waitForEvent("download");
	await page.locator("#puzzle .major").click();
	const contents = readFileSync(await (await file).path());
	expect(contents.readUInt32BE(16)).toBe(1440);
	expect(contents.readUInt32BE(20)).toBe(2160);
	await page.locator(".revisit").click();
	await choice(0);
	await expect(page.locator("#level")).toHaveText("The open notebook");
	await page.getByRole("button", { name: "Play again" }).click();
	await page.locator("#arrive").click();
	await expect(page.locator(".scan")).toBeVisible();
	await page.locator("#exit-game").click();
	await expect.poll(() => playback(page)).toBe("closed");
});
test("Order, focus, audio controls, pause and unsaved paths", async ({
	page,
}) => {
	await page.locator("#family-first").click();
	await page.locator("#launch").press("Enter");
	await page.locator("#arrive").press("Enter");
	await expect(page.locator("#level")).toHaveText("Family travel");
	await expect
		.poll(() => page.evaluate(() => window.started.length), { timeout: 12000 })
		.toBe(1);
	await page.locator("#music").press("Enter");
	await expect.poll(() => playback(page)).toBe("suspended");
	await page.locator("#music").click();
	await expect.poll(() => playback(page)).toBe("running");
	await page.locator("#in-scene").click();
	await expect(page.locator("#thought")).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(page.locator("#missions")).toBeVisible();
	await page.locator(".streets button").nth(8).click();
	await expect(page.locator("#feedback")).toContainText("adjacent");
	await page.locator(".streets button").nth(1).click();
	await page.keyboard.press("p");
	await expect(page.locator("#resume-game")).toBeFocused();
	await expect.poll(() => playback(page)).toBe("suspended");
	await page.locator("#resume-game").click();
	await expect(page.locator(".visited")).toHaveCount(2);
	await page.locator("#rest").click();
	await page.locator("#restart-game").click();
	await page.locator("#arrive").click();
	await expect(page.locator(".visited")).toHaveCount(1);
	await page.keyboard.press("Escape");
	await expect(page.locator("#launch")).toBeFocused();
	expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([
		"horizon.2027.order",
	]);
});
test("Blocked audio and art do not prevent progression", async ({ page }) => {
	await page.evaluate(() => {
		HTMLMediaElement.prototype.play = () => Promise.reject(new Error("denied"));
	});
	await page.route("**/score/*.mp3", (r) => r.abort());
	await page.route("**/worlds/*.webp", (r) => r.abort());
	await play(page);
	await expect(page.locator("#music")).toHaveAttribute(
		"aria-label",
		"Retry music",
	);
	await expect(page.locator("#place-shot")).toHaveAttribute(
		"src",
		"art/dc.webp",
	);
	await solveDC(page);
	await expect(page.locator("#puzzle .pick")).toHaveCount(2);
	await page.locator("#puzzle .pick").first().click();
	await expect(page.locator("#place-shot")).toHaveAttribute(
		"src",
		"art/systems.webp",
	);
});
test("Keyboard and screen sizes in the game", async ({ page }) => {
	test.setTimeout(75000);
	await play(page);
	for (const [width, height] of [
		[320, 568],
		[390, 844],
		[844, 390],
		[768, 1024],
		[1366, 768],
	]) {
		await page.setViewportSize({ width, height });
		expect(
			await page
				.locator("#adventure")
				.evaluate((d) => d.scrollWidth <= d.clientWidth),
			String(width),
		).toBe(true);
	}
	const scan = async () => {
		const r = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
			.analyze();
		expect(
			r.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
		).toEqual([]);
	};
	await scan();
	await page.locator("#rest").click();
	await scan();
	await page.locator("#resume-game").click();
	await solveDC(page);
	await scan();
});
test.describe("Touch journey", () => {
	test.use({
		isMobile: true,
		hasTouch: true,
		viewport: { width: 390, height: 844 },
	});
	test("Let the kids lead, then visit Washington", async ({ page }) => {
		await page.locator("#family-first").tap();
		await page.locator("#launch").tap();
		await expect(page.locator("#destination")).toHaveText("Family travel");
		await page.locator("#arrive").tap();
		await expect(page.locator("#level")).toHaveText("Family travel");
		for (const i of [1, 2, 5, 4, 3, 6, 7, 8])
			await page.locator(".streets button").nth(i).tap();
		await page.locator("#puzzle .pick").first().tap();
		await expect(page.locator("#destination")).toHaveText("AI engineer");
		await page.locator("#arrive").tap();
		await expect(page.locator("#level")).toHaveText("AI engineer");
		await page.locator("#exit-game").tap();
		await expect(page.locator("#adventure")).not.toBeVisible();
	});
});
