# Architecture

## Vue d'ensemble

Tout le jeu tient dans **`void-drift.html`**, sans dépendance ni étape de build. La même page joue trois rôles selon son URL :

| Rôle | URL | Fait tourner |
|---|---|---|
| `ship` | `void-drift.html` | la simulation, la sauvegarde, l'interface à onglets, le rendu 3D |
| `view` | `void-drift.html?view=1` | uniquement le rendu 3D d'une autre zone du bureau |
| `plan` | `void-drift.html?plan=1` | uniquement le schéma ASCII et les panneaux (pas de WebGL) |

`desktop/main.js` crée et gère ces fenêtres avec Electron.

## Le bureau comme monde

- Le monde 3D est projeté en **pixels du bureau**. Pour chaque fenêtre, `camX`/`camY` est la position à l'écran du coin haut-gauche de sa vue, lue via `window.screenX/Y`. `project()`, `unproject()` et la matrice de vue retranchent ce décalage.
- **Redimensionner** change `VW`/`VH`, et donc le champ de vision. Le zoom ne dépend que de la forme du vaisseau.
- Le vaisseau vise le centre de sa fenêtre (`shipTarget()`) et le rejoint en douceur.
- **Cap :** `trackWindow()` mesure la vitesse de la fenêtre du vaisseau sur le bureau ; `steerShip()` en déduit un cap (`shipYaw`), atteint en tournant progressivement, puis le vaisseau revient au cap de repos après `BAL.yawRest` secondes d'immobilité. Tout ce qui est attaché au vaisseau passe par `rotY()` / `sw()` (salles, équipage, moteurs, tourelle, clics). Les salles ont quatre murs séparés et seuls ceux qui tournent le dos à la caméra sont dessinés. L'espace défile à l'opposé du cap (`leftDir`) ; les astéroïdes entrent par le bord amont (`upstream()`).
- **Apparitions lointaines (application de bureau) :** pirates et épaves apparaissent à plusieurs centaines de pixels sur le bureau (`farPoint()`, ramené sur l'écran), puis approchent : les pirates à vitesse constante sans tirer (`e.far`), les épaves en dérivant vers le vaisseau. La tourelle ne vise que ce qui est dans la vue. Des repères clignotent au bord de chaque vue (`edgeMark()`) pour ce qui est hors champ.
- Étoiles (hachage par cases de 32 px) et nébuleuse (tuile raccordable de 512 px) sont calculées à partir des coordonnées du bureau. Elles sont donc identiques dans toutes les fenêtres sans aucune synchronisation.

## Synchronisation entre fenêtres

Les fenêtres partagent un `BroadcastChannel('voiddrift')` :

- **`ship` → toutes :** un instantané à chaque image (`sendSnapshot`) : état `S`, ennemis, tirs, particules, pirates à bord, astéroïdes sans leurs maillages, cible du minage.
- **`view` → `ship` :** les clics, en coordonnées du bureau. La fenêtre du vaisseau les convertit dans son repère et appelle `handleClick`.
- **`plan` → `ship` :** les actions d'interface (`{ act, d }`), exécutées par `doAction`. C'est le même code que pour les menus de la fenêtre du vaisseau.

Seule la fenêtre `ship` modifie l'état et sauvegarde.

### Pont vers le processus principal

`desktop/preload.js` expose `window.vd.send(canal, données)` et `window.vd.on(fonction)`. Le processus principal n'accepte que les messages de la fenêtre du vaisseau, et `mouse` / `rects` des calques :

- **`overlay`** (vaisseau → principal) : calque voulu ou non (FX › Suivi = fenêtres). `main.js` crée alors un **calque** par écran (`?view=1&overlay=1&clear=1`) : fenêtre transparente aux dimensions de l'écran, non focalisable, `setIgnoreMouseEvents(true, { forward: true })`, replacée tout en bas par `toDesk` (juste au-dessus du fond d'écran, sous les fenêtres du jeu). C'est **une seule caméra cachée** : elle reçoit les instantanés et dessine les objets libres (astéroïdes, épave, pirates, visiteur, tirs, particules), jamais le vaisseau, mais ne les montre qu'à l'intérieur de **fausses fenêtres**, des masques de visibilité.
- **`rects`** (principal → calque, toutes les 50 ms si ça change, toutes les secondes de toute façon, et à la demande au démarrage) : rectangles des fenêtres du jeu. La passe des glyphes y écrit une couleur nulle (`uMask`), pour ne rien dessiner en double sous une fenêtre transparente.
- **`mouse`** (calque → principal) : la souris est-elle dans une fausse fenêtre ? Le calque capte alors les clics (transmis au vaisseau comme ceux d'une caméra), sinon ils passent au bureau.
- **`shake`** (vaisseau → principal) : secousse `{ a, d }` ; la fenêtre est déplacée autour de sa position toutes les 16 ms puis remise en place.
- **Fausses fenêtres** (`fwins`, `fwinUpdate`) : une par objet non camouflé dont le centre est hors des fenêtres du jeu (marge de 24 px pour refermer, contre le clignotement), 24 au plus par priorité (boss et visiteur, pirates, mines et épave, astéroïdes). Ouverture et fermeture en 0,18 s : une ligne de 3 px qui s'élargit, puis se déplie. Une fenêtre se referme sur place quand son objet disparaît. Le shader des glyphes reçoit leurs rectangles (`uWin`, `uWinN` ; `-1` hors calque) et écrit une couleur nulle partout ailleurs. Les cadres et les titres sont dessinés sur un canvas 2D (`#fwc`, `fwinDraw`), du dessous vers le dessus : chaque fenêtre efface d'abord sa zone, donc un titre ne passe jamais sur une fenêtre placée au-dessus. Le calque est toujours une fenêtre transparente : avec le fond « espace », il peint le ciel dans ses fausses fenêtres (`isClear()` y suit `S.fx.fond`). Il est dessiné à 30 images/s (cadres et scène ensemble), et plus du tout quand aucune fausse fenêtre n'est ouverte.
- Il n'y a plus de fond plein écran : hors des fenêtres du jeu et des fausses fenêtres, le bureau reste visible.
- **`resize`** (vaisseau ou caméra → principal) : poignées dessinées par la page (bord droit, bord bas, coin), qui envoient la taille voulue ; `setSize` puis sauvegarde de la disposition.
- **`clear`** : fond transparent activé ou non. `main.js` l'enregistre dans `prefs.json` et relance le jeu, car une fenêtre Electron ne peut pas devenir transparente après sa création. Les fenêtres transparentes reçoivent `?clear=1`.

### Fond transparent

Avec `uClear`, le shader n'échantillonne plus le ciel ni les astres. La passe des glyphes écrit une couleur à alpha prémultiplié : alpha selon la luminosité, et au moins 0,6 dans toute case qui contient un glyphe, pour rester lisible sur un fond d'écran clair.

## Rendu

1. **Fond** : la nébuleuse (tuile de 512 px envoyée une fois au GPU, en texture répétée) et les étoiles (une au plus par case de 32 px, tirée par un hachage entier, donc identique sur tous les GPU) sont calculées dans le shader, en coordonnées du bureau (`uCam`). Le canvas 2D de fond ne contient plus que les astres du décor ; il n'est redessiné et renvoyé au GPU que si la vue, la scène ou le réglage de décor changent.
2. **Scène 3D** (WebGL2, hors écran avec tampon de profondeur et stencil) : maillages construits à la main (`box`, `cylX`, `cylY`, `ell`, `beam`, `extrude` avec earcut). Caméra orthographique d'épaule (`YAW`, `PITCH`). Les modèles ennemis sont dans l'objet `M` : `enemy` (coque commune, teintée selon `ETYPE[t].tint`), `boss`, `intercepteur`, `porte`, `drone`, `croiseur`, `brulot`, `ork`, `furtif`, `biovaisseau`, `guepe`, `sangsue`, `poseur`, `mine`, `lancier`, `fregate`. Champs de `ETYPE` qui pilotent les comportements : `ram`/`boom` (fonce et explose : brûlot, mine), `swarm` (essaim), `far` (reste en haut), `spd`/`pow` (vitesse et puissance du tir, transmise à `hitShip`), `shield` (charges de bouclier `e.sh`, recharge `e.shT`). Boss : `ETYPE[t].boss` (`isBoss`), choisis par `bossKind()` dans `BOSSES` (amiral, ruchemere, forteresse, cathedrale, leviathan) ; `board` = abordage à mi-vie, `spin` = rotation propre, `regen` rapporté à `e.max`. Lisibilité : `drawEnemy` dessine à l'échelle `ESC` (1,6, via le 8e argument de `draw` et `modelM`) avec une émission `EEM` ; `eHit` et `eEng` intègrent `ESC`. `viewTags()` pose les étiquettes DOM (`.otag.vtag`) dans le vaisseau et les caméras, selon `S.fx.tags`. La sangsue a sa branche dédiée (`e.latched`, `e.drained`), le poseur sème des mines comme le porte-drones ses drones. `eTint(e)` gère l'éclair d'impact et le camouflage (`e.cloak`). Comportements dans la boucle des pirates : `brulot` fonce et appelle `hitShip` ; `ETYPE[t].burst` = tirs par rafale ; `ETYPE[t].regen` = régénération. Les **visiteurs** des rencontres sont dans `VMOD` (géométrie agrandie ×1,7 par `vsc`). `VISIT` associe un événement à un modèle. `updateVisitor` les fait entrer, se placer et repartir selon `S.event`, et `drawVisitor` les dessine. `visitor` est envoyé dans les instantanés aux autres fenêtres ; il est cliquable par `pick` (ouvre NAV). Le choix passe par `eMesh(e)` (clé `ETYPE[t].mesh`) et le rayon d'impact par `eHit(e)` (`ETYPE[t].hit`), qui sert aussi aux zones de clic et de survol. `ETYPE[t].eng` place la lueur des réacteurs.
   - **Salles encastrées :** le plan d'ouverture écrit le stencil. L'intérieur, puis l'équipage, sont dessinés sans test de profondeur, du plus loin au plus proche, puis viennent les liserés dorés.
3. **Effets** (canvas 2D, à mi-résolution comme le fond, renvoyé à chaque image avec `texSubImage2D`) : flammes des moteurs, bouclier, feux, brèches, lasers, tirs, particules.
   - **Décor spatial** (`genScene`, `drawSceneBg`, `drawSceneFx`) : la scène du secteur est générée au saut à partir d'une graine et stockée dans `S.scene`. Les astres ont des positions en pixels du bureau, donc toutes les fenêtres les voient au même endroit. Les planètes sont calculées pixel par pixel (normale de sphère, éclairage diffus, bruit fractal 3D pour les bandes, continents, glace ou fissures de lave, halo d'atmosphère, anneaux) à mi-résolution, une fois par fenêtre, puis mises en cache. Le disque d'accrétion, le pulsar et la comète passent par la couche d'effets (additive) ; la comète et le pulsar sont animés par `Date.now()`, une horloge commune à toutes les fenêtres.
