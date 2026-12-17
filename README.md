# VOID//DRIFT

Jeu idle en ASCII où **ton bureau Windows est l'espace de jeu** et **chaque fenêtre est une caméra** posée dessus.

Un vaisseau mine, récupère et se bat, porté par un équipage qui travaille, se fatigue, apprend et parfois meurt. Le vaisseau suit sa fenêtre : la déplacer le fait voyager sur le bureau, l'agrandir élargit le champ de vision sans zoomer. D'autres fenêtres-caméras montrent d'autres zones du même espace. Une fenêtre « Plan du vaisseau » affiche les salles et l'équipage en ASCII net.

Le rendu est une vraie scène 3D (WebGL2, caméra orthographique d'épaule) convertie en caractères par un shader ASCII : luminance, contours orientés, halo, glitch.

## Installer et jouer (Windows)

**[⬇ Télécharger VOID-DRIFT-Installer.exe](https://github.com/SebastienChevallier/void-drift/releases/latest/download/VOID-DRIFT-Installer.exe)**

Double-clic sur le fichier : le jeu s'installe sans question, crée un raccourci **VOID DRIFT** sur le bureau et démarre. Ensuite, un clic sur le raccourci suffit.

- Au premier lancement, Windows SmartScreen peut afficher « Windows a protégé votre ordinateur », car l'application n'est pas signée : **Informations complémentaires › Exécuter quand même**. Une seule fois.
- Le jeu **démarre avec Windows** : désactivable par clic droit sur l'icône de la zone de notification › « Lancer avec Windows ».
- Sans installation : [VOID-DRIFT-Portable.exe](https://github.com/SebastienChevallier/void-drift/releases/latest/download/VOID-DRIFT-Portable.exe).
- Désinstaller : Paramètres › Applications › VOID DRIFT. La sauvegarde reste dans `%APPDATA%\void-drift`.

Ces fichiers sont reconstruits et testés automatiquement à chaque modification de `main` (GitHub Actions, workflow `Windows`).

### Fonctionnement en continu

- Un seul exemplaire du jeu tourne à la fois : relancer le raccourci ramène les fenêtres.
- La simulation avance à pas fixe selon l'horloge, même si les fenêtres ne sont plus dessinées (masquées, Win+D).
- Après une mise en veille ou une pause de plus d'une minute, la progression est estimée comme pour une absence (jusqu'à 4 h).
- Si une page plante ou perd son contexte graphique, elle se recharge seule depuis la dernière sauvegarde (toutes les 5 s, avec une copie de secours chaque minute).
- Une fenêtre restée sur un écran débranché est ramenée sur l'écran principal.

### Développement

Prérequis : [Node.js](https://nodejs.org/) 20 ou plus récent.

```powershell
cd desktop
npm install
npm start          # lancer depuis les sources
npm run dist       # construire l'installateur et la version portable dans desktop/dist
```

Trois fenêtres s'ouvrent au niveau du bureau, juste au-dessus du fond d'écran et sous les autres applications : la fenêtre du **vaisseau**, le **Plan du vaisseau** et, si tu en ajoutes, des **caméras**.

### Version navigateur

Ouvre simplement `void-drift.html` dans Chrome ou Edge. Le jeu tourne alors dans une petite surcouche en haut à droite d'un faux bureau, sans fenêtres multiples ni Plan séparé.

### Le bureau comme terrain de jeu

- **Déplacer la fenêtre du vaisseau** le fait pivoter dans la direction du mouvement ; l'espace défile alors à l'opposé. Immobile quelques secondes, il revient à son cap de repos.
- **Fausses fenêtres** : hors des fenêtres du jeu, le bureau reste le tien. Un **calque** transparent unique (une caméra cachée par écran, juste au-dessus du fond d'écran, sous les fenêtres du jeu) ne montre l'espace qu'à l'intérieur de fausses fenêtres qu'il dessine lui-même : une par pirate, boss, visiteur, astéroïde ou épave, avec un titre à sa couleur. Elle **s'ouvre quand l'objet apparaît** (une ligne qui s'élargit, puis se déplie), **reste centrée sur lui** pendant qu'il vole sur le bureau, et **se referme quand il disparaît** ou entre dans la fenêtre du vaisseau. On y voit le fond et les tirs qui passent ; on clique dedans pour tirer, miner ou fouiller, et partout ailleurs les clics vont au bureau. Un furtif camouflé n'a pas de fenêtre. Des repères clignotent aussi au bord de la fenêtre du vaisseau. Réglage FX › Suivi : fenêtres ou seulement les repères.
- **Secousse** (FX › Secousse : aucune, légère, forte) : la fenêtre du vaisseau tremble sur le bureau quand il encaisse un tir (plus fort pour un tir lourd), lors d'un abordage, d'un saut, d'une refonte, de la destruction d'un amiral ou de la coque. Elle revient ensuite exactement à sa place ; l'attraper pendant une secousse l'arrête.
- **Redimensionner** : tire le bord droit, le bord bas ou le coin ◢ de la fenêtre du vaisseau ou d'une caméra (aussi en fond transparent).
- **Fond transparent** (FX › Fond) : l'espace disparaît et le vaisseau flotte directement sur ton fond d'écran. Le jeu se relance pour l'appliquer.

## Commandes

| Action | Comment |
|---|---|
| Déplacer une fenêtre | glisser la barre du haut (zone des ressources ou « ◌ CAMÉRA ») |
| Redimensionner | tirer sur les bords de la fenêtre |
| Miner, tirer, fouiller une épave | cliquer dessus dans une vue 3D, y compris depuis une caméra |
| Construire une salle | cliquer sur un emplacement libre (3D ou Plan) |
| Menus | onglets EQP, VSX, NAV, OBJ (contrats et recherche), FX et PLAN de la fenêtre du vaisseau |
| Nouvelle caméra | NAV › « + Caméra », ou menu de l'icône dans la zone de notification |
| Plan du vaisseau | onglet PLAN, ou menu de l'icône |
| Rendu 3D brut, sans shader (débogage) | touche `R` |
| Quitter | menu de l'icône › Quitter, ou fermer la fenêtre du vaisseau |

## Structure

```
void-drift.html      le jeu entier : moteur 3D, shader ASCII, simulation, interface
desktop/
  main.js            processus Electron : fenêtres, niveau bureau, zone de notification
  package.json       dépendances (electron, koffi) et configuration de l'installateur
  build/             icône de l'application et son générateur
.github/workflows/
  windows.yml        construction, test et publication de l'installateur Windows
docs/
  GAMEPLAY.md        règles et mécaniques détaillées
  ARCHITECTURE.md    fonctionnement technique, synchronisation, débogage
```

## Sauvegarde

- **Partie :** dans le `localStorage` de la page, sous la clé `voiddrift5`, avec une copie de secours `voiddrift5.bak` mise à jour chaque minute. Une ancienne clé `voiddrift4` est migrée automatiquement.
- **Positions des fenêtres :** dans `%APPDATA%\void-drift\layout.json`.
- **Progression hors ligne :** jusqu'à 4 h, avec un résumé au retour.

## Limites connues

- Win+D (« afficher le bureau ») masque aussi les fenêtres du jeu.
- Cliquer sur une fenêtre la fait passer au premier plan une fraction de seconde, puis elle redescend au niveau du bureau.
- En fond transparent, les zones vides de la fenêtre interceptent quand même les clics (on ne clique pas « à travers » sur le bureau).
- Le fond « espace » n'est dessiné que dans les fenêtres du jeu et les fausses fenêtres : le reste du bureau garde ton fond d'écran et tes icônes.
- Le calque est au-dessus des icônes, mais n'est visible et ne capte la souris que dans ses fausses fenêtres (24 au plus). Il ne dessine rien quand il n'y en a aucune.
- Les fausses fenêtres n'ont été testées que sous Linux (rendu logiciel), pas encore sur un vrai bureau Windows.
- Le niveau bureau repose sur l'API Windows. Sur macOS et Linux, les fenêtres se comportent comme des fenêtres normales.
- L'équilibrage est réglé en simulation accélérée (voir docs/GAMEPLAY.md), pas encore sur de vraies parties.
