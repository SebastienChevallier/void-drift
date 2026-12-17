// Scénario de test de bout en bout, exécuté dans le processus principal (VD_MAINJS).
// Il pilote le jeu comme un joueur (fenêtres déplacées, clics simulés) et capture l'écran entier,
// calque et fausses fenêtres compris, avec desktopCapturer. Sorties dans VD_OUT : captures PNG et log.txt.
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
    log('calques', [...ctx.overlays.values()].map(w => w.getBounds()));
    log('état', await state());
    await shot('demarrage');

    // pirates et épave qui arrivent de loin sur le bureau
    await js(`saveT = 1e9; S.sector = 3; spawnWave(); wreckT = 0; 'ok'`);
    await wait(2200); log('état', await state()); await shot('pirates-en-approche');
    { const ov0 = [...ctx.overlays.values()][0]; if (ov0) log('fausses fenêtres', await ov0.webContents.executeJavaScript('JSON.stringify([...fwins].map(([id, f]) => [id, f.title, f.r]))')); }
    await wait(1800); await shot('pirates-plus-pres');

    // clic au centre de la fausse fenêtre d'un pirate, sur le calque : la fenêtre du vaisseau tire dessus
    const ov = [...ctx.overlays.values()][0];
    if (ov) {
      const oj = c => ov.webContents.executeJavaScript(c);
      // position lue et clic envoyé aussitôt : le pirate avance pendant les allers-retours
      const tgt = JSON.parse(await oj(`(() => { const f = [...fwins].find(([id, f]) => id[0] === 'e' && f.k >= 1 && !f.closing); if (!f) return 'null';
        const e = enemies.find(x => 'e' + x.id === f[0]), q = project([e.x, e.y, e.z]); return JSON.stringify([f[0], Math.round(q[0]), Math.round(q[1])]); })()`));
      if (tgt) {
        const before = await js('bullets.filter(b => b.f).length'), [id, x, y] = tgt;
        ov.webContents.sendInputEvent({ type: 'mouseMove', x, y });
        ov.webContents.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
        ov.webContents.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 }); await wait(150);
        log('clic dans la fausse fenêtre d\'un pirate', { id, x, y, tirsAvant: before, tirsApres: await js('bullets.filter(b => b.f).length'), recharge: await js('+manualCd.toFixed(2)'), capte: await oj('ovHover') });
      } else log('aucune fausse fenêtre de pirate ouverte');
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
