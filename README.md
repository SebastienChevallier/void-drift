# VOID//DRIFT

Jeu idle en ASCII où **ton bureau Windows est l'espace de jeu** et **chaque fenêtre est une caméra** posée dessus.

Un vaisseau mine, récupère et se bat, porté par un équipage qui travaille, se fatigue, apprend et parfois meurt. Le vaisseau suit sa fenêtre : la déplacer le fait voyager sur le bureau, l'agrandir élargit le champ de vision sans zoomer. D'autres fenêtres-caméras montrent d'autres zones du même espace. Une fenêtre « Plan du vaisseau » affiche les salles et l'équipage en ASCII net.

Le rendu est une vraie scène 3D (WebGL2, caméra orthographique d'épaule) convertie en caractères par un shader ASCII : luminance, contours orientés, halo, glitch.

## Démarrage rapide

### Version bureau (Electron, Windows)

Prérequis : [Node.js](https://nodejs.org/) 20 ou plus récent.

```powershell
cd desktop
npm install
npm start
```

Trois fenêtres s'ouvrent au niveau du bureau, juste au-dessus du fond d'écran et sous les autres applications : la fenêtre du **vaisseau**, le **Plan du vaisseau** et, si tu en ajoutes, des **caméras**.

### Version navigateur

Ouvre simplement `void-drift.html` dans Chrome ou Edge. Le jeu tourne alors dans une petite surcouche en haut à droite d'un faux bureau, sans fenêtres multiples ni Plan séparé.

## Commandes

| Action | Comment |
|---|---|
| Déplacer une fenêtre | glisser la barre du haut (zone des ressources ou « ◌ CAMÉRA ») |
| Redimensionner | tirer sur les bords de la fenêtre |
| Miner, tirer, fouiller une épave | cliquer dessus dans une vue 3D, y compris depuis une caméra |
| Construire une salle | cliquer sur un emplacement libre (3D ou Plan) |
| Menus | onglets EQP, VSX, NAV, FX et PLAN de la fenêtre du vaisseau |
| Nouvelle caméra | NAV › « + Caméra », ou menu de l'icône dans la zone de notification |
| Plan du vaisseau | onglet PLAN, ou menu de l'icône |
| Rendu 3D brut, sans shader (débogage) | touche `R` |
| Quitter | menu de l'icône › Quitter, ou fermer la fenêtre du vaisseau |

## Structure

```
void-drift.html      le jeu entier : moteur 3D, shader ASCII, simulation, interface
desktop/
  main.js            processus Electron : fenêtres, niveau bureau, zone de notification
  package.json       dépendances : electron, koffi (appels à l'API Windows)
docs/
  GAMEPLAY.md        règles et mécaniques détaillées
  ARCHITECTURE.md    fonctionnement technique, synchronisation, débogage
```

## Sauvegarde

- **Partie :** dans le `localStorage` de la page, sous la clé `voiddrift5`. Une ancienne clé `voiddrift4` est migrée automatiquement.
- **Positions des fenêtres :** dans `%APPDATA%\void-drift\layout.json`.
- **Progression hors ligne :** jusqu'à 4 h, avec un résumé au retour.

## Limites connues

- Win+D (« afficher le bureau ») masque aussi les fenêtres du jeu.
- Cliquer sur une fenêtre la fait passer au premier plan une fraction de seconde, puis elle redescend au niveau du bureau.
- Le niveau bureau repose sur l'API Windows. Sur macOS et Linux, les fenêtres se comportent comme des fenêtres normales.
- L'équilibrage des chiffres n'a pas encore été réglé sur une longue partie.
