const { app, BrowserWindow, ipcMain, dialog, protocol, net } = require('electron');
const path = require('path');
const fs = require('fs');

const { pathToFileURL } = require('node:url');
const { localFile } = require('./routes.cjs');
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'school',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true },
  },
]);
const origin = app.isPackaged
  ? 'school://portal'
  : new URL(process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173').origin;
let mainWindow;
function trusted(url) {
  return url.startsWith(origin + '/');
}
function handle(channel, callback) {
  ipcMain.handle(channel, (event, ...args) => {
    if (
      !mainWindow ||
      event.sender !== mainWindow.webContents ||
      event.senderFrame !== event.sender.mainFrame ||
      !trusted(event.senderFrame.url)
    )
      throw Error('Origen no autorizado');
    return callback(event, ...args);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 720,
    title: 'Colegio Francisca Elena - Panel Administrativo Desktop',
    icon: path.join(__dirname, '../public/favicon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
    },
    autoHideMenuBar: false,
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!trusted(url)) event.preventDefault();
  });
  mainWindow.loadURL(origin + '/admin-login');

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Handler IPC: Obtener lista de impresoras locales instaladas
handle('get-printers', async () => {
  if (!mainWindow) return [];
  return await mainWindow.webContents.getPrintersAsync();
});

// Handler IPC: Impresión silenciosa directa para recibos de pago y tickets
handle('print-silent', async (event, options = {}) => {
  if (!mainWindow) return false;
  try {
    const printOptions = {
      silent: options.silent !== undefined ? options.silent : true,
      printBackground: true,
      deviceName: options.printerName || '',
    };
    return new Promise((resolve) => {
      mainWindow.webContents.print(printOptions, (success, errorType) => {
        if (!success) console.error('Print Error:', errorType);
        resolve(success);
      });
    });
  } catch (err) {
    console.error('Error in print-silent:', err);
    return false;
  }
});

// Handler IPC: Guardar archivo nativo de Windows (Excel/PDF)
handle('save-file', async (event, { defaultName, content, type }) => {
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Guardar Reporte Administrativo',
    defaultPath: defaultName || 'Reporte_Colegio.xlsx',
    filters: [{ name: 'Documentos', extensions: ['xlsx', 'pdf', 'csv', 'txt'] }],
  });

  if (filePath) {
    fs.writeFileSync(filePath, Buffer.from(content, 'base64'));
    return { success: true, filePath };
  }
  return { success: false };
});

handle('get-app-version', () => {
  return app.getVersion();
});

app.whenReady().then(() => {
  if (app.isPackaged)
    protocol.handle('school', async (request) => {
      const file = localFile(request.url, path.join(__dirname, '../dist'));
      if (!file || request.method !== 'GET') return new Response(null, { status: 404 });
      try {
        return await net.fetch(pathToFileURL(file).href);
      } catch {
        return new Response(null, { status: 404 });
      }
    });
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
