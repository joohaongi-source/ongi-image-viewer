const execFileAsync = require('node:util').promisify(require('node:child_process').execFile);
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const { readFile, readdir, stat } = require('node:fs/promises');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');
const { defaultAppsUrl, mimeTypes, updateFileAssociations } = require('./file-associations.cjs');

const imageType = (filename) => mimeTypes[path.extname(filename).toLowerCase()];
const launchFiles = process.argv.slice(app.isPackaged ? 1 : 2)
  .filter((argument) => !argument.startsWith('-') && imageType(argument))
  .map((argument) => path.resolve(argument));
const pendingFiles = [...launchFiles];
const localPages = new Set([
  'studio.html',
  'app-pages/ONGI_Image_Viewer_Studio.html',
].map((page) => pathToFileURL(path.join(__dirname, page)).href));
let viewerContents;
let viewerReady = false;
let openingFiles = false;
const localImages = new Map();
const imageIds = new Map();
const supportedExtensions = Object.keys(mimeTypes).map((extension) => extension.slice(1));

function registerLocalImage(filename) {
  let id = imageIds.get(filename);
  if (!id) {
    id = imageIds.size + 1;
    imageIds.set(filename, id);
    localImages.set(id, filename);
  }
  return { id, name: path.basename(filename), mime: imageType(filename) };
}

async function readLocalImage(filename) {
  const image = registerLocalImage(filename);
  try {
    if ((await stat(filename)).isFile()) image.bytes = await readFile(filename);
  } catch (error) {
    // A file may be moved, removed or locked after it was listed.
    console.warn('Could not open local image:', error.code);
  }
  return image;
}

async function openPendingFiles() {
  if (!viewerReady || openingFiles) return;
  openingFiles = true;
  try {
    while (viewerReady && pendingFiles.length) {
      const filename = pendingFiles.shift();
      const image = await readLocalImage(filename);
      if (!viewerReady || viewerContents?.isDestroyed()) {
        pendingFiles.unshift(filename);
        break;
      }
      viewerContents.send('ongi:associated-image', image);
    }
  } finally {
    openingFiles = false;
  }
}

function createWindow() {
  const window = new BrowserWindow({
    icon:path.join(__dirname,'ongi-icon.ico'),
    show: !process.argv.includes('--ongi-smoke'),
    width: 1440,
    height: 960,
    autoHideMenuBar: true,
    backgroundColor: '#111827',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  viewerContents = window.webContents;
  viewerContents.on('did-start-navigation', (details) => {
    if (details.isMainFrame) viewerReady = false;
  });
  const sameLocalFile = (candidateUrl, targetPath) => {
    try {
      const a = path.resolve(fileURLToPath(candidateUrl));
      const b = path.resolve(targetPath);
      return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
    } catch { return false; }
  };
  viewerContents.setWindowOpenHandler(({url,frameName,referrer}) => {
    const shellPath = path.join(__dirname, 'studio.html');
    const viewerPath = path.join(__dirname, 'app-pages', 'ONGI_Image_Viewer_Studio.html');
    const allowedOrigin = sameLocalFile(viewerContents.getURL(), shellPath)
      && (!referrer?.url || sameLocalFile(referrer.url, viewerPath) || sameLocalFile(referrer.url, shellPath));
    if (!allowedOrigin || url !== 'about:blank' || !/^ongi-tool-(edit|filter|view|settings|bubble|rename|favorites|print|save|help)$/.test(frameName)) {
      return { action: 'deny' };
    }
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        parent: window,
        resizable: true,
        autoHideMenuBar: true,
        minWidth: 265,
        minHeight: 180,
        backgroundColor: '#1d2324',
        webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, preload: undefined }
      }
    };
  });
  viewerContents.on('did-create-window',child=>{
    child.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    child.webContents.on('will-navigate',event=>event.preventDefault());
  });

  viewerContents.on('will-frame-navigate', (details) => {
    if (!localPages.has(details.url)) details.preventDefault();
  });
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F4' && !input.alt && !input.control && !input.meta && !input.shift) {
      event.preventDefault();
      if (!input.isAutoRepeat && !window.webContents.isLoadingMainFrame()) {
        window.webContents.executeJavaScript("window.openOngiPreferences?.()")
          .catch((error) => console.error('Could not open preferences:', error));
      }
    }
  });
  window.loadFile(path.join(__dirname, 'studio.html'));
}

