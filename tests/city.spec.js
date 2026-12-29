import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
test.beforeEach(async ({ page }) => {
	test.setTimeout(100000);
	await page.goto("./");
	await page.locator("#launch").waitFor();
});
test("City launches, moves, switches perspectives and pauses with the journey", async ({
	page,
}) => {
	const failed = [];
	page.on("pageerror", (e) => failed.push(e.message));
	const drive = page.waitForResponse((r) => r.url().endsWith("drive.js"));
	await page.locator("#launch").click();
	const view = page.locator("#drive-view");
	await expect(view).toHaveAttribute("data-view", /^(3d|map)$/, {
		timeout: 16000,
	});
	if ((await view.getAttribute("data-view")) === "3d") {
		expect((await drive).ok()).toBe(true);
		await expect(page.locator("#boulevard")).toBeVisible();
	} else await expect(page.locator("#overhead")).toBeVisible();
	await expect(page.locator("#destination")).toHaveText("AI engineer");
	await page.keyboard.down("w");
	await expect
		.poll(async () => Number(await page.locator("#mph").textContent()), {
			timeout: 16000,
		})
		.toBeGreaterThan(2);
	await page.keyboard.up("w");
	await page.keyboard.press("p");
	await expect(page.locator("#resume-game")).toBeFocused();
	await page.locator("#resume-game").click();
	await page.keyboard.press("e");
	await expect(page.locator("#mode")).toHaveText("Get in");
	await page.keyboard.press("e");
	await expect(page.locator("#mode")).toHaveText("Get out");
	await page.locator("#city-guide").click();
	await page.locator("#race").click();
	await expect(page.locator("#destination")).toHaveText("Potomac Circuit");
	await expect(page.locator("#pilot")).toBeHidden();
	await page.locator("#arrive").click();
	await expect(page.locator("#destination")).toHaveText("AI engineer");
	await page.locator("#arrive").click();
	await expect(page.locator(".scan")).toBeVisible();
	await page.locator("#exit-game").click();
	expect(failed).toEqual([]);
});
test("A failed 3D module leaves a playable overhead city, assisted travel and a resumable save", async ({
	page,
}) => {
	await page.route("**/drive.js", (r) => r.abort());
	await page.locator("#launch").click();
	await expect(page.locator("#drive-view")).toHaveAttribute("data-view", "map");
	const report = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
		.analyze();
	expect(
		report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
	).toEqual([]);
	await page.locator("#pilot").click();
	await expect(page.locator("#pilot")).toHaveText("Take control");
	await expect(page.locator(".scan")).toBeVisible({ timeout: 26000 });
	for (const i of [1, 0, 1])
		await page.locator("#puzzle .option-row button").nth(i).click();
	await page.locator("#puzzle .pick").first().click();
	await expect(page.locator("#destination")).toHaveText(
		"Department of War software",
	);
	await page.locator("#rest").click();
	await page.locator("#save-ride").click();
	await expect(page.locator("#saved-note")).toContainText("Saved on");
	await page.reload();
	await expect(page.locator("#launch")).toContainText("Continue game");
	await page.locator("#launch").click();
	await expect(page.locator("#destination")).toHaveText(
		"Department of War software",
	);
	await page.locator("#rest").click();
	await page.locator("#clear-ride").click();
	await page.locator("#leave-game").click();
	await expect(page.locator("#launch")).toContainText("Play my future");
	expect(
		await page.evaluate(() => localStorage.getItem("horizon.2027.city.save")),
	).toBeNull();
});
test("Corrupt or denied saved games do not interrupt play", async ({
	page,
}) => {
	await page.route("**/drive.js", (r) => r.abort());
	await page.evaluate(() =>
		localStorage.setItem(
			"horizon.2027.city.save",
			'{"ids":["not-a-goal"],"picks":[42]}',
		),
	);
	await page.reload();
	await expect(page.locator("#launch")).toContainText("Play my future");
	await page.evaluate(() => {
		Storage.prototype.setItem = () => {
			throw new Error("blocked");
		};
	});
	await page.locator("#launch").click();
	await page.locator("#rest").click();
	await page.locator("#save-ride").click();
	await expect(page.locator("#saved-note")).toContainText("Couldn’t save");
	await page.locator("#resume-game").click();
	await page.locator("#arrive").click();
	await expect(page.locator(".scan")).toBeVisible();
});
test.describe("Mobile street controls", () => {
	test.use({
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 },
	});
	test("Press, accelerate and release then open and close the guide", async ({
		page,
	}) => {
		await page.route("**/drive.js", (r) => r.abort());
		await page.locator("#launch").tap();
		const up = page.locator('[data-press="ArrowUp"]');
		const b = await up.boundingBox();
		await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
		await page.mouse.down();
		await expect
			.poll(async () => Number(await page.locator("#mph").textContent()))
			.toBeGreaterThan(5);
		await page.mouse.up();
		await expect(up).not.toHaveClass(/pressed/);
		await page.locator("#city-guide").tap();
		await page.locator("#tow").tap();
		await expect(page.locator("#mph")).toHaveText("00");
		await page.locator("#mode").tap();
		await expect(page.locator("#mode")).toHaveText("Get in");
		for (const [width, height] of [
			[320, 568],
			[390, 844],
			[844, 390],
			[667, 375],
			[1366, 768],
		]) {
			await page.setViewportSize({ width, height });
			for (const key of [
				"#mode",
				"#arrive",
				"#pilot",
				"#rest",
				"#city-guide",
				"[data-press=ArrowUp]",
			]) {
				const box = await page.locator(key).boundingBox();
				expect(
					box.x >= 0 &&
						box.y >= 0 &&
						box.x + box.width <= width + 1 &&
						box.y + box.height <= height + 1,
					`${key} at ${width}`,
				).toBe(true);
			}
		}
	});
});
