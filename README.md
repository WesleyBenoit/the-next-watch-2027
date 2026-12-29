# Horizon 2027

[Explore Wesley Benoit’s vision board](https://wesleybenoit.github.io/the-next-watch-2027/) · [Cover image](https://wesleybenoit.github.io/the-next-watch-2027/art/Horizon-2027.jpg)

I want to build AI in Washington, lead at sea and be in the pictures my kids keep. These are my personal aspirations for 2027. I imagine building shared software for the Department of War, serving as a Navy Information Warfare Officer, completing a doctorate in AI and traveling with my family. This project is independent of any government agency.

## Play my future

Play five short chapters with Wesley, in the order you arranged the board. Check form confidence in Washington, connect six tiles to share a training record, echo a Sailor’s briefing, reproduce a research curve and find a path through Santorini. The settings and personal moments imagine possible futures. The forms, thresholds, route and research are fictional puzzles.

Each chapter earns one hour to spend. The ending reflects the hours given to craft, service and family. **Relive my five choices** lets you revisit an hour, hear that chapter again and change the ending. **Save my ending** downloads your personal 1440 × 2160 PNG. The run stays in memory and ends when you exit. Nothing in the game writes to your watch log.

The five first-person scenes use original AI-generated photography-style art. The board’s illustrations, including the family portrait, appear as memories. The weather layer uses Canvas. Its motion follows reduced-motion settings. The six instrumental tracks were generated as an original suite in OpenAI Sound, edited into individual cues and played through Web Audio or the browser’s native audio player. Music begins only on game entry and changes with the chapter. Mute, pause, resume or exit with the top controls. P toggles pause, Escape returns to the board. The game continues if music is unavailable.

## Explore five futures

Select any card or use the arrow controls to explore. **Explore my vision** opens the stories and a first step for each. **Play 15s film** starts a silent five-scene sequence in the current order. Pause it, resume it or skip to the letter. It pauses when the page is hidden. Replay begins at the first priority. The letter at the end imagines December 2027.

Drag one card over another or choose **Arrange** and select two by tap or keyboard. The order determines the story, letter and layout. The first card gets the closing promise and the wallpaper cover. **Save board** renders a 2560 × 1440 desktop or 1440 × 2560 phone PNG. **Put family first** moves that card to the front while preserving the other four. Undo immediately to restore the previous order. The layout is saved in this browser. Reset restores the original order without touching notes.

**Globe & plan** plots imagined stops and works backward from December through four quarterly milestones for each goal. Rotate the globe by dragging or with arrow keys. Press Home to recenter. The buttons also work without the map. Washington and Arlington overlap at this scale. The North Atlantic watch, London research talk and Santorini trip are imagined settings, with no organizational affiliation implied.

Select a milestone to preview it in the watch log for the first month of its quarter. Pick any other month before adding it. Only the Add button appends to a note. Duplicates and overlong additions are blocked.

I used OpenAI image generation to turn my goals and a family reference into five cinematic illustrations. Codex helped build and test the interactive board and the wallpaper renderer. **Behind the Vision** shows how the focus changed from an empty chair in my first draft to a portrait with all four of us. I included an excerpt of the actual image prompt for each scene and my reasons for the choices. The original PDF is an optional archive. All 120 arrangements use prepared text. No live model or account is needed.

## Privacy and access

The watch log stores up to 800 characters per month in browser local storage. Other people using the same profile and other pages on the same origin may have access. Avoid sensitive information. Export a text copy before clearing browser data. Blocked storage shows a warning. Reset changes only the order. Wallpapers and letters exclude the journal.

GitHub Pages serves the site. Google Drive hosts the original concept PDF. There is no login, tracker, upload, contact form, transaction provider or backend. JavaScript powers all interaction. The board serves Orbitron, Space Grotesk and DM Sans locally with their OFL licenses. Build-time processing samples [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) public-domain land polygons via [world-atlas](https://github.com/topojson/world-atlas) and topojson-client. The map and license ship with the board. No map service or credentials are required.

## Check and release

Use Node 24. In a clean checkout run `npm ci --ignore-scripts` and `npx playwright install --with-deps chromium webkit`. Then run `npm run lint`, `npm run typecheck`, `npm run build` and `npm test`. Use `npm run serve` to preview http://127.0.0.1:43727/. The build checks required links and assets, rejects unexpected files in dist and enforces a 2 MB budget for the existing board plus a 3.2 MB game budget. Game photos and music load on demand. The static build bundles the TypeScript game with esbuild. Browser checks cover keyboard, touch, all letter orders, timing, image downloads, focus, missing assets and blocked storage.

Push and pull request checks run with read-only permissions. A manual workflow dispatch on main repeats verification and deploys the artifact only after success. Confirm signed-out access and file integrity after release. To recover, restore the last verified revision through a reviewed revert and repeat verification and deployment.
