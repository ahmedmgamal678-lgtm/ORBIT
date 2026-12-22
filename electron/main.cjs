const { app, BrowserWindow, shell } = require("electron");
const { spawn } = require("node:child_process");
const http = require("node:http");
const path = require("node:path");

const PORT = 3210;
const APP_URL = process.env.ORBIT_DEV_SERVER === "1" ? `http://127.0.0.1:${PORT}` : `http://127.0.0.1:${PORT}`;
let server;
let mainWindow;

function waitForServer(url, timeout = 60000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const probe = () => {
      const request = http.get(url, response => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) resolve();
        else retry();
      });
      request.on("error", retry);
      request.setTimeout(1500, () => request.destroy());
    };
    const retry = () => {
      if (Date.now() - started > timeout) reject(new Error("ORBIT local server did not start."));
      else setTimeout(probe, 400);
    };
    probe();
  });
}

async function startLocalApp() {
  const appRoot = app.getAppPath();
  const nextCli = path.join(appRoot, "node_modules", "next", "dist", "bin", "next");
  server = spawn(process.execPath, [nextCli, "start", "--hostname", "127.0.0.1", "--port", String(PORT)], {
    cwd: appRoot,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", PORT: String(PORT), HOSTNAME: "127.0.0.1" },
    stdio: "ignore",
    windowsHide: true
  });
  server.on("exit", code => {
    if (!app.isQuitting && code !== 0) app.quit();
  });
  await waitForServer(APP_URL);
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
  await mainWindow.loadURL(APP_URL);
}

app.whenReady().then(async () => {
  try {
    await startLocalApp();
    await createWindow();
  } catch {
    app.quit();
  }
});
app.on("before-quit", () => {
  app.isQuitting = true;
  if (server && !server.killed) server.kill();
});
app.on("window-all-closed", () => app.quit());