4. **Matériau ASCII** (rendu par défaut, FX › Rendu › matériau) : les modèles dessinent eux-mêmes leurs glyphes dans le programme 3D (`P3`), au lieu d'être filtrés après coup.
   - **Deux styles (FX › Glyphes), retenus après comparaison de captures** (variantes réglées par `MATV` / `MAT_RELIEF`, uniformes `uStyle`, `uFill`, `uOut`, `uLk`, `uMix`, etc.) :
     - **classiques** (par défaut, le rendu d'origine) : grille de cases de l'écran. Le glyphe est choisi d'après l'éclairage du fragment extrapolé au centre de sa case, avec les silhouettes orientées, les joints de plaques et les jeux `mhull`, `mrock`, `mglow`, `mfire`. Pas de contour. Les effets d'origine reviennent aussi : traînées des réacteurs, lueurs d'incendie et des pirates, tirs et laser de minage en 2D (passés au filtre). Le feu en particules, les panaches et les tirs en glyphes 3D (`fx3D()`) ne servent qu'aux autres styles. Les sauvegardes sont remises sur ce style (`S.fx.gv`).
     - **semés** : sur la coque, les glyphes ne forment plus de rangées. Chaque case de surface (plus petite qu'une case de texte, `uCellK` 0,65) porte un glyphe placé au hasard dans la case (`uJit` 0,9). Il est agrandi (`uGS` 1,3) et peut déborder sur les voisins, dont les 3×3 cases sont évaluées (`scatter`). Le caractère vient de ` .,:;ox%#@`, tramé selon l'éclairage de la face. On obtient une texture serrée, sans motif de grille, où le pont clair et les flancs sombres restent distincts.
     - **alignés** (ancien défaut) : chaque glyphe est droit à l'écran mais ancré au centre de sa case de surface (décalage écran = J⁻¹ · décalage surface). Les cases ont toutes la même taille. Le caractère est choisi d'après l'éclairage de la face, pas sa luminance : la coque sombre garde des caractères lisibles, et chaque orientation de face a le sien (pont `+`, flancs `-` `=`, ombre `:`). Le fond de la face est plus plein.
     - **en relief** : glyphes posés sur les faces (perspective dans les trois axes), tailles mélangées, tôles `[=====]`.
     - **Contour géométrique** dans les deux styles : chaque modèle est dessiné une 2ᵉ fois, gonflé de 1,5 px le long de sa normale à l'écran et repoussé en profondeur (`uOut`). Il trace la silhouette et les bords où une pièce passe devant une autre. C'est ce qui rend les formes lisibles.
   - **Glyphes posés sur la surface, pas sur une grille d'écran.** Repère de surface : la position du fragment, en repère du modèle, est projetée sur le plan de l'axe dominant de sa normale (sans effet miroir). Les caractères suivent donc chaque face. Ils tournent, s'inclinent et se raccourcissent avec le modèle dans les trois axes.
   - **Niveau de détail sans limite.** La hauteur d'une case, en unités du modèle, est une puissance de 2 choisie pour donner à peu près une case de texte à l'écran (`dFdx`/`dFdy` des coordonnées de surface). Quand on zoome, des glyphes plus petits apparaissent sur le modèle, avec un fondu entre deux niveaux (`layer(h)` est évaluée deux fois).
   - **Tailles mélangées.** Des cases fusionnent par 2×2 (gros glyphes) ou se divisent en 4 (petits). La division est plus fréquente là où l'éclairage varie vite. Chaque glyphe a aussi sa propre échelle (un peu plus grande que sa case, pour un texte serré ; les faces sombres gardent au moins `:` et une luminosité minimale), et la roche une rotation libre. Quelques plaques de coque sont tournées d'un quart de tour.
   - **Choix du glyphe.** Il dépend de l'éclairage **extrapolé au centre de sa case** : le gradient est ramené dans le repère de surface par l'inverse du jacobien écran → surface. L'atlas est lu avec `textureGrad`, puis seuillé (`smoothstep`) pour garder un trait net.
   - **Couleur.** C'est celle du fragment. Sous le glyphe, un fond sombre de la couleur de la surface garde le modèle plein.
   - **Matières.** Une matière par maillage (`m.mat`), chacune avec son jeu de glyphes (`MSET`) : coque (rampe sobre ` .:-=*#%@` et plaques `[=====]` de 7 cases, rangées décalées), roche (astéroïdes), corps (équipage, pirates). Les silhouettes sont des traits `|` ou `-` posés le long de l'axe de surface le moins écrasé.
   - **Mouvement.**
     - Les lumières tournent, pulsent et changent de glyphe.
     - Une salle en feu (`uFire` ≤ 1) fait défiler des flammes vers le haut (braises `. '` en haut, langues `^ *`, cœur `#`) de ses murs, avec ondulation, jitter, taille et couleur qui varient.
     - **Feu des salles** (`uFire` dans ]1,5 ; 3,5], `fireParts`) : `flameMesh` pose 5 plans croisés dans la salle, hauts de 3,4 × la hauteur de salle, donc bien au-dessus du pont. Sur ces plans, le feu n'est pas une grille : ce sont des **particules-glyphes**. Par colonne, 6 particules naissent en bas et montent avec leur durée de vie. Elles ondulent de plus en plus et tournent un peu. Elles rétrécissent et refroidissent en montant, puis s'effacent. Chaque fragment additionne les particules des 3 colonnes voisines : les caractères se superposent librement. Le **caractère dépend de la chaleur et de la taille** (`fire2` : `. , ' ^ * + x w W #`, des braises au cœur). La **couleur dépend de la chaleur** : cœur jaune-blanc, puis orange, rouge et fumée. La somme est bornée par son canal le plus fort, pour garder la teinte. Là où beaucoup de chaleur s'empile, le cœur blanchit un peu. Moins de particules quand le feu est faible. Les plans n'écrivent pas la profondeur ; vus par la tranche, ils sont masqués.
     - **Panaches de réacteurs** (`uFire` > 3,5, `drawPlumes`) : deux plans en croix le long du jet (`plumeMesh`). Les glyphes défilent vers l'arrière, en cône (`uFR` rayon, `uFH` longueur), cœur jaune-blanc près de la tuyère, couleur du réacteur sur les bords et en bout de jet, en traits `|` `:` `.` alignés sur le jet.
     - **Tirs** (`uFire` > 5,5, dessinés dans `drawPlumes`) : deux plans en croix le long de la trajectoire. Tête `*` jaune-blanche à l'avant, corps de `|` avec un trait plein au centre, traînée `:` `.` de la couleur du tir (cyan pour le vaisseau, rouge ou magenta pour les pirates). Les traits 2D ne servent plus qu'au rendu filtre. Le laser de minage reste en 2D, avec un cœur jaune-blanc plus épais. Les pirates ont les leurs.
     - En mode matériau, ces effets remplacent les traînées et les lueurs 2D, qui passaient par le filtre.
   - Le filtre ne traite plus que le fond et les effets (`uMatR` : la scène n'est pas échantillonnée). La passe « glyphes » pose les modèles tels quels, sauf là où un effet passe devant ; le halo des parties lumineuses vient toujours de la passe « cases ».
   - FX › Rendu › filtre rétablit l'ancien rendu, où toute l'image passe par le shader ASCII ci-dessous. La touche R affiche toujours l'image brute.
5. **Shader ASCII, en deux passes :**
   - **Passe « cases »** (`PC`) : rendue dans une cible d'un texel par case de caractère (`ensureCells`). Elle compose les trois couches, fait la moyenne de 4 échantillons, applique le filtre de Sobel sur les 8 cases voisines et choisit le glyphe, la teinte et le halo. Résultat écrit dans deux textures RGBA8 en un seul rendu (MRT) : couleur du glyphe et indice du glyphe, puis halo.
   - **Passe « glyphes »** (`PA`) : plein écran ; chaque pixel lit sa case (`texelFetch`) et le masque du glyphe dans l'atlas. Le glitch décale des lignes entières : il suffit de lire une autre case.
   - Envoi des couches 2D au GPU, mesuré à 1600×881 : 11 ms → 1,6 ms par image (effets à mi-résolution ; fond seulement quand il change).
   - Avant, tout le travail de la case était refait pour chacun de ses pixels (36 lectures de texture par pixel). Mesuré en rendu logiciel à 1600×881 : 193 ms → 53 ms par image, pour une image identique à l'arrondi 8 bits près (0,001 % des pixels diffèrent de plus de 2/255).
   - Le glyphe dépend de la luminance, ou du contour orienté par un filtre de Sobel. S'y ajoutent couleur, halo, lignes de balayage et glitch. Si un trou noir est en vue (`uBH` : position et rayon), le fond est échantillonné avec une déviation en 1/r (anneau d'Einstein) et assombri à l'intérieur de l'horizon ; le vaisseau et les effets ne sont pas déviés. Réglages dans l'onglet FX.