const setupEvent = process.argv[1];
if (process.platform === 'win32' && app.isPackaged &&
    ['--squirrel-install', '--squirrel-updated', '--squirrel-uninstall'].includes(setupEvent)) {
  try {
    updateFileAssociations(process.execPath, setupEvent === '--squirrel-uninstall');
  } catch (error) {
    console.error('Could not update Windows file associations:', error);
  }
}

const handlingInstaller = process.platform === 'win32' && app.isPackaged && setupEvent?.startsWith('--squirrel-');
if ((handlingInstaller && require('electron-squirrel-startup')) || !app.requestSingleInstanceLock({ launchFiles })) {
  app.quit();
} else {
  const isViewerShell = (event) =>
    event.sender === viewerContents && event.senderFrame === viewerContents.mainFrame;

  ipcMain.handle('ongi:font-families', async event => {
    if (!isViewerShell(event)) return [];
    // Windows가 인식하는 글꼴 패밀리 이름만 조회한다.
    const executable = path.join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    const script = "[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); Add-Type -AssemblyName PresentationCore; $names = [Windows.Media.Fonts]::SystemFontFamilies | ForEach-Object { $_.Source } | Sort-Object -Unique; ConvertTo-Json -Compress -InputObject @($names)";
    const {stdout} = await execFileAsync(executable, ['-NoProfile','-NonInteractive','-Command',script], {windowsHide:true,timeout:15000,maxBuffer:4*1024*1024});
    return JSON.parse(stdout);
  });
  ipcMain.on('ongi:viewer-ready', (event) => {
    if (!isViewerShell(event)) return;
    viewerReady = true;
    void openPendingFiles();
  });
  ipcMain.handle('ongi:local-images', async (event, request) => {
    if (!isViewerShell(event)) return null;
    if (request?.action === 'pick') {
      const chosen = Array.isArray(request.extensions)
        ? supportedExtensions.filter((extension) => request.extensions.includes(extension))
        : [];
      const filters = [{ name: '지원되는 이미지', extensions: chosen.length ? chosen : supportedExtensions }];
      const window = BrowserWindow.fromWebContents(viewerContents);
      if (!window) return null;
      const { canceled, filePaths } = await dialog.showOpenDialog(window, {
        title: '이미지 열기', properties: ['openFile', 'multiSelections'], filters,
      });
      if (!canceled) {
        pendingFiles.push(...filePaths.filter(imageType));
        void openPendingFiles();
      }
      return true;
    }
    const filename = localImages.get(request?.id);
    if (!filename) return null;
    if (request.action === 'read') return readLocalImage(filename);
    if (request.action !== 'folder') return null;
    const directory = path.dirname(filename);
    const entries = await readdir(directory, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && imageType(entry.name))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }))
      .map((entry) => registerLocalImage(path.join(directory, entry.name)));
  });
  ipcMain.on('ongi:open-default-apps', (event) => {
    if (isViewerShell(event) && process.platform === 'win32') {
      void shell.openExternal(defaultAppsUrl).catch(console.error);
    }
  });
  ipcMain.on('ongi:set-always-on-top', (event, enabled) => {
    if (isViewerShell(event) && typeof enabled === 'boolean') {
      BrowserWindow.fromWebContents(viewerContents)?.setAlwaysOnTop(enabled);
    }
  });
  app.on('second-instance', (_event, _argv, _cwd, data) => {
    if (Array.isArray(data?.launchFiles)) {
      pendingFiles.push(...data.launchFiles.filter((file) => typeof file === 'string' && path.isAbsolute(file) && imageType(file)));
    }
    const window = viewerContents && !viewerContents.isDestroyed() && BrowserWindow.fromWebContents(viewerContents);
    if (window?.isMinimized()) window.restore();
    window?.focus();
    void openPendingFiles();
  });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
