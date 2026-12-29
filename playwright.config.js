import { defineConfig } from "@playwright/test";
const local = "http://127.0.0.1:43727/";
const live = process.env.BOARD_URL;
export default defineConfig({
	testDir: "./tests",
	testMatch: "**/*.spec.js",
	timeout: 45000,
	forbidOnly: !!process.env.CI,
	workers: 2,
	reporter: "list",
	use: { baseURL: live || local, reducedMotion: "reduce", actionTimeout: 6500 },
	projects: [
		{ name: "chromium", use: { browserName: "chromium" } },
		{ name: "webkit", use: { browserName: "webkit" } },
	],
	webServer: live
		? undefined
		: {
				command: "node scripts/serve.mjs",
				url: local,
				reuseExistingServer: !process.env.CI,
			},
});
