const http = require("node:http");
const next = require("next");

const PORT = 3211;
const app = next({ dev: false, dir: process.cwd(), hostname: "127.0.0.1", port: PORT });
let server;

async function main() {
  try {
    await app.prepare();
    const handler = app.getRequestHandler();
    server = http.createServer((req, res) => {
      Promise.resolve(handler(req, res)).catch(error => {
        console.error("Next request failed:", error);
        if (!res.headersSent) res.writeHead(500);
        res.end("Smoke test request failed");
      });
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(PORT, "127.0.0.1", resolve);
    });

    const result = await new Promise((resolve, reject) => {
      const req = http.get(`http://127.0.0.1:${PORT}/desktop`, res => {
        res.resume();
        resolve(res.statusCode);
      });
      req.setTimeout(15000, () => req.destroy(new Error("Desktop route timed out")));
      req.once("error", reject);
    });

    if (result !== 200) throw new Error(`Expected /desktop HTTP 200, received ${result}`);
    console.log("PASS: production /desktop route returned HTTP 200 without website-auth configuration.");
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (typeof app.close === "function") await app.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
