// VOID//DRIFT - le bureau est l'espace de jeu, chaque fenêtre est une caméra.
// - Fenêtre « vaisseau » : fait tourner la partie ; la déplacer déplace le vaisseau.
// - Fenêtres « caméra » : d'autres vues sur le même espace (icône de la zone de notification
//   ou onglet NAV > Nouvelle caméra).
// Les fenêtres vivent au niveau du bureau : juste au-dessus du fond d'écran, sous les applications.
const { app, BrowserWindow, Tray, Menu, screen, nativeImage, powerMonitor, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// version installée : le jeu est copié dans les ressources ; en développement : à la racine du dépôt
const GAME = app.isPackaged ? path.join(process.resourcesPath, 'void-drift.html') : path.join(__dirname, '..', 'void-drift.html');
const PREFS = () => path.join(app.getPath('userData'), 'prefs.json');
const LAYOUT = () => path.join(app.getPath('userData'), 'layout.json');
const BAR = 19;
let ship = null, plan = null, tray = null;
const views = new Set();
// calques du bureau : une fenêtre transparente par écran, sous les fenêtres du jeu, traversée par les clics
const overlays = new Map();   // id de l'écran -> fenêtre
let overlayOn = true;
// fonds du bureau (fond « espace ») : une fenêtre par écran, derrière les icônes si possible
const backs = new Map();      // id de l'écran -> fenêtre
let quitting = false;
app.on('before-quit', () => { quitting = true; });
let CLEAR = false;   // fond transparent : lu dans les préférences au démarrage

// Dossier de données fixe (sauvegarde, disposition), identique en développement et une fois installé.
app.setPath('userData', path.join(app.getPath('appData'), 'void-drift'));

// Une seule partie à la fois : un second lancement ramène simplement les fenêtres existantes.
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.on('second-instance', () => allWindows().forEach(w => { w.showInactive(); toDesk(w); }));
const allWindows = () => [ship, plan, ...views].filter(w => w && !w.isDestroyed());
const liveOverlays = () => [...overlays.values()].filter(w => !w.isDestroyed());

// La partie continue même quand une application recouvre entièrement la fenêtre.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// ---------- Niveau bureau (API Windows via koffi) ----------
let toDesk = () => {};
let behindIcons = () => false;   // rattache une fenêtre à la couche située entre le fond d'écran et les icônes
if (process.platform === 'win32') {
  try {
    const koffi = require('koffi');
    const u = koffi.load('user32.dll');
    const FindWindowW = u.func('intptr __stdcall FindWindowW(str16 cls, str16 name)');
    const GetWindow = u.func('intptr __stdcall GetWindow(intptr h, uint cmd)');
    const GetClassNameW = u.func('int __stdcall GetClassNameW(intptr h, void *buf, int n)');
    const SetWindowPos = u.func('bool __stdcall SetWindowPos(intptr h, intptr after, int x, int y, int cx, int cy, uint flags)');
    const GW_HWNDPREV = 3, SWP = 0x0001 | 0x0002 | 0x0010; // NOSIZE | NOMOVE | NOACTIVATE
    const cls = h => { const b = Buffer.alloc(512); const n = GetClassNameW(h, b, 256); return b.toString('utf16le', 0, n * 2); };
    const hwndOf = w => Number(w.getNativeWindowHandle().readBigUInt64LE());
    const rawDesk = w => {
      if (!w || w.isDestroyed()) return;
      const me = hwndOf(w);
      // le fond d'écran est la fenêtre Progman, parfois surmontée de calques WorkerW
      let bottom = FindWindowW('Progman', null);
      if (!bottom) return;
      let above = GetWindow(bottom, GW_HWNDPREV);
      while (above && cls(above) === 'WorkerW') { bottom = above; above = GetWindow(bottom, GW_HWNDPREV); }
      if (!above || above === me) return;
      // SetWindowPos place la fenêtre juste SOUS « after » : donc juste au-dessus du fond d'écran
      SetWindowPos(me, above, 0, 0, 0, 0, SWP);
    };
    // chaque fenêtre passe juste au-dessus du fond d'écran ; les calques sont replacés en dernier,
    // donc tout en bas : les fenêtres du jeu restent au-dessus d'eux
    // ordre final, de haut en bas : fenêtres du jeu, calques des objets, fonds non rattachés aux icônes
    const loose = () => [...backs.values()].filter(w => !w.isDestroyed() && !w.attached);
    toDesk = w => {
      if (!w || w.isDestroyed() || w.attached) return;
      rawDesk(w);
      if (liveOverlays().includes(w)) { loose().forEach(rawDesk); return; }
      if (loose().includes(w)) return;
      // le vaisseau reste au-dessus du plan et des vues qu'il chevauche
      if (w === ship) [plan, ...views].forEach(o => { if (o && !o.isDestroyed() && o.isVisible()) rawDesk(o); });
      liveOverlays().forEach(rawDesk); loose().forEach(rawDesk);
    };

    // Derrière les icônes : comme les fonds d'écran animés. Le message 0x052C demande à l'Explorateur de créer
    // un calque WorkerW entre le fond d'écran et les icônes ; la fenêtre y est rattachée (SetParent).
    const FindWindowExW = u.func('intptr __stdcall FindWindowExW(intptr parent, intptr after, str16 cls, str16 name)');
    const SendMessageTimeoutW = u.func('intptr __stdcall SendMessageTimeoutW(intptr h, uint msg, uintptr wp, intptr lp, uint flags, uint timeout, void *res)');
    const SetParent = u.func('intptr __stdcall SetParent(intptr child, intptr parent)');
    const RECT = koffi.struct('RECT', { left: 'long', top: 'long', right: 'long', bottom: 'long' });
    const GetWindowRect = u.func('bool __stdcall GetWindowRect(intptr h, _Out_ RECT *r)');
    const iconLayer = () => {
      const progman = FindWindowW('Progman', null);
      if (!progman) return null;
      SendMessageTimeoutW(progman, 0x052C, 0xD, 0x1, 0, 1000, null);
      SendMessageTimeoutW(progman, 0x052C, 0, 0, 0, 1000, null);
      // Windows 11 24H2 et suivants : icônes (SHELLDLL_DefView) et WorkerW sont des enfants de Progman ;
      // la fenêtre se place dans Progman, juste sous les icônes
      const defIn = FindWindowExW(progman, 0, 'SHELLDLL_DefView', null);
      if (defIn && FindWindowExW(progman, 0, 'WorkerW', null)) return { parent: progman, after: defIn };
      // versions précédentes : le WorkerW visé est la fenêtre de premier niveau qui suit celle des icônes
      let w = 0;
      while ((w = FindWindowExW(0, w, 'WorkerW', null))) {
        if (FindWindowExW(w, 0, 'SHELLDLL_DefView', null)) { const t = FindWindowExW(0, w, 'WorkerW', null); return t ? { parent: t, after: 0 } : null; }
      }
      return null;
    };
    behindIcons = (w, d) => {
      try {
        const L = iconLayer();
        if (!L) return false;
        const me = hwndOf(w);
        if (!SetParent(me, L.parent)) return false;
        const pr = {}; GetWindowRect(L.parent, pr);
        const ph = screen.dipToScreenRect(null, d.bounds);   // positions en pixels physiques, relatives au parent
        SetWindowPos(me, L.after, ph.x - pr.left, ph.y - pr.top, ph.width, ph.height, 0x0010 | 0x0040);   // NOACTIVATE | SHOWWINDOW
        return true;
      } catch (e) { console.error('Fond derrière les icônes indisponible :', e.message); return false; }
    };
  } catch (e) { console.error('Niveau bureau indisponible :', e.message); }
}

// ---------- Disposition sauvegardée ----------
function defaults() {
  const wa = screen.getPrimaryDisplay().workArea;
  return { ship: { x: wa.x + wa.width - 448, y: wa.y + 8, width: 440, height: 260 + BAR },
    plan: { x: Math.max(wa.x, wa.x + wa.width - 448 - 916), y: wa.y + 8, width: 900, height: 470 }, views: [] };
}
function loadLayout() {
  let L; try { L = JSON.parse(fs.readFileSync(LAYOUT(), 'utf8')); } catch { return defaults(); }
  if (!L || !L.ship) return defaults();
  const fix = b => b && onScreen(b);
  return { ship: fix(L.ship), plan: fix(L.plan) || null, views: (L.views || []).map(fix).filter(Boolean) };
}
// une fenêtre dont le titre n'est plus sur aucun écran (écran débranché, résolution changée) est ramenée
function onScreen(b) {
  const visible = screen.getAllDisplays().some(d => {
    const a = d.workArea;
    return b.x + b.width > a.x + 40 && b.x < a.x + a.width - 40 && b.y >= a.y - 5 && b.y < a.y + a.height - 20;
  });
  if (visible) return b;
  const a = screen.getPrimaryDisplay().workArea;
  const width = Math.min(b.width, a.width), height = Math.min(b.height, a.height);
  return { x: a.x + Math.max(0, (a.width - width) >> 1), y: a.y + Math.max(0, (a.height - height) >> 1), width, height };
}
function rescueWindows() { allWindows().forEach(w => { const b = w.getBounds(), n = onScreen(b); if (n !== b) w.setBounds(n); }); }
const layoutNow = () => ({ ship: shakeJob ? { ...ship.getBounds(), x: shakeJob.base[0], y: shakeJob.base[1] } : ship.getBounds(), plan: plan && !plan.isDestroyed() ? plan.getBounds() : null, views: [...views].filter(w => !w.isDestroyed()).map(w => w.getBounds()) });
let saveTimer;
function saveLayout() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!ship || ship.isDestroyed()) return;
    try { fs.writeFileSync(LAYOUT(), JSON.stringify(layoutNow())); } catch {}
  }, 400);
}

