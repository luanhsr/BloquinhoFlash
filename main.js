const { app, BrowserWindow, globalShortcut, ipcMain } = require('electron');
const path = require('path');

let mainWindow;
let notaWindow;

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    autoHideMenuBar: true
  });
  mainWindow.loadFile('index.html');
}

function createNotaWindow() {
  if (notaWindow) {
    notaWindow.focus();
    return;
  }
  notaWindow = new BrowserWindow({
    width: 350,
    height: 350,
    resizable: false,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    autoHideMenuBar: true
  });
  notaWindow.loadFile('nova-nota.html');
  notaWindow.on('closed', () => { notaWindow = null; });
}

// Escutando atalhos e comunicações
let atalhoAtual = 'Alt+A'; // Padrão inicial

// Função para registrar o atalho
function registrarAtalho(shortcut) {
    globalShortcut.unregisterAll(); // Limpa atalhos anteriores
    try {
        globalShortcut.register(shortcut, () => {
            createNotaWindow();
        });
        atalhoAtual = shortcut;
    } catch (e) {
        console.error("Atalho inválido:", e);
    }
}

ipcMain.on('atualizar-atalho', (event, novoAtalho) => {
  globalShortcut.unregisterAll();

  // Converte representação física simples para accelerator mínimo.
  // Mapeia apenas modificadores Left/Right para genéricos e transforma Key/Digit/Numpad minimamente.
  function convertPhysicalToAccelerator(physical) {
    if (!physical) return physical;
    if (typeof physical === 'string' && /CommandOrControl|Ctrl|Alt|Shift|\+/.test(physical)) return physical;

    const parts = physical.split('+').map(p => p.trim()).filter(Boolean);
    const out = parts.map(p => {
      if (p === 'ControlLeft' || p === 'ControlRight') return 'CommandOrControl';
      if (p === 'ShiftLeft' || p === 'ShiftRight') return 'Shift';
      if (p === 'AltLeft' || p === 'AltRight') return 'Alt';
      if (p === 'MetaLeft' || p === 'MetaRight' || p === 'Meta') return 'Command';
      if (p.startsWith('Key')) return p.slice(3).toUpperCase();
      if (p.startsWith('Digit')) return p.slice(5);
      if (p.startsWith('Numpad')) return 'Num' + p.slice(6);
      return p;
    });aaa
    return out.join('+');
  }

  try {
    const accelerator = convertPhysicalToAccelerator(novoAtalho);
    const sucesso = globalShortcut.register(accelerator, () => {
      createNotaWindow();
    });

    if (!sucesso) {
      console.error('Não foi possível registrar o atalho:', novoAtalho, '->', accelerator);
      event.reply('atalho-invalido', { original: novoAtalho, accelerator });
    } else {
      atalhoAtual = accelerator;
      event.reply('atalho-registrado', { original: novoAtalho, accelerator });
    }
  } catch (e) {
    console.error('Erro ao registrar atalho:', e);
    event.reply('atalho-invalido', { original: novoAtalho, error: String(e) });
  }
});
// Ao iniciar, registra o padrão ou o que estiver salvo
app.whenReady().then(() => {
    createMainWindow();
    registrarAtalho(atalhoAtual);
});
// A PONTE: Recebe da janela de nota e manda para a janela principal
ipcMain.on('salvar-nota', (event, texto) => {
  if (mainWindow) {
    mainWindow.webContents.send('adicionar-nota-na-lista', texto);
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});