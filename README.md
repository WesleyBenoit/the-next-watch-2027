# The Next Watch

[Open the illustrated 2027 vision board](https://wesleybenoit.github.io/the-next-watch-2027/)

I want to help others take the lead and get home while the bread is still warm. These are four scenes I’m imagining for 2027, from a ship’s bridge to my seat at dinner.

## How to read it

Drag one card onto another or choose **Swap cards** and select two by touch or keyboard. Follow the route or open any scene. Each choice replaces the illustration with the next moment and reveals a practical commitment. Finish all four to print a postcard from the end of the year. Rearranging them rewrites the order of the pictures and the story. The first card determines the closing promise.

OpenAI image generation helped turn the original illustrated map into paired scenes. The comparison slider shows the reference and its follow-up. I used Codex to make the stories interactive. The postcard uses prepared lines so all 24 orders work in the browser without a live AI service.

## Privacy and access

The log starts blank and stores up to 800 characters per month in browser local storage. It is shared with anyone using that browser profile and potentially with other pages on the same origin. Avoid sensitive information. Use **Export log** to keep a text copy. Failed storage shows a warning. Reset only resets the board. A printed postcard excludes the journal.

The website has no login, analytics script, uploads, contact form, transaction or backend. GitHub Pages serves it. The optional printable board opens a view-only Google Drive PDF. The footer opens Vanguard AI Systems. All other assets, including Archivo Black and DM Sans with their OFL licenses, are served locally. JavaScript is needed for interaction. The linked PDF also works independently.

## Build and verification

With Node.js 24, run `npm ci --ignore-scripts` and `npx playwright install --with-deps chromium webkit`. Then run `npm run lint`, `npm run typecheck`, `npm run build` and `npm test`. Use `npm run serve` to preview the result at http://127.0.0.1:43727/.

The build checks the links and structure and caps all static assets at 2 MB. Tests exercise the production files, including rearrangement, keyboard navigation, the comparison, print styles, the journal and its export, blocked storage, missing images, narrow screens and automated accessibility checks.

## Publishing

Push and pull request checks run without deployment rights. A manual workflow run on main repeats verification, stages only the tested dist directory and deploys through GitHub Pages. Check signed-out access after release. To recover, restore a previously verified revision through a reviewed revert and repeat the checks. On first launch the standalone PDF is the fallback.
