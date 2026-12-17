// VOID//DRIFT - le bureau est l'espace de jeu, chaque fenêtre est une caméra.
// - Fenêtre « vaisseau » : fait tourner la partie ; la déplacer déplace le vaisseau.
// - Fenêtres « caméra » : d'autres vues sur le même espace (icône de la zone de notification
//   ou onglet NAV > Nouvelle caméra).
// - Fenêtres « objet » : hors des fenêtres du jeu, le bureau reste vide. Chaque pirate, visiteur, astéroïde ou épave
//   a sa propre petite fenêtre, ouverte à son apparition, qui le suit et se ferme à sa disparition.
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
// fenêtres des objets : id de l'objet -> { w, o (cible), k (ouverture 0..1), closing }
const ents = new Map();
const entPool = [];   // fenêtres d'objet déjà chargées, cachées, prêtes à servir
let quitting = false;
app.on('before-quit', () => { quitting = true; });
let CLEAR = false;   // fond transparent : lu dans les préférences au démarrage

// Dossier de données fixe (sauvegarde, disposition), identique en développement et une fois installé.
app.setPath('userData', path.join(app.getPath('appData'), 'void-drift'));

// Une seule partie à la fois : un second lancement ramène simplement les fenêtres existantes.
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }
app.on('second-instance', () => allWindows().forEach(w => { w.showInactive(); toDesk(w); }));
const allWindows = () => [ship, plan, ...views].filter(w => w && !w.isDestroyed());
const entWins = () => [...ents.values()].map(e => e.w).filter(w => !w.isDestroyed());

