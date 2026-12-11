// Pont minimal entre la page du jeu et le processus principal.
// Page -> principal : 'overlay' (calque voulu ou non), 'clear' (fond transparent, relance), 'shake' (secousse),
//                     'mouse' (le calque survole un objet cliquable).
// Principal -> page : 'rects' (rectangles des fenêtres du jeu, pour le calque).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vd', {
  send: (ch, data) => ipcRenderer.send('vd', ch, data),
  on: cb => ipcRenderer.on('vd', (e, ch, data) => cb(ch, data)),
});