// ---------- Fenêtres ----------
function makeWindow(kind, bounds) {
  const clear = CLEAR && kind !== 'plan';
  const w = new BrowserWindow({
    ...bounds, minWidth: 200, minHeight: 120, frame: false, resizable: true, skipTaskbar: true,
    maximizable: false, fullscreenable: false, show: false,
    transparent: clear, backgroundColor: clear ? '#00000000' : '#000000',
    title: kind === 'ship' ? 'VOID//DRIFT' : kind === 'plan' ? 'VOID//DRIFT · plan' : 'VOID//DRIFT · caméra',
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  const query = kind === 'ship' ? {} : { [kind]: '1' };
  if (clear) query.clear = '1';
  w.loadFile(GAME, { query });
  w.once('ready-to-show', () => { w.showInactive(); toDesk(w); });
  // cliquer sur une fenêtre la ramène devant : on la renvoie aussitôt au niveau du bureau
  w.on('focus', () => setTimeout(() => toDesk(w), 30));
  w.on('moved', () => { if (w === ship && shakeJob) return; toDesk(w); saveLayout(); });
  w.on('resized', () => { toDesk(w); saveLayout(); });
  // si la page plante ou se fige, on la recharge : la partie repart de la dernière sauvegarde (5 s max)
  w.webContents.on('render-process-gone', (e, d) => { console.error('Rendu perdu :', kind, d.reason); if (!w.isDestroyed()) setTimeout(() => w.reload(), 1000); });
  w.on('unresponsive', () => setTimeout(() => { if (!w.isDestroyed()) w.webContents.forcefullyCrashRenderer(); }, 10000));
  w.webContents.setWindowOpenHandler(({ frameName }) => { frameName === 'plan' ? openPlan() : newView(); return { action: 'deny' }; });
  if (kind === 'plan') {
    plan = w;
    w.on('closed', () => { plan = null; saveLayout(); });
  } else if (kind === 'view') {
    views.add(w);
    w.on('closed', () => { views.delete(w); saveLayout(); });
  } else {
    // le joueur attrape la fenêtre pendant une secousse : on arrête de la bouger, sans la remettre en place
    w.on('will-move', () => stopShake(false));
    w.on('close', () => { try { fs.writeFileSync(LAYOUT(), JSON.stringify(layoutNow())); } catch {} });
    w.on('closed', () => app.quit());
  }
  return w;
}
// ---------- Calques du bureau ----------
function makeOverlay(d) {
  const w = new BrowserWindow({
    ...d.bounds, frame: false, resizable: false, movable: false, skipTaskbar: true, focusable: false,
    maximizable: false, minimizable: false, fullscreenable: false, show: false, hasShadow: false,
    transparent: true, backgroundColor: '#00000000', title: 'VOID//DRIFT · calque',
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  w.setIgnoreMouseEvents(true, { forward: true });   // les clics vont au bureau, sauf sur un objet du jeu
  // le calque des objets est toujours transparent : le ciel est peint par le fond, derrière les icônes
  w.loadFile(GAME, { query: { view: '1', overlay: '1', clear: '1' } });
  w.once('ready-to-show', () => { w.showInactive(); toDesk(w); sendRects(true); });
  w.webContents.on('render-process-gone', () => { if (!w.isDestroyed()) setTimeout(() => w.reload(), 1000); });
  w.on('closed', () => { for (const [k, o] of overlays) if (o === w) overlays.delete(k); });
  return w;
}
// fond « espace » d'un écran : ciel et astres seulement, sans souris, derrière les icônes si possible
// (sinon au niveau du bureau, sous tout le reste, et il masque alors les icônes)
function makeBack(d) {
  const w = new BrowserWindow({
    ...d.bounds, frame: false, resizable: false, movable: false, skipTaskbar: true, focusable: false,
    maximizable: false, minimizable: false, fullscreenable: false, show: false, hasShadow: false,
    backgroundColor: '#000000', title: 'VOID//DRIFT · fond',
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  w.setIgnoreMouseEvents(true);
  // position du coin de l'écran sur le bureau : une fenêtre rattachée ne connaît plus sa vraie position
  w.loadFile(GAME, { query: { view: '1', overlay: '1', bg: '1', cx: String(d.bounds.x), cy: String(d.bounds.y) } });
  w.once('ready-to-show', () => {
    // montrée AVANT le rattachement : une fenêtre jamais montrée reste « cachée » pour Chromium,
    // qui ne lui produit alors aucune image (fond noir derrière les icônes)
    w.showInactive();
    w.attached = behindIcons(w, d);
    console.log('Fond derrière les icônes :', w.attached ? 'oui' : 'non');
    if (w.attached) w.webContents.invalidate(); else toDesk(w);
  });
  w.webContents.on('render-process-gone', () => { if (!w.isDestroyed()) setTimeout(() => w.reload(), 1000); });
  // l'Explorateur redémarré détruit la couche des icônes, et la fenêtre avec : on la recrée
  w.on('closed', () => { for (const [k, o] of backs) if (o === w) backs.delete(k); if (!quitting) setTimeout(syncBacks, 3000); });
  return w;
}
function syncBacks() {
  if (quitting) return;
  const ds = CLEAR ? [] : screen.getAllDisplays();
  for (const [k, w] of backs) {
    const d = ds.find(x => String(x.id) === k);
    // écran retiré ou modifié : on recrée la fenêtre (sa position dépend du rattachement)
    if (!d || w.isDestroyed() || JSON.stringify(w.forBounds) !== JSON.stringify(d.bounds)) { backs.delete(k); if (!w.isDestroyed()) w.destroy(); }
  }
  for (const d of ds) if (!backs.has(String(d.id))) { const w = makeBack(d); w.forBounds = d.bounds; backs.set(String(d.id), w); }
}
// un calque par écran, recréés quand les écrans changent
function syncOverlays() {
  const ds = overlayOn ? screen.getAllDisplays() : [];
  const ids = new Set(ds.map(d => String(d.id)));
  for (const [k, w] of overlays) {
    const d = ds.find(x => String(x.id) === k);
    if (!d || w.isDestroyed()) { overlays.delete(k); if (!w.isDestroyed()) w.destroy(); }
    else w.setBounds(d.bounds);
  }
  for (const d of ds) if (!overlays.has(String(d.id))) overlays.set(String(d.id), makeOverlay(d));
}
// rectangles des fenêtres du jeu : le calque n'y dessine rien (évite les doublons en fond transparent)
let rectsLast = '', rectsTick = 0;
function sendRects(force) {
  if (++rectsTick % 20 === 0) force = true;   // renvoi périodique : un calque rechargé les reçoit aussi
  if (!overlays.size) return;
  const r = allWindows().filter(w => w.isVisible()).map(w => w.getBounds());
  const msg = JSON.stringify(r);
  if (!force && msg === rectsLast) return;
  rectsLast = msg;
  liveOverlays().forEach(w => w.webContents.send('vd', 'rects', r));
}

// ---------- Secousse de la fenêtre du vaisseau ----------
// La fenêtre tremble autour de sa position, avec une amplitude qui décroît, puis y revient exactement.
// Une secousse plus faible que celle en cours est ignorée ; une plus forte la remplace (même position de base).
let shakeJob = null;
function stopShake(restore = true) {
  if (!shakeJob) return;
  clearInterval(shakeJob.timer);
  const { base } = shakeJob; shakeJob = null;
  if (restore && ship && !ship.isDestroyed()) { ship.setPosition(base[0], base[1]); toDesk(ship); }
}
function shakeShip(a, d) {
  if (!ship || ship.isDestroyed() || !ship.isVisible() || ship.isMinimized()) return;
  a = Math.min(24, Math.max(0, +a || 0)); d = Math.min(1.5, Math.max(0, +d || 0));
  if (a < 1 || d <= 0) return;
  const now = Date.now();
  if (shakeJob) {
    const left = shakeJob.a * (1 - Math.min(1, (now - shakeJob.t0) / shakeJob.ms)) ** 2;
    if (a <= left) return;
    clearInterval(shakeJob.timer);
  }
  const base = shakeJob ? shakeJob.base : ship.getPosition();
  const job = shakeJob = { a, ms: d * 1000, t0: now, base, last: base };
  job.timer = setInterval(() => {
    if (!ship || ship.isDestroyed()) { clearInterval(job.timer); shakeJob = null; return; }
    const cur = ship.getPosition();
    // déplacée par quelqu'un d'autre (tolérance : arrondis de la mise à l'échelle) : on abandonne
    if (Math.abs(cur[0] - job.last[0]) > 2 || Math.abs(cur[1] - job.last[1]) > 2) return stopShake(false);
    const k = (Date.now() - job.t0) / job.ms;
    if (k >= 1) return stopShake(true);
    const amp = job.a * (1 - k) ** 2;
    const x = Math.round(base[0] + (Math.random() * 2 - 1) * amp), y = Math.round(base[1] + (Math.random() * 2 - 1) * amp * 0.7);
    ship.setPosition(x, y); job.last = [x, y];
  }, 16);
}

ipcMain.on('vd', (e, ch, data) => {
  // survol d'un objet du calque : il capte alors la souris pour qu'on puisse cliquer dessus
  const ov = liveOverlays().find(w => w.webContents === e.sender);
  if (ov) {
    if (ch === 'mouse') ov.setIgnoreMouseEvents(!data, { forward: true });
    if (ch === 'rects') sendRects(true);   // le calque vient de démarrer
    return;
  }
  // poignées de redimensionnement dessinées par le jeu (vaisseau et caméras)
  if (ch === 'resize' && data) {
    const w = BrowserWindow.fromWebContents(e.sender);
    if (!w || (w !== ship && !views.has(w)) || ![data.w, data.h].every(Number.isFinite)) return;
    w.setSize(Math.max(200, Math.round(data.w)), Math.max(120, Math.round(data.h)));
    if (data.done) { toDesk(w); saveLayout(); }
    return;
  }
  if (!ship || ship.isDestroyed() || e.sender !== ship.webContents) return;   // seule la fenêtre du vaisseau commande le reste
  if (ch === 'overlay') { overlayOn = !!data; syncOverlays(); }
  if (ch === 'shake' && data) shakeShip(data.a, data.d);
  if (ch === 'clear') {
    savePrefs({ ...loadPrefs(), clear: !!data });
    try { fs.writeFileSync(LAYOUT(), JSON.stringify(layoutNow())); } catch {}
    app.relaunch(); app.exit(0);
  }
});

function newView() {
  const b = ship.getBounds(), wa = screen.getDisplayMatching(b).workArea;
  const width = 360, height = 240;
  // à gauche de la fenêtre du vaisseau, ou en dessous si ça déborde
  let x = b.x - width - 16, y = b.y;
  if (x < wa.x) { x = b.x; y = b.y + b.height + 16; }
  makeWindow('view', { x, y, width, height });
  saveLayout();
}
// fenêtre « Plan du vaisseau » : une seule, à gauche de la fenêtre du vaisseau
function openPlan(bounds) {
  if (plan && !plan.isDestroyed()) { plan.showInactive(); toDesk(plan); return; }
  const b = ship.getBounds(), wa = screen.getDisplayMatching(b).workArea;
  const width = 900, height = 470;
  makeWindow('plan', bounds || { x: Math.max(wa.x, b.x - width - 16), y: b.y, width, height });
  saveLayout();
}
function resetLayout() {
  ship.setBounds(defaults().ship);
  [...views].forEach(w => w.close());
  if (plan && !plan.isDestroyed()) plan.close();
  saveLayout();
}

// ---------- Zone de notification ----------
function icon() {
  const s = 16, buf = Buffer.alloc(s * s * 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const i = (y * s + x) * 4, edge = x < 2 || y < 2 || x > 13 || y > 13, core = x > 5 && x < 10 && y > 5 && y < 10;
    buf[i] = core ? 0xff : 0x88; buf[i + 1] = edge || core ? 0xff : 0x10; buf[i + 2] = edge || core ? 0xee : 0x10; buf[i + 3] = 0xff;
  }
  return nativeImage.createFromBitmap(buf, { width: s, height: s });
}

// ---------- Préférences : lancement avec Windows ----------
function loadPrefs() { try { return JSON.parse(fs.readFileSync(PREFS(), 'utf8')); } catch { return {}; } }
function savePrefs(p) { try { fs.writeFileSync(PREFS(), JSON.stringify(p)); } catch {} }
const autoStartSupported = () => app.isPackaged && process.platform === 'win32';
function setAutoStart(on) { if (autoStartSupported()) app.setLoginItemSettings({ openAtLogin: on }); }
const autoStartOn = () => autoStartSupported() && app.getLoginItemSettings().openAtLogin;

function buildTrayMenu() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Plan du vaisseau', click: () => openPlan() },
    { label: 'Nouvelle caméra', click: newView },
    { label: 'Réinitialiser les fenêtres', click: resetLayout },
    { type: 'separator' },
    { label: 'Lancer avec Windows', type: 'checkbox', checked: autoStartOn(), enabled: autoStartSupported(),
      click: m => { setAutoStart(m.checked); buildTrayMenu(); } },
    { type: 'separator' },
    { label: 'Quitter', click: () => app.quit() },
  ]));
}

app.whenReady().then(() => {
  // premier lancement de la version installée : le jeu démarre avec Windows (désactivable dans l'icône)
  const prefs = loadPrefs();
  CLEAR = !!prefs.clear;
  if (!prefs.autoStartAsked && autoStartSupported()) { setAutoStart(true); savePrefs({ ...prefs, autoStartAsked: true }); }

  const L = loadLayout();
  ship = makeWindow('ship', L.ship);
  for (const b of L.views || []) makeWindow('view', b);
  if (L.plan) openPlan(L.plan);

  tray = new Tray(icon());
  tray.setToolTip('VOID//DRIFT');
  buildTrayMenu();
  tray.on('click', () => allWindows().forEach(w => { w.showInactive(); toDesk(w); }));

  // longue durée : écrans branchés/débranchés, sortie de veille, redémarrage de l'Explorateur
  screen.on('display-removed', () => { rescueWindows(); syncOverlays(); syncBacks(); });
  screen.on('display-added', () => { syncOverlays(); syncBacks(); });
  screen.on('display-metrics-changed', () => { rescueWindows(); syncOverlays(); syncBacks(); });
  syncBacks();
  setInterval(() => sendRects(false), 50);
  powerMonitor.on('resume', () => setTimeout(() => { rescueWindows(); allWindows().forEach(toDesk); }, 2000));
  setInterval(() => allWindows().forEach(toDesk), 5000);

  // test de bout en bout : VD_MAINJS=<fichier> est un scénario exécuté dans ce processus (voir desktop/test/)
  if (process.env.VD_MAINJS) setTimeout(() => {
    try { require(path.resolve(process.env.VD_MAINJS))({ app, screen, BrowserWindow, ship: () => ship, plan: () => plan, views, overlays, backs }); }
    catch (e) { console.error('Scénario :', e); app.quit(); }
  }, 1000);
  // débogage : VD_EVAL=<js> exécuté dans la fenêtre du vaisseau, puis VD_SHOT=<dossier> capture chaque fenêtre
  if (process.env.VD_SHOT) setTimeout(async () => {
    if (process.env.VD_EVAL) console.log('EVAL', await ship.webContents.executeJavaScript(process.env.VD_EVAL));
    await new Promise(r => setTimeout(r, +(process.env.VD_WAIT || 0)));
    if (process.env.VD_EVAL2) console.log('EVAL2', await ship.webContents.executeJavaScript(process.env.VD_EVAL2));
    const all = [ship, ...(plan ? [plan] : []), ...views, ...liveOverlays(), ...[...backs.values()].filter(w => !w.isDestroyed())];
    for (const [i, w] of all.entries()) {
      const img = await w.webContents.capturePage();
      fs.writeFileSync(path.join(process.env.VD_SHOT, `win${i}.png`), img.toPNG());
      console.log('SHOT', i, JSON.stringify(w.getBounds()));
    }
    if (process.env.VD_QUIT) app.quit();
  }, 5000);
});
app.on('window-all-closed', () => app.quit());
