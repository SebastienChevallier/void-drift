// Scénario de test de bout en bout, exécuté dans le processus principal (VD_MAINJS).
// Il pilote le jeu comme un joueur (fenêtres déplacées, clics simulés) et capture l'écran entier,
// icônes du bureau comprises, avec desktopCapturer. Sorties dans VD_OUT : captures PNG et log.txt.
// VD_SCENE = 'space' (fond espace, par défaut) ou 'clear' (fond transparent).
const { desktopCapturer } = require('electron');
const fs = require('fs'), path = require('path');

module.exports = async ctx => {
  const { app, screen } = ctx;
  const out = process.env.VD_OUT || '.', scene = process.env.VD_SCENE || 'space';
  fs.mkdirSync(out, { recursive: true });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const log = (...a) => { const l = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); console.log('TEST', l); fs.appendFileSync(path.join(out, `log-${scene}.txt`), l + '\n'); };
  let n = 0;
  // boîte « System Properties » du runner Windows, posée au milieu de l'écran : masquée avant chaque capture
  let hidePopups = () => {};
  if (process.platform === 'win32') try {
    const u = require('koffi').load('user32.dll');
    const FindWindowW = u.func('intptr __stdcall FindWindowW(str16 cls, str16 name)');
    const ShowWindow = u.func('bool __stdcall ShowWindow(intptr h, int cmd)');
    hidePopups = () => { for (let i = 0; i < 4; i++) { const h = FindWindowW(null, 'System Properties'); if (!h) break; ShowWindow(h, 0); } };
  } catch (e) { console.log('TEST masquage des boîtes impossible', e.message); }
  const shot = async name => {
    hidePopups(); await new Promise(r => setTimeout(r, 120));
    const d = screen.getPrimaryDisplay();
    const src = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) } });
    const f = `${scene}-${String(++n).padStart(2, '0')}-${name}.png`;
    fs.writeFileSync(path.join(out, f), src[0].thumbnail.toPNG()); log('capture', f);
  };
  const ship = ctx.ship(), js = c => ship.webContents.executeJavaScript(c);
  const state = () => js(`JSON.stringify({ yaw: +(shipYaw * 57.3).toFixed(0), enemies: enemies.map(e => e.type + (e.far ? '(loin)' : '')), wreck: !!wreck, hull: Math.round(S.hull), ovWanted, clear: isClear() })`);
  try {
    const d = screen.getPrimaryDisplay();
    log('écran', d.size, 'échelle', d.scaleFactor, 'zone', d.workArea);
    await wait(6000);
    log('fonds', [...ctx.backs.values()].map(w => ({ attaché: !!w.attached, visible: w.isVisible() })), 'calques', [...ctx.overlays.values()].map(w => w.getBounds()));
    for (const w of ctx.backs.values()) {
      const vis = await w.webContents.executeJavaScript('document.visibilityState').catch(e => 'erreur ' + e.message);
      const img = await w.webContents.capturePage().catch(() => null);
      let lum = -1;
      if (img && !img.isEmpty()) {
        const b = img.toBitmap(); let n = 0, sum = 0;
        for (let i = 0; i < b.length; i += 4 * 37) { sum += b[i] + b[i + 1] + b[i + 2]; n++; }
        lum = Math.round(sum / n / 3 * 10) / 10;
        fs.writeFileSync(path.join(out, `${scene}-00-page-du-fond.png`), img.toPNG());
      }
      log('page du fond', { visibilité: vis, luminosité: lum });
    }
    log('état', await state());
    await shot('demarrage');

    // pirates et épave qui arrivent de loin sur le bureau
    await js(`saveT = 1e9; S.sector = 3; spawnWave(); wreckT = 0; 'ok'`);
    await wait(2200); log('état', await state()); await shot('pirates-en-approche');
    await wait(1800); await shot('pirates-plus-pres');

    // clic sur un pirate directement sur le bureau, à travers le calque
    // un pirate hors des fenêtres du jeu : un clic sur une fenêtre ne passe pas par le calque
    const rects = () => [ctx.ship(), ctx.plan(), ...ctx.views].filter(w => w && !w.isDestroyed() && w.isVisible()).map(w => w.getBounds());
    const where = async () => JSON.parse(await js(`(() => { const R = ${JSON.stringify(rects())}, m = 25;
      const pts = enemies.map(e => { const q = project([e.x, e.y, e.z]); return [camX + q[0], camY + q[1]]; });
      const ok = p => !R.some(r => p[0] > r.x - m && p[0] < r.x + r.width + m && p[1] > r.y - m && p[1] < r.y + r.height + m);
      return JSON.stringify(pts.find(ok) || pts[0] || null); })()`));
    const ov = [...ctx.overlays.values()][0];
    let tgt = await where();
    if (tgt && ov) {
      const b = ov.getBounds();
      ov.webContents.sendInputEvent({ type: 'mouseMove', x: Math.round(tgt[0] - b.x), y: Math.round(tgt[1] - b.y) }); await wait(300);
      tgt = await where();   // le pirate a avancé pendant le survol
      const x = Math.round(tgt[0] - b.x), y = Math.round(tgt[1] - b.y);
      const before = await js('bullets.filter(b => b.f).length');
      ov.webContents.sendInputEvent({ type: 'mouseMove', x, y });
      ov.webContents.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
      ov.webContents.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 }); await wait(150);
      log('clic sur un pirate du calque', { x: tgt[0], y: tgt[1], tirsAvant: before, tirsApres: await js('bullets.filter(b => b.f).length'), recharge: await js('+manualCd.toFixed(2)') });
    }
    await wait(5000); await shot('combat');

    // cap : la fenêtre est déplacée vers la gauche, puis vers le bas
    const p0 = ship.getPosition();
    for (let k = 1; k <= 20; k++) { ship.setPosition(p0[0] - k * 15, p0[1]); await wait(30); }
    await wait(250); log('après déplacement à gauche', await state()); await shot('cap-gauche');
    const p1 = ship.getPosition();
    for (let k = 1; k <= 16; k++) { ship.setPosition(p1[0], p1[1] + k * 15); await wait(30); }
    await wait(250); log('après déplacement vers le bas', await state()); await shot('cap-bas');
    await wait(6000); log('après 6 s immobile', await state()); await shot('cap-repos');

    // secousse
    const base = ship.getPosition(), pos = [];
    await js(`shakeWin(16, 0.8)`);
    for (let k = 0; k < 6; k++) { await wait(60); pos.push(ship.getPosition()); }
    await shot('secousse');
    await wait(1500);
    log('secousse', { base, pendant: pos, apres: ship.getPosition(), revenue: String(ship.getPosition()) === String(base) });

    // redimensionnement par la poignée du coin, avec de vrais événements souris
    const b0 = ship.getBounds(), [cw, ch] = ship.getContentSize();
    const gx = cw - 6, gy = ch - 6, cb = ship.getContentBounds();
    // position à l'écran (globalX/Y) comme une vraie souris : la poignée s'en sert pour mesurer le geste
    const ev = (type, x, y, extra = {}) => ship.webContents.sendInputEvent({ type, x, y, globalX: cb.x + x, globalY: cb.y + y, ...extra });
    ev('mouseMove', gx, gy);
    ev('mouseDown', gx, gy, { button: 'left', clickCount: 1 });
    for (let k = 1; k <= 10; k++) { ev('mouseMove', gx + k * 12, gy + k * 8, { button: 'left', modifiers: ['leftButtonDown'] }); await wait(40); }
    ev('mouseUp', gx + 120, gy + 80, { button: 'left', clickCount: 1 });
    await wait(800);
    log('redimensionnement', { avant: b0, apres: ship.getBounds() });
    await shot('redimensionnee');
  } catch (e) { log('ERREUR', e.stack || String(e)); }
  await wait(300);
  app.quit();
};