La fenêtre **Plan** dessine une grille de caractères dans un canvas 2D, chaque caractère dans sa propre case, pour garder l'alignement quels que soient les symboles. Les salles y sont rangées en grille logique : colonnes par position longitudinale, lignes par position latérale.

## Boucle et simulation

- **Simulation à pas fixe** : `simTick()` mesure le temps écoulé avec `Date.now()` et appelle `update(STEP)` (1/60 s) autant de fois que nécessaire, avec un rattrapage limité à 5 s. Le résultat ne dépend donc plus de la fréquence d'images.
- `simTick()` est appelé par `requestAnimationFrame` dans la fenêtre du vaisseau ; si les images s'arrêtent plus de 250 ms (fenêtre masquée), un `setInterval` de 100 ms prend le relais et continue d'envoyer les instantanés aux autres fenêtres.
- **Pause longue** (plus de 60 s, typiquement une mise en veille) : au lieu de rattraper pas à pas, `offline(secondes)` estime la production, comme au démarrage.
- **Sauvegarde** toutes les 5 s, copie de secours `voiddrift5.bak` chaque minute. `loadSave()` essaie la sauvegarde, puis la copie, puis `voiddrift4`, en ignorant une sauvegarde illisible.
- **Contexte WebGL perdu** : la page sauvegarde puis se recharge (au plus 3 fois en 10 minutes).

