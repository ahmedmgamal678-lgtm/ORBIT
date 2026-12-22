const { app, BrowserWindow, shell, dialog } = require("electron");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = 3210;
const APP_URL = `http://127.0.0.1:${PORT}/desktop`;
let server;
let nextApp;
let mainWindow;
let logFile;

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\\n`;
  try { fs.appendFileSync(logFile, line, "utf8"); } catch {}
}

function listen(httpServer, port) {
  return new Promise((resolve, reject) => {
    const onError = error => {
      httpServer.off("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      httpServer.off("error", onError);
      resolve();
    };
    httpServer.once("error", onError);
    httpServer.once("listening", onListening);
    httpServer.listen(port, "127.0.0.1");
  });
}

async function startLocalApp() {
  const appRoot = app.getAppPath();
  const nextPackage = path.join(appRoot, "node_modules", "next", "package.json");
  const buildDir = path.join(appRoot, ".next");
  log(`App root: ${appRoot}`);
  log(`Next package: ${nextPackage}`);
  log(`Build directory exists: ${fs.existsSync(buildDir)}`);

  if (!fs.existsSync(nextPackage)) {
    throw new Error("ملفات تشغيل ORBIT غير مكتملة. أعد تثبيت آخر تحديث.");
  }
  if (!fs.existsSync(buildDir)) {
    throw new Error("ملفات واجهة ORBIT غير موجودة داخل التثبيت. تعذر تشغيل البرنامج.");
  }

  process.env.NODE_ENV = "production";
  process.env.PORT = String(PORT);
  process.env.HOSTNAME = "127.0.0.1";

  // Run Next.js inside Electron's Node runtime. This avoids spawning
  // electron.exe as a child Node process, which can fail silently on Windows.
  const next = require(path.join(appRoot, "node_modules", "next"));
  nextApp = next({ dev: false, dir: appRoot, hostname: "127.0.0.1", port: PORT });
  await nextApp.prepare();
  log("Next.js production app prepared.");

  const handler = nextApp.getRequestHandler();
  server = http.createServer((request, response) => {
    Promise.resolve(handler(request, response)).catch(error => {
      log(`REQUEST ERROR: ${error.stack || error.message}`);
      if (!response.headersSent) response.writeHead(500);
      response.end("ORBIT could not render this page.");
    });
  });
  await listen(server, PORT);
  log(`Local server listening on ${APP_URL}`);

  await new Promise((resolve, reject) => {
    const request = http.get(APP_URL, response => {
      response.resume();
      if (response.statusCode && response.statusCode < 500) resolve();
      else reject(new Error(`ORBIT returned HTTP ${response.statusCode}`));
    });
    request.setTimeout(10000, () => request.destroy(new Error("ORBIT local page timed out.")));
    request.on("error", reject);
  });
  log("Desktop route responded successfully.");
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 680,
    show: false,
    backgroundColor: "#08080d",
    title: "ORBIT",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("did-fail-load", (_event, code, description, url) => {
    log(`WINDOW LOAD FAILED: ${code} ${description} ${url}`);
  });
  await mainWindow.loadURL(APP_URL);
  log("ORBIT window loaded.");
}

app.whenReady().then(async () => {
  logFile = path.join(app.getPath("userData"), "orbit-startup.log");
  log("ORBIT startup.");
  try {
    await startLocalApp();
    await createWindow();
  } catch (error) {
    log(`STARTUP FAILURE: ${error.stack || error.message}`);
    dialog.showErrorBox(
      "ORBIT startup error",
      `${error.message}\\n\\nسجل التشخيص محفوظ هنا:\\n${logFile}`
    );
    app.quit();
  }
});

app.on("before-quit", () => {
  if (server && server.listening) server.close();
  if (nextApp && typeof nextApp.close === "function") {
    Promise.resolve(nextApp.close()).catch(error => log(`NEXT CLOSE ERROR: ${error.message}`));
  }
});
app.on("window-all-closed", () => app.quit());
