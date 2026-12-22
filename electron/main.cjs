const { app, BrowserWindow, shell, dialog } = require("electron");
const { spawn } = require("node:child_process");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = 3210;
const APP_URL = `http://127.0.0.1:${PORT}/desktop`;
let server;
let mainWindow;
let logFile;

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  try { fs.appendFileSync(logFile, line, "utf8"); } catch {}
}

function waitForServer(url, timeout = 90000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      error ? reject(error) : resolve();
    };
    const probe = () => {
      if (settled) return;
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) finish();
        else retry();
      });
      request.on("error", retry);
      request.setTimeout(2000, () => request.destroy());
    };
    const retry = () => {
      if (Date.now() - started > timeout) finish(new Error("The local ORBIT server did not respond within 90 seconds."));
      else setTimeout(probe, 500);
    };
    probe();
  });
}

async function startLocalApp() {
  const appRoot = app.getAppPath();
  const nextCli = path.join(appRoot, "node_modules", "next", "dist", "bin", "next");
  log(`App root: ${appRoot}`);
  log(`Next CLI: ${nextCli}`);

  if (!fs.existsSync(nextCli)) {
    throw new Error("ORBIT is missing its local Next.js runtime files. Please reinstall the latest installer.");
  }

  server = spawn(process.execPath, [nextCli, "start", "--hostname", "127.0.0.1", "--port", String(PORT)], {
    cwd: appRoot,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", PORT: String(PORT), HOSTNAME: "127.0.0.1" },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true
  });

  server.stdout.on("data", chunk => log(`SERVER: ${chunk.toString().trim()}`));
  server.stderr.on("data", chunk => log(`SERVER ERROR: ${chunk.toString().trim()}`));
  server.on("error", error => log(`SPAWN ERROR: ${error.stack || error.message}`));
  server.on("exit", (code, signal) => {
    log(`SERVER EXIT: code=${code}, signal=${signal}`);
    if (!app.isQuitting && code !== 0) {
      dialog.showErrorBox("ORBIT could not start", `The ORBIT background service stopped.\n\nDetails saved to:\n${logFile}`);
      app.quit();
    }
  });

  await waitForServer(APP_URL);
  log("Local server is ready.");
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
    dialog.showErrorBox("ORBIT startup error", `${error.message}\n\nA diagnostic log was saved here:\n${logFile}`);
    app.quit();
  }
});

app.on("before-quit", () => {
  app.isQuitting = true;
  if (server && !server.killed) server.kill();
});
app.on("window-all-closed", () => app.quit());
