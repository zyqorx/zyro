// zyroapp desktop shell (Electron 22 = last line that runs on Windows 7/8/8.1)
// The window loads the live app, so everyone in the app sees the same accounts
// and messages. There is no local server inside the exe.
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');

const APP_URL = 'https://zyro-4jah.onrender.com';

app.setAppUserModelId('com.zyroapp.desktop');
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling');

let win = null;
let showingOffline = false;

function showOffline() {
  if (!win || showingOffline) return;
  showingOffline = true;
  win.loadFile(path.join(__dirname, 'offline.html'));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 360,
    minHeight: 480,
    title: 'zyroapp',
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      spellcheck: true
    }
  });

  Menu.setApplicationMenu(null);

  win.loadURL(APP_URL);
  showingOffline = false;

  win.webContents.on('did-finish-load', () => {
    showingOffline = false;
  });

  win.webContents.on('did-fail-load', (event, code, description, url, isMainFrame) => {
    // -3 is an aborted load (a redirect or a retry); ignore it.
    if (!isMainFrame || code === -3) return;
    showOffline();
  });

  win.webContents.on('render-process-gone', () => {
    showOffline();
  });

  // Links that want a new window open in the user's normal browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.on('closed', () => {
    win = null;
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(createWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