// La partie continue même quand une application recouvre entièrement la fenêtre.
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// ---------- Niveau bureau (API Windows via koffi) ----------
let toDesk = () => {};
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
    // chaque fenêtre passe juste au-dessus du fond d'écran (la dernière replacée est la plus basse) ;
    // ordre final, de haut en bas : vaisseau, caméras, objets, plan (les objets ne se cachent pas sous le plan)
    const under = o => { if (o && !o.isDestroyed() && o.isVisible()) rawDesk(o); };
    toDesk = w => {
      if (!w || w.isDestroyed()) return;
      rawDesk(w);
      if (w === ship) views.forEach(under);
      if (!w.isEnt) entWins().forEach(under);
      if (w !== plan) under(plan);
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
// ---------- Fenêtres des objets ----------
// La fenêtre du vaisseau envoie (canal 'ents', 30 fois/s) la liste des objets avec leur position sur le bureau.
// Chaque fenêtre d'objet est une caméra comme les autres (?view=1&ent=1) : centrée sur son objet, elle montre
// le même espace, donc aussi le fond et les tirs qui la traversent. Pas de fenêtre pour un objet déjà visible
// dans la fenêtre du vaisseau ou une caméra, ni hors des écrans.
const ENTMAX = 14, POOL = 3, OPEN_S = 0.18;
function makeEntWin() {
  const w = new BrowserWindow({
    width: 160, height: 120, frame: false, resizable: false, movable: false, skipTaskbar: true, focusable: false,
    maximizable: false, minimizable: false, fullscreenable: false, show: false, hasShadow: false,
    transparent: CLEAR, backgroundColor: CLEAR ? '#00000000' : '#000000', title: 'VOID//DRIFT · objet',
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  w.isEnt = true;
  w.loadFile(GAME, { query: CLEAR ? { view: '1', ent: '1', clear: '1' } : { view: '1', ent: '1' } });
  w.webContents.on('render-process-gone', () => { if (!w.isDestroyed()) setTimeout(() => w.reload(), 1000); });
  w.on('closed', () => {
    const i = entPool.indexOf(w); if (i >= 0) entPool.splice(i, 1);
    for (const [k, e] of ents) if (e.w === w) ents.delete(k);
  });
  return w;
}
function refillPool() {
  if (quitting) return;
  while (entPool.length < POOL) entPool.push(makeEntWin());
}
// rectangle complet d'une fenêtre d'objet (titre compris), centré sur l'objet
const entFull = o => ({ x: Math.round(o.x - o.w / 2), y: Math.round(o.y - o.h / 2 - BAR), width: o.w, height: o.h + BAR });
function syncEnts(list) {
  if (!Array.isArray(list)) return;
  const R = [ship, ...views].filter(w => w && !w.isDestroyed() && w.isVisible() && !w.isMinimized())
    .map(w => w === ship && shakeJob ? { ...w.getBounds(), x: shakeJob.base[0], y: shakeJob.base[1] } : w.getBounds());
  const ds = screen.getAllDisplays().map(d => d.bounds);
  const want = new Map();
  for (const o of list.slice().sort((a, b) => a.pri - b.pri)) {
    if (want.size >= ENTMAX) break;
    if (![o.x, o.y, o.w, o.h].every(Number.isFinite) || typeof o.id !== 'string') continue;
    o.w = Math.max(60, Math.min(420, o.w)); o.h = Math.max(40, Math.min(420, o.h));
    // marge : une fenêtre ouverte ne se referme qu'une fois l'objet bien entré dans une fenêtre du jeu
    const e = ents.get(o.id), m = e && !e.closing ? -24 : 0;
    if (R.some(r => o.x > r.x - m && o.x < r.x + r.width + m && o.y > r.y - m && o.y < r.y + r.height + m)) continue;
    if (!ds.some(r => o.x >= r.x && o.x < r.x + r.width && o.y >= r.y && o.y < r.y + r.height)) continue;
    want.set(o.id, o);
  }
  for (const [id, e] of ents) if (!want.has(id)) e.closing = true;
  for (const [id, o] of want) {
    let e = ents.get(id);
    if (!e) {
      const w = entPool.shift() || makeEntWin();
      e = { w, o, k: 0, closing: false, cur: entFull(o), title: '' };
      ents.set(id, e);
      setTimeout(refillPool, 400);
    }
    e.o = o; e.closing = false;
    if (e.title !== o.title + o.col && !e.w.isDestroyed()) { e.title = o.title + o.col; e.w.webContents.send('vd', 'title', { t: o.title, col: o.col }); }
  }
  if (!entTimer && ents.size) { entLast = Date.now(); entTimer = setInterval(animEnts, 16); }
}
// ouverture (la fenêtre s'élargit puis se déplie), suivi de l'objet, fermeture (l'inverse)
let entTimer = 0, entLast = 0;
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3;
function animEnts() {
  const now = Date.now(), dt = Math.min(0.1, (now - entLast) / 1000); entLast = now;
  for (const [id, e] of ents) {
    const w = e.w;
    if (w.isDestroyed()) { ents.delete(id); continue; }
    e.k = Math.max(0, Math.min(1, e.k + (e.closing ? -dt : dt) / OPEN_S));
    if (e.closing && e.k <= 0) {
      ents.delete(id);
      if (entPool.length < POOL) { w.hide(); entPool.push(w); } else w.destroy();
      continue;
    }
    // suivi lissé : les positions arrivent 30 fois/s, la fenêtre bouge à chaque image
    const f = entFull(e.o), c = e.cur, a = Math.min(1, dt * 18);
    for (const k of ['x', 'y', 'width', 'height']) c[k] += (f[k] - c[k]) * a;
    const kw = ease(e.k * 2), kh = ease(e.k * 2 - 0.6);   // d'abord une ligne qui s'élargit, puis la hauteur
    const width = Math.max(24, Math.round(c.width * kw)), height = e.k < 0.3 ? 3 : Math.round(BAR + (c.height - BAR) * kh);
    const b = { x: Math.round(c.x + (c.width - width) / 2), y: Math.round(c.y + (c.height - height) / 2), width, height };
    const o = e.last;
    if (!o || o.x !== b.x || o.y !== b.y || o.width !== b.width || o.height !== b.height) { w.setBounds(b); e.last = b; }
    if (!w.isVisible() && w.webContents && !w.webContents.isLoading()) { w.showInactive(); toDesk(w); }
  }
  if (!ents.size) { clearInterval(entTimer); entTimer = 0; }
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
  const job = shakeJob = { a, ms: d * 1000, t0: now, base, last: base, prev: base };
  job.timer = setInterval(() => {
    if (!ship || ship.isDestroyed()) { clearInterval(job.timer); shakeJob = null; return; }
    const cur = ship.getPosition();
    // déplacée par quelqu'un d'autre (tolérance : arrondis de la mise à l'échelle, et position précédente
    // encore renvoyée quand le système de fenêtres n'a pas fini d'appliquer la dernière) : on abandonne
    const off = p => Math.abs(cur[0] - p[0]) > 2 || Math.abs(cur[1] - p[1]) > 2;
    if (off(job.last) && off(job.prev)) return stopShake(false);
    const k = (Date.now() - job.t0) / job.ms;
    if (k >= 1) return stopShake(true);
    const amp = job.a * (1 - k) ** 2;
    const x = Math.round(base[0] + (Math.random() * 2 - 1) * amp), y = Math.round(base[1] + (Math.random() * 2 - 1) * amp * 0.7);
    ship.setPosition(x, y); job.prev = job.last; job.last = [x, y];
  }, 16);
}

ipcMain.on('vd', (e, ch, data) => {
  // poignées de redimensionnement dessinées par le jeu (vaisseau et caméras)
  if (ch === 'resize' && data) {
    const w = BrowserWindow.fromWebContents(e.sender);
    if (!w || (w !== ship && !views.has(w)) || ![data.w, data.h].every(Number.isFinite)) return;
    w.setSize(Math.max(200, Math.round(data.w)), Math.max(120, Math.round(data.h)));
    if (data.done) { toDesk(w); saveLayout(); }
    return;
  }
  if (!ship || ship.isDestroyed() || e.sender !== ship.webContents) return;   // seule la fenêtre du vaisseau commande le reste
  if (ch === 'ents') syncEnts(data);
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
  screen.on('display-removed', rescueWindows);
  screen.on('display-metrics-changed', rescueWindows);
  setTimeout(refillPool, 3000);
  powerMonitor.on('resume', () => setTimeout(() => { rescueWindows(); allWindows().forEach(toDesk); }, 2000));
  setInterval(() => allWindows().forEach(toDesk), 5000);

  // test de bout en bout : VD_MAINJS=<fichier> est un scénario exécuté dans ce processus (voir desktop/test/)
  if (process.env.VD_MAINJS) setTimeout(() => {
    try { require(path.resolve(process.env.VD_MAINJS))({ app, screen, BrowserWindow, ship: () => ship, plan: () => plan, views, ents, entPool }); }
    catch (e) { console.error('Scénario :', e); app.quit(); }
  }, 1000);
  // débogage : VD_EVAL=<js> exécuté dans la fenêtre du vaisseau, puis VD_SHOT=<dossier> capture chaque fenêtre
  if (process.env.VD_SHOT) setTimeout(async () => {
    if (process.env.VD_EVAL) console.log('EVAL', await ship.webContents.executeJavaScript(process.env.VD_EVAL));
    await new Promise(r => setTimeout(r, +(process.env.VD_WAIT || 0)));
    if (process.env.VD_EVAL2) console.log('EVAL2', await ship.webContents.executeJavaScript(process.env.VD_EVAL2));
    const all = [ship, ...(plan ? [plan] : []), ...views, ...entWins()];
    for (const [i, w] of all.entries()) {
      const img = await w.webContents.capturePage();
      fs.writeFileSync(path.join(process.env.VD_SHOT, `win${i}.png`), img.toPNG());
      console.log('SHOT', i, JSON.stringify(w.getBounds()));
    }
    if (process.env.VD_QUIT) app.quit();
  }, 5000);
});
app.on('window-all-closed', () => app.quit());
