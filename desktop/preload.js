// Pont minimal entre la page du jeu et le processus principal.
// Page -> principal : 'ents' (objets à suivre, chacun dans sa fenêtre), 'clear' (fond transparent, relance),
//                     'shake' (secousse), 'resize' (poignées de redimensionnement).
// Principal -> page : 'title' (titre et couleur d'une fenêtre d'objet).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vd', {
  send: (ch, data) => ipcRenderer.send('vd', ch, data),
  on: cb => ipcRenderer.on('vd', (e, ch, data) => cb(ch, data)),
});
