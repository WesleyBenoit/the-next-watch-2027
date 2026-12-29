# Horizon 2027

[Explore Wesley Benoit’s vision board](https://wesleybenoit.github.io/the-next-watch-2027/) · [Cover image](https://wesleybenoit.github.io/the-next-watch-2027/art/Horizon-2027.jpg)

I want to build AI in Washington, lead at sea and be in the pictures my kids keep. These are my personal aspirations for 2027. I imagine building shared software for the Department of War, serving as a Navy Information Warfare Officer, completing a doctorate in AI and traveling with my family. This project is independent of any government agency.

## Explore five futures

Select any card or use the arrow controls to explore. **Explore my vision** opens the stories and a first step for each. **Play journey** starts a guided tour. It can be paused and stops when the page is hidden. The letter at the end imagines December 2027.

Drag one card over another or choose **Arrange** and select two by tap or keyboard. The order determines the story, letter and layout. The first card gets the closing promise and the wallpaper cover. **Save board** renders a 2560 × 1440 desktop or 1440 × 2560 phone PNG. The board resets on a fresh visit.

I used OpenAI image generation to turn my goals and a family reference into five cinematic illustrations. Codex helped build and test the interactive board and the wallpaper renderer. **Behind the board** shows how the focus changed from an empty chair in my first draft to a portrait with all four of us. The original PDF is an optional archive. All 120 arrangements use prepared text. No live model or account is needed.

## Privacy and access

The watch log stores up to 800 characters per month in browser local storage. Other people using the same profile and other pages on the same origin may have access. Avoid sensitive information. Export a text copy before clearing browser data. Blocked storage shows a warning. Reset changes only the order. Wallpapers and letters exclude the journal.

GitHub Pages serves the site. Google Drive hosts the original concept PDF and the footer links to Vanguard AI Systems. There is no login, tracker, upload, contact form, transaction provider or backend. JavaScript powers all interaction. The board serves Orbitron, Space Grotesk and DM Sans locally with their OFL licenses.

## Check and release

Use Node 24. In a clean checkout run `npm ci --ignore-scripts` and `npx playwright install --with-deps chromium webkit`. Then run `npm run lint`, `npm run typecheck`, `npm run build` and `npm test`. Use `npm run serve` to preview http://127.0.0.1:43727/. The build checks required links and assets, rejects unexpected files in dist and enforces a 2 MB limit. Browser checks cover keyboard, touch, all letter orders, timing, image downloads, focus, missing assets and blocked storage.

Push and pull request checks run with read-only permissions. A manual workflow dispatch on main repeats verification and deploys the artifact only after success. Confirm signed-out access and file integrity after release. To recover, restore the last verified revision through a reviewed revert and repeat verification and deployment.
