# Règles et mécaniques

## Ressources

| Icône | Ressource | Sources | Usages |
|---|---|---|---|
| ⛏ | Minerai | astéroïdes (minage automatique ou au clic) | salles, améliorations, raffinerie |
| ⚙ | Ferraille | épaves, pirates détruits, événements | salles, recrutement, réparations, atelier, comptoir |
| ▲ | Carburant | raffinerie (minerai → carburant), épaves, comptoir | sauts entre secteurs |
| ♣ | Rations | hydroponie, épaves, comptoir | nourriture de l'équipage (0,02 par membre et par seconde) |
| ⚒ | Pièces | atelier (ferraille → pièces), pirates, épaves | niveaux de salle, refontes avancées |

Le vaisseau a aussi de la **coque** ◈ (à 0, retraite d'urgence avec perte de la moitié de la cargaison), de l'**oxygène** (O₂, affiché sous 60 %) et, avec une salle de boucliers, des **charges de bouclier** ◎.

## Salles

| Salle | Rôle | Effet de la puissance |
|---|---|---|
| Pont | Pilote | esquive des tirs (jusqu'à 45 %), nécessaire pour sauter |
| Minage | Mineur | vitesse du laser de minage |
| Armurerie | Artilleur | cadence de la tourelle automatique |
| Machinerie | Ingénieur | oxygène et réparation de la coque |
| Infirmerie | Médecin | soin du membre le plus blessé, repos des blessés |
| Quartiers | Repos | +3 places d'équipage, repos trois fois plus rapide |
| Boucliers | Opérateur | charges qui absorbent chacune un tir (coupées en nébuleuse) |
| Hydroponie | Cultivateur | production de rations |
| Raffinerie | Raffineur | conversion du minerai en carburant |
| Atelier | Mécano | conversion de la ferraille en pièces |

**Puissance** d'une salle = somme de l'efficacité des membres présents à leur poste × bonus de niveau × état de la salle.

- **Niveaux 1 à 3**, achetés avec des pièces : rendement ×1, ×1,5 puis ×2, et 3 postes au lieu de 2 au niveau 3.
- **État 0 à 100 %** : sous 25 %, la salle est **hors service**.

## Équipage

- **Compétences :** une par type de salle, plus la réparation. Chacune a 5 niveaux et progresse en travaillant (niveau = √(xp / 40)).
- **Traits**, un par membre :
  - Robuste : 140 PV ;
  - Vif : déplacement plus rapide ;
  - Ingénieux : répare ×2 ;
  - Tireur d'élite : +50 % au combat ;
  - Frugal : mange moitié moins ;
  - Infatigable : se fatigue moitié moins ;
  - Apprenti : apprend 60 % plus vite ;
  - Jovial : remonte le moral de tous.
- **Fatigue :** elle monte au travail. À 95, le membre part se reposer de lui-même et reprend sous 25.
- **Moral :** il tend vers une cible qui dépend des rations, de la fatigue, des quartiers, des victoires (+) et des morts (−).
  - Moral bas : efficacité réduite.
  - Sous 10 : grève.
- **Efficacité** = (1 + 0,2 × niveau) × trait × fatigue × moral × blessures.
- **Comportement automatique**, par ordre de priorité :
  1. Pirates à bord : les artilleurs et les membres sans poste vont combattre.
  2. Épuisé ou blessé : repos (à l'infirmerie si blessé).
  3. Salle de travail en feu, percée ou sous 50 % : le membre la répare.
  4. Sinon il travaille. Les sans-poste vont réparer la salle la plus urgente.
- **Vaisseau sans équipage :** un naufragé est recueilli au bout de quelques secondes.

## Combat

- **Vagues pirates** régulières (minuterie ⚠ dans la barre). Leur taille augmente avec le secteur.
- **Types d'ennemis :**
  - **Chasseur :** fragile, tire souvent.
  - **Canonnière** (à partir du secteur 2) : résistante, tirs lourds qui provoquent incendies et brèches.
  - **Abordeur** (à partir du secteur 3) : ne tire pas, s'arrime et dépose 2 ou 3 pirates dans une salle.
- **Un tir qui touche** consomme d'abord une charge de bouclier, sinon peut être esquivé par le pilote. Sinon il abîme la coque **et une salle précise** : risque d'**incendie**, de **brèche** et de blessés.
- **Incendie :** il grandit, abîme la salle, la coque et les occupants, et peut se propager à la salle voisine.
- **Brèche :** elle vide l'oxygène et blesse les occupants, mais le vide éteint le feu.
- **Pirates à bord :** ils sabotent leur salle et attaquent les présents. On peut aussi cliquer dessus pour tirer.

## Exploration

- Chaque **saut** coûte du carburant, exige un pilote au poste et l'absence de combat. Il fait avancer le secteur, donc la difficulté et le butin.
- **Trois destinations** sont proposées à chaque fois :
  - **Espace calme :** rien de particulier.
  - **Ceinture riche :** astéroïdes plus nombreux et plus gros, minerai ×1,5.
  - **Cimetière d'épaves :** épaves trois fois plus fréquentes.
  - **Repaire pirate :** vagues fréquentes, butin ×1,5.
  - **Nébuleuse ionique :** boucliers coupés, pirates rares.
  - **Comptoir :** aucune attaque, commerce, recrutement à −40 %.
  - **Signal inconnu :** un événement à l'arrivée.
- **Événements à choix**, toutes les 2 à 5 minutes hors combat : capsule de survie, vaisseau fantôme, colporteur, micrométéores, fièvre, rançon pirate, anomalie, anniversaire, conteneur. Certains choix exigent une salle active.

## Évolution du vaisseau

Cinq formes, chacune avec plus de salles :

1. Moucheron (2 salles)
2. Faucon Rouillé (4)
3. Corsaire Noir (5)
4. Explorateur (6)
5. Long-courrier (10)

La **refonte** (onglet VSX) conserve les salles construites et leur niveau, et replace l'équipage.

## Progression hors ligne

Au retour, jusqu'à 4 h d'absence sont prises en compte. Production estimée à 60 % du rythme normal : minage, rations, raffinerie, atelier et expérience. L'équipage revient reposé. Il n'y a pas de combats hors ligne.
