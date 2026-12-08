const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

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
      webSecurity: true
    },
    autoHideMenuBar: false
  });

  const isDev = !app.isPackaged;

  if (isDev) {
    // En desarrollo, cargar exclusivamente la Terminal de Acceso Administrativo
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
    mainWindow.loadURL(`${devUrl}/admin-login`);
  } else {
    // En producción, cargar la Terminal de Acceso Administrativo
    const indexPath = path.join(__dirname, '../dist/index.html');
    mainWindow.loadFile(indexPath, { hash: '/admin-login' });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Handler IPC: Obtener lista de impresoras locales instaladas
ipcMain.handle('get-printers', async () => {
  if (!mainWindow) return [];
  return await mainWindow.webContents.getPrintersAsync();
});

// Handler IPC: Impresión silenciosa directa para recibos de pago y tickets
ipcMain.handle('print-silent', async (event, options = {}) => {
  if (!mainWindow) return false;
  try {
    const printOptions = {
      silent: options.silent !== undefined ? options.silent : true,
      printBackground: true,
      deviceName: options.printerName || ''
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
ipcMain.handle('save-file', async (event, { defaultName, content, type }) => {
  const { filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Guardar Reporte Administrativo',
    defaultPath: defaultName || 'Reporte_Colegio.xlsx',
    filters: [
      { name: 'Documentos', extensions: ['xlsx', 'pdf', 'csv', 'txt'] }
    ]
  });

  if (filePath) {
    fs.writeFileSync(filePath, Buffer.from(content, 'base64'));
    return { success: true, filePath };
  }
  return { success: false };
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

app.whenReady().then(createWindow);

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