## Niveau bureau (Windows)

`main.js` utilise **koffi** pour appeler `user32.dll`. Il trouve la fenêtre du fond d'écran (`Progman`, éventuellement surmontée de calques `WorkerW`), puis place chaque fenêtre du jeu juste au-dessus avec `SetWindowPos`. L'opération est refaite à chaque prise de focus, déplacement ou redimensionnement.

Le commutateur `CalculateNativeWinOcclusion` est désactivé : la simulation continue même quand une application recouvre entièrement la fenêtre.

## Données

- **`localStorage['voiddrift5']`**, l'état `S` :
  - ressources ;
  - `tier` ;
  - `rooms[]`, `rl[]` (niveaux), `rh[]` (état), `fire[]`, `breach[]` ;
  - `crew[]` avec `{ id, name, room, hp, trait, xp{}, fat, mor, task, dest }` ;
  - `node`, `next[]`, `event`, `journal[]` ;
  - `lastSave` (horodatage en millisecondes).

  `migrate()` complète les champs manquants des anciennes sauvegardes.
- **`%APPDATA%\void-drift\layout.json`**, sous la forme `{ ship, plan, views[] }` : position et taille de chaque fenêtre.

## Application installée

- `desktop/package.json` (champ `build`) configure **electron-builder** : installateur NSIS en un clic (installation par utilisateur, sans droits administrateur, raccourcis bureau et menu Démarrer, lancement à la fin) et version portable.
- Le jeu est copié dans les ressources (`extraResources`) ; `main.js` le cherche dans `process.resourcesPath` une fois installé, à la racine du dépôt en développement.
- `koffi` contient une bibliothèque native : il est sorti de l'archive asar (`asarUnpack`).
- Le dossier de données est fixé à `%APPDATA%\void-drift`, quel que soit le nom du produit, pour garder les sauvegardes existantes.
- **Instance unique** (`requestSingleInstanceLock`), **lancement avec Windows** (`setLoginItemSettings`, activé au premier lancement de la version installée, réglable dans le menu de l'icône).
- **Surveillance** : rechargement d'une page dont le rendu a planté, ou figée plus de 10 s ; fenêtres replacées sur un écran visible quand la configuration des écrans change ; niveau bureau réappliqué toutes les 5 s et après une sortie de veille.
- **GitHub Actions** (`.github/workflows/windows.yml`) : sur `windows-latest`, construit, lance la version construite avec le plan et une caméra, vérifie que les trois fenêtres sont capturées, puis remplace la release `latest`.

## Débogage

- **Touche `R` :** scène 3D brute, sans shader.
- **Variables d'environnement de `main.js`**, pour les tests automatisés :
  - `VD_EVAL` : JavaScript exécuté dans la fenêtre du vaisseau 5 s après le démarrage.
  - `VD_WAIT` : attente en millisecondes.
  - `VD_EVAL2` : second script, exécuté après l'attente.
  - `VD_SHOT=<dossier>` : capture PNG de chaque fenêtre.
  - `VD_QUIT=1` : quitte après les captures (tests automatisés).

  Exemple en PowerShell :

  ```powershell
  $env:VD_SHOT="$PWD\shots"; $env:VD_EVAL="saveT=1e9; board(2); 'ok'"; $env:VD_WAIT=4000; npm start
  ```

  `saveT=1e9` empêche la sauvegarde pendant le test.
