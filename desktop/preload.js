// Pont minimal entre la page du jeu et le processus principal : la page envoie des messages, sans rien recevoir.
// - 'track' : liste des fenêtres de suivi à placer sur le bureau [{ k, x, y, w, h }]
// - 'clear' : fond transparent activé ou non (le jeu est relancé avec des fenêtres transparentes)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vd', { send: (ch, data) => ipcRenderer.send('vd', ch, data) });
