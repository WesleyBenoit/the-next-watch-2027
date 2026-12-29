import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
	".mp3": "audio/mpeg",
	".json": "application/json",
	".html": "text/html; charset=utf-8",
	".css": "text/css",
	".js": "text/javascript",
	".woff2": "font/woff2",
	".webp": "image/webp",
	".jpg": "image/jpeg",
	".svg": "image/svg+xml",
	".txt": "text/plain",
};
createServer(async (req, res) => {
	const pathname = new URL(req.url, "http://localhost").pathname;
	const file = pathname === "/" ? "/index.html" : pathname;
	try {
		if (
			!/^\/(?:art\/|fonts\/|worlds\/|score\/)?[\w-]+\.\w+$/.test(file) ||
			!types[extname(file)]
		)
			throw Error();
		const body = await readFile(`dist${file}`);
		res.writeHead(200, {
			"Content-Type": types[extname(file)],
			"Cache-Control": "no-store",
		});
		res.end(body);
	} catch {
		res.writeHead(404);
		res.end("Not found");
	}
}).listen(43727, "127.0.0.1", () =>
	console.log("Serving http://127.0.0.1:43727/"),
);
