# Règles et mécaniques

## Ressources

| Icône | Ressource | Sources | Usages |
|---|---|---|---|
| ⛏ | Minerai | astéroïdes (minage automatique ou au clic) | salles, améliorations, raffinerie, recherche, fonderie |
| ⚙ | Ferraille | épaves, pirates détruits, événements | salles, recrutement, réparations, atelier, comptoir |
| ▲ | Carburant | raffinerie (minerai → carburant), épaves, comptoir | sauts entre secteurs |
| ♣ | Rations | hydroponie, épaves, comptoir | nourriture de l'équipage (0,02 par membre et par seconde) |
| ⚒ | Pièces | atelier (ferraille → pièces), fonderie (minerai → pièces), contrats, pirates, épaves | niveaux de salle, refontes avancées |

Le vaisseau a aussi de la **coque** ◈ (à 0, retraite d'urgence : un quart de la cargaison perdu et repli d'un secteur, en espace calme), de l'**oxygène** (O₂, affiché sous 60 %) et, avec une salle de boucliers, des **charges de bouclier** ◎.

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

- **Niveaux sans plafond**, achetés avec des pièces : rendement +50 % par niveau (×1, ×1,5, ×2…), 3 postes au lieu de 2 à partir du niveau 3. Au-delà du niveau 3, le coût est multiplié par 1,8 à chaque niveau.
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
  - Geek : +50 % à l'atelier et au raffinage.
  - Chanceux : épaves fouillées +30 % pour tout le vaisseau.
- **Fatigue :** elle monte au travail. À 95, le membre part se reposer de lui-même et reprend sous 25.
- **Faim :** sans rations, le moral chute et les PV baissent, mais jamais sous 35 % du maximum.
- **Moral :** il tend vers une cible qui dépend des rations, de la fatigue, des quartiers, des victoires (+) et des morts (−).
  - Moral bas : efficacité réduite.
  - Sous 10 : grève.
- **Efficacité** = (1 + 0,2 × niveau) × trait × fatigue × moral × blessures.
- **Comportement automatique**, par ordre de priorité :
  1. Pirates à bord : les artilleurs et les membres sans poste vont combattre.
  2. Épuisé ou blessé : repos (à l'infirmerie si blessé).
  3. Salle de travail en feu, percée ou sous 50 % : le membre la répare.
  4. Sinon il travaille. Les sans-poste vont réparer la salle la plus urgente.
- **Urgence :** un incendie ou une brèche sans personne de disponible attire le premier membre en poste, qui quitte sa salle pour intervenir.
- **Repos en sécurité :** un membre ne se repose jamais dans une salle en feu ou percée ; il choisit la moins dangereuse.
- **Postes vacants** (option de l'onglet EQP, activée par défaut) : un poste vide est pourvu par un membre sans poste, sinon par le membre du poste le moins prioritaire. Ordre de priorité : minage, armurerie, machinerie, hydroponie, infirmerie, boucliers, raffinerie, atelier, pont.
- **Vaisseau sans équipage :** un naufragé est recueilli au bout de quelques secondes, et prend le poste de minage s'il existe.

## Combat

- **Vagues pirates** toutes les 80 à 120 s (minuterie ⚠ dans la barre), la première après 150 s. Leur taille augmente avec le secteur : 1 ou 2 chasseurs au secteur 1.
- **Tourelle de base :** sans artilleur, la tourelle tire quand même, lentement (toutes les 2,5 s).
- **Drones de réparation :** hors combat, la coque remonte seule jusqu'à 80 %, sans coût. Au-delà, il faut la machinerie.
- **Approche :** dans l'application de bureau, les pirates apparaissent à 450–800 px sur le bureau et approchent à 90 px/s sans tirer, chacun dans sa fausse fenêtre qui le suit sur le bureau ; ils ne combattent qu'une fois dans la vue du vaisseau. La tourelle ne tire que sur ce qui est en vue.
- **Boss** (secteurs 4, 8, 12…) : il garde le secteur et mène la prochaine vague, escorté de quelques chasseurs. Le boss change à chaque palier, en rotation :

  | Secteur | Boss | PV (× secteur) | Particularité | Modèle |
  |---|---|---|---|---|
  | 4, 24… | **Vaisseau amiral** | 20 | tirs lourds ; à mi-vie, largue une équipe d'abordage | flèche rouge, deux ailerons, trois tuyères |
  | 8, 28… | **Reine-ruche** | 24 | pond 2 guêpes toutes les 7 s (6 au plus) ; se régénère lentement si on cesse de la toucher | abdomen violet aux sacs d'œufs verts lumineux, couronne de pointes, gueule rouge, pattes |
  | 12, 32… | **Forteresse orbitale** | 26 | blindée (60 % des dégâts) ; bouclier de 6 charges ; rafales de 4 ; tourne sur elle-même | anneau de 12 modules, noyau bleu brillant, 4 tours à canons |
  | 16, 36… | **Cathédrale de guerre** | 28 | bordées de 5 tirs lourds ; à mi-vie, largue une équipe d'abordage | nef noire et or, flèches gothiques, rangées de vitraux rouges, éperon à crâne |
  | 20, 40… | **Léviathan** | 32 | tirs lourds renforcés (×1,4) ; se régénère lentement | serpent de sept anneaux bleus à ventre clair, nageoires et lignes cyan, mâchoire à crocs |

  - la jauge de vie est sous son nom ;
  - tant qu'il n'est pas abattu, il revient à chaque vague du secteur (et à chaque retour dans ce secteur après un repli) ;
  - abattu : ferraille ×8, 5 + secteur pièces, gros bonus de moral.
  - En simulation au secteur 4 (vaisseau tier 2, 5 membres) : canons niv. 3, combat serré ; niv. 4, victoire avec la moitié de la coque ; niv. 6, en 30 à 50 s.
- **Types d'ennemis :**
  - **Chasseur :** fragile, tire souvent.
  - **Canonnière** (à partir du secteur 2) : résistante, tirs lourds qui provoquent incendies et brèches.
  - **Abordeur** (à partir du secteur 3) : ne tire pas, s'arrime et dépose 2 ou 3 pirates dans une salle.
  - **Intercepteur** (à partir du secteur 6) : fragile, zigzague vite, tire souvent et **esquive un tir sur trois**.
  - **Porte-drones** (à partir du secteur 9) : ne tire pas, mais lâche un **drone** toutes les 6 s (3 au plus en même temps). Butin ×3.
  - **Croiseur blindé** (à partir du secteur 12) : tirs lourds, **ne subit que la moitié des dégâts**. Butin ×4.
  - **Brûlot** (à partir du secteur 4) : très fragile, ne tire pas, **fonce sur la coque et explose** (deux impacts lourds, boucliers et esquive comptent). À abattre en priorité.
  - **Ferrailleur peau-verte** (à partir du secteur 5) : tire des **rafales de 3 tirs** imprécis. Butin ×2,5.
  - **Corsaire furtif** (à partir du secteur 7) : se **camoufle** par intermittence. Camouflé, il est presque invisible, intouchable, et ni la tourelle ni le clic ne peuvent le viser. Butin ×2.
  - **Bio-vaisseau** (à partir du secteur 10) : tirs lourds, **se régénère** (3 % de ses PV par seconde) s'il n'a pas été touché depuis 2 s. Il faut le harceler sans pause. Butin ×3,5.
  - **Guêpe** (à partir du secteur 3) : arrive en **essaim** (2, puis 3 à partir du secteur 6). Toute petite, très fragile, zigzague vite.
  - **Sangsue** (à partir du secteur 6) : ne tire pas, vient **s'accrocher au flanc** et **draine la ferraille** (1,5 par secteur et par seconde). La ferraille drainée est rendue quand on l'abat.
  - **Poseur de mines** (à partir du secteur 8) : ne tire pas, sème une **mine** toutes les 5 s (4 au plus). Les mines dérivent lentement vers la coque et sautent au contact (un impact). Elles sont fragiles : la tourelle les abat.
  - **Lancier** (à partir du secteur 8) : reste loin, en haut de la vue. Il **charge un tir** (lueur rouge au bout du canon pendant 1,2 s), puis tire un trait lourd, très rapide, qui fait 2,2 fois les dégâts d'un tir lourd. Butin ×2,5.
  - **Frégate à bouclier** (à partir du secteur 11) : un **bouclier de 3 charges** absorbe les tirs. Il est dessiné comme une bulle cyan, plus nette quand il est chargé, et regagne une charge toutes les 6 s sans impact. Butin ×3.
  - Chasseur, canonnière et abordeur partagent la même coque rouge, teintée. Les autres ont **leur propre modèle** :
    - l'intercepteur est une fléchette bleue aux ailes en flèche ;
    - le porte-drones est une coque jaune, large et plate, avec une baie de lancement éclairée ;
    - le drone est une petite sphère à quatre bras, avec un œil rouge ;
    - le croiseur est long et gris, avec un éperon, des plaques de blindage, deux tourelles et deux gros réacteurs ;
    - le brûlot est une torpille rouge à pointes, avec des feux d'alerte ;
    - le ferrailleur est un tas de plaques rouges boulonnées, avec un gros canon, une mâchoire de dents et trois pots d'échappement ;
    - le furtif est un losange plat à facettes, avec des liserés violets ;
    - le bio-vaisseau est une carapace violette à crête, avec une gueule rouge et quatre tentacules aux pointes luminescentes ;
    - la guêpe est un abdomen rayé jaune et noir, avec des ailes et un dard ;
    - la sangsue est faite de trois anneaux bruns, avec une ventouse rouge et des crochets ;
    - le poseur est une coque trapue vert-de-gris, avec un râtelier de mines à l'arrière ;
    - la mine est une sphère hérissée de pointes, avec une ceinture de feux et un voyant rouge ;
    - le lancier est un fuseau noir et rouge, avec un canon très long et une lunette ;
    - la frégate est une coque hexagonale blanche et bleu canard, avec un émetteur à anneau cyan.

    Leur zone de tir et de clic suit leur taille : le drone est petit, le porte-drones et le croiseur sont grands.
  - **Lisibilité :** tous les ennemis sont dessinés 1,6 fois plus grands que leur plan, avec une légère luminosité propre pour se détacher du fond. Une **étiquette** à leur nom, dans la couleur de leur lueur, s'affiche sous chacun d'eux (en gras et en majuscules pour un boss), ainsi que sous le visiteur d'une rencontre. Désactivable dans FX › Étiquettes.
- **Un tir qui touche** consomme d'abord une charge de bouclier, sinon peut être esquivé par le pilote. Sinon il abîme la coque **et une salle précise** : risque d'**incendie**, de **brèche** et de blessés.
- **Incendie :** il grandit, abîme la salle, la coque et les occupants, et peut se propager à la salle voisine. Il s'éteint seul quand la salle est détruite (plus rien à brûler).
- **Brèche :** elle vide l'oxygène et blesse les occupants, mais le vide éteint le feu. Elle se colmate seule en 2 minutes environ ; l'équipage va beaucoup plus vite.
- **Oxygène :** le support vital de base suffit pour environ 4 membres ; au-delà, ou avec des brèches, il faut la machinerie. Sans oxygène, l'équipage perd 1,5 PV par seconde.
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
  - **Géante gazeuse :** écopage d'hydrogène, le carburant remonte de lui-même (0,02 par seconde).
  - **Trou noir :** astéroïdes attirés en nombre, minerai ×1,3, pirates rares.
  - **Champ de reliques** (à partir du secteur 3) : épaves deux fois plus fréquentes, 40 % de chance de relique à chaque fouille.
  - **Tempête solaire :** production +50 % (minage, rations, raffinerie, atelier, fonderie), boucliers coupés, pirates rares.
  - **Station abandonnée :** butin à l'arrivée (ferraille et pièces), mais une vague pirate arrive 6 s plus tard.
  - **Restaurant au bout du Vide :** +40♣ (+10 par secteur) et du moral à l'arrivée, aucune attaque.
  - **Monde-forge** (à partir du secteur 5) : +3⚒ (+1 par secteur) à l'arrivée, atelier ×2 sur place.
  - **Trou de ver** (à partir du secteur 4) : on arrive un secteur plus loin, sauf si ce saut passerait par-dessus un amiral.
- **Décor :** chaque secteur a sa propre scène, adaptée au lieu : planète (géante gazeuse à anneaux, tellurique, océan, glacée, volcanique), lune, trou noir, galaxie spirale, soleil lointain, pulsar, comète de passage. L'astre principal apparaît près du vaisseau ; les autres sont dispersés sur le bureau, à découvrir en déplaçant les fenêtres. Son nom s'affiche dans NAV et dans le Plan. Réglage FX › Décor : complet, discret ou aucun.
- **Événements à choix**, toutes les 2 à 5 minutes hors combat : capsule de survie, vaisseau fantôme, colporteur, micrométéores, fièvre, rançon pirate, anomalie, anniversaire, conteneur. Nouveaux : antiquaire (une relique contre de la ferraille), baleine du vide (la suivre, la harponner ou la regarder passer), balise pirate (embuscade ou ferraille), champ de cristaux (beaucoup de minerai, risque d'incendie au minage). Certains choix exigent une salle active.
- **Clins d'œil geek et pop**, mêlés aux autres événements :
  - auto-stoppeur à la serviette (la Grande Question rapporte 42⛏ par secteur) ;
  - cabine bleue (un quart d'heure de production en avance) ;
  - monolithe noir (expérience dans toutes les compétences) ;
  - IA de bord récalcitrante (« sudo » si le pont ou l'atelier est actif) ;
  - simulation impossible (la reprogrammer) ;
  - centre d'essais qui promet du gâteau ;
  - boules de poils ronronnantes (moral contre rations) ;
  - signal de détresse très années 80 ;
  - sonde antique au disque d'or ;
  - canard en caoutchouc ;
  - taverne interlope (dés à 20 faces, pilote expérimenté) ;
  - œufs dans la soute (incinérer, étudier avec l'infirmerie, ou ignorer à vos risques) ;
  - écran bleu (éteindre et rallumer) ;
  - mise à jour obligatoire (un niveau de recherche gratuit ; reportée, elle revient) ;
  - boîte du chat (peut-être vivant) ;
  - soirée jeu de rôle ;
  - trombone assistant ;
  - petit robot qui passe le beurre ;
  - dragon endormi (or, ou l'anneau) ;
  - cube géant qui veut vous assimiler (double vague si l'on résiste) ;
  - voyageur à longue écharpe (répare tout) ;
  - pilule rouge ou bleue (la rouge change les prochains sauts en reliques et ceintures riches) ;
  - borne d'arcade.
- **Clins d'œil grimdark** (futur gothique, peaux-vertes, prêtres-mécaniciens) :
  - esprit de la machine contrarié (rites d'entretien : expérience en machines) ;
  - épave peinte en rouge (la peinture, ou la ferraille et une vague de ses propriétaires) ;
  - inspection inquisitoriale (dîme de 25 % de la ferraille, dénoncer le cuisinier, ou fuir et attirer des chasseurs de primes) ;
  - tempête dans l'Immaterium (un secteur de plus, au prix du moral et d'un incendie) ;
  - servo-crâne égaré ;
  - petit passager clandestin vert (Snik, mécano Geek) ;
  - astéroïde vivant d'une flotte-ruche (beaucoup de minerai, équipage blessé).
- **Rencontres :** les événements qui ont un visiteur le montrent dans la scène. Il entre par l'amont, se place en bas à gauche du vaisseau, puis repart une fois la réponse donnée. Un clic dessus ouvre l'événement. Les visiteurs :
  - baleine du vide (taches luminescentes) ;
  - cabine bleue (aussi pour le voyageur à écharpe) ;
  - monolithe ;
  - cube géant ;
  - sonde au disque d'or ;
  - cargo marchand (colporteur, antiquaire, boules de poils, taverne) ;
  - vaisseau fantôme ;
  - servo-crâne ;
  - astéroïde vivant ;
  - capsule (capsule de survie, auto-stoppeur) ;
  - conteneur ;
  - vaisseau inquisitorial ;
  - épave peinte en rouge (modèle du ferrailleur).
- **Radio :** hors combat, toutes les 4 à 9 minutes, un message d'ambiance s'affiche dans le journal. Ce sont des clins d'œil.
- **Code Konami** (↑↑↓↓←→←→BA, dans n'importe quelle fenêtre) : une fois, coque et équipage remis à neuf et +30⚒, avec un succès secret.
- Huit prénoms d'équipage sont des clins d'œil : Ada, Grace, Hedy, Alan, Linus, Ripley, Deckard, Spike.

## Objectifs (onglet OBJ)

### Contrats

Trois contrats en cours, renouvelés dès qu'on encaisse : extraire du minerai, abattre des pirates, repousser des vagues, fouiller des épaves, effectuer des sauts, maîtriser des pirates à bord (secteur 3+), abattre un vaisseau amiral (secteur 4+). Les objectifs et les récompenses augmentent avec le secteur ; la récompense est surtout en **pièces**, la ressource qui limite la progression.

- Un contrat rempli fait clignoter OBJ ; on l'encaisse d'un clic. Il ne s'encaisse pas tout seul : une partie laissée seule accumule des contrats remplis.
- ↻ change un contrat en cours contre 5⚙ × secteur.
- Le minage et les épaves fouillées hors ligne comptent aussi.

### Recherche

Améliorations permanentes payées en **minerai**, **sans plafond de niveau**. Coût : 200⛏ × 2,4^niveau (200, 480, 1 152, 2 765, 6 636, 15 925…). Le panneau affiche l'effet actuel et celui du niveau suivant.

| Recherche | Effet par niveau |
|---|---|
| Forage profond | minage +15 % |
| Fonderie | fond le minerai en pièces : +0,24⚒/min, 8⛏ la pièce (aussi hors ligne) |
| Blindage réactif | dégâts à la coque ×0,88 (−12 %, puis −12 % du reste : −47 % au niveau 5) |
| Agronomie | rations produites +20 % |
| Propulsion | carburant par saut ×0,8 (−67 % au niveau 5 ; 1 au minimum) |
| Essaim de drones | plafond de réparation gratuite +4 % (jusqu'à 100 %), vitesse +50 % |

## Évolution du vaisseau

Cinq formes, chacune avec plus de salles :

1. Moucheron (2 salles)
2. Faucon Rouillé (4)
3. Corsaire Noir (5)
4. Explorateur (6)
5. Long-courrier (10)

La **refonte** (onglet VSX) conserve les salles construites et leur niveau, et replace l'équipage.

Au-delà du Long-courrier, les refontes continuent : **Mk II, Mk III…** Chacune coûte 2,5 fois la précédente et donne +80 de coque et +25 % de rendement à toutes les salles.

## Améliorations (onglet VSX)

- Laser, canons, blindage : coût géométrique, sans plafond.
- **Paliers :** tous les 10 niveaux, l'effet double (×2 au niveau 10, ×4 au 20…).
- **Achat par lots :** ×1, ×10 ou max, aussi pour la recherche.
- À côté d'un bouton qu'on ne peut pas encore payer : temps estimé d'après la production de la dernière minute.

## Prestige : dériver dans le Vide

À partir du secteur 6 (onglet OBJ, section « Le Vide »), on peut repartir d'un Moucheron neuf contre des éclats du Vide ◆ : ⌊(secteur record ÷ 4)²⌋. Chaque ◆ gagné donne pour toujours +25 % de production et de dégâts, et la coque encaisse moins (÷√bonus). Les ◆ s'achètent aussi en améliorations permanentes dans la boutique du Vide, sans réduire le bonus : absence plus longue, contrats encaissés et améliorations achetées automatiquement, ressources de départ, vétérans, refontes moins chères. Détails et mesures : `docs/IDLE.md`.

## Collection (onglet COL)

### Reliques

Vingt-deux trouvailles uniques, chacune avec un effet. Elles restent jusqu'au prochain prestige : chaque partie est une nouvelle chasse.

- **Sources :** épaves (4 % de chance, 40 % dans un champ de reliques), soute d'un vaisseau amiral abattu (garantie), antiquaire. Les reliques « geek » viennent de leurs événements : serviette (auto-stoppeur, une chance sur deux), disque d'or (sonde), canard (débogueur), dé à vingt faces (20 naturel à la taverne), anneau (dragon), tournevis sonique (voyageur à écharpe, une chance sur deux), chat (boîte, une chance sur deux), cube de compagnie (centre d'essais), peinture rouge (épave peinte), servo-crâne (servo-crâne égaré). Une relique en double est revendue.

| Relique | Effet |
|---|---|
| Cristal chantant | minage +25 % |
| Cœur de moteur ancien | carburant par saut −1 |
| Idole du contrebandier | butin des pirates +30 % |
| Graine stellaire | rations +40 % |
| Carte des courants | pilote automatique : saute après 20 s de calme au lieu de 45 |
| Plaque de coque vivante | coque max +15 % |
| Canon à plasma relique | dégâts +20 % |
| Boussole du Vide | éclats ◆ du prochain prestige +25 % |
| Médaillon de l'amiral | moral +10 |
| Fourneau nain | fonderie ×2 |
| Aimant gravitationnel | les mineurs fouillent les épaves 2× plus vite |
| Horloge figée | production d'absence 90 % au lieu de 60 % |
| Serviette de voyageur | l'équipage se fatigue 25 % moins |
| Canard en caoutchouc | réparations ×1,5 |
| Dé à vingt faces | 5 % des tirs : coup critique ×5 |
| Disque d'or | récompenses des contrats +25 % |
| Anneau unique | dégâts +30 %, moral −10 |
| Tournevis sonique | atelier ×1,5 |
| Chat de bord | butin des épaves +30 % |
| Cube de compagnie | dégâts à la coque −10 % |
| Pot de peinture rouge | esquive +10 % |
| Servo-crâne | minage +15 % |

### Succès

Quarante-cinq succès **permanents**, conservés au prestige. Chacun donne +2 % de production et de dégâts. Ils portent sur le secteur atteint (5, 10, 15, 20, 30), les pirates abattus (10 à 5 000, au total), les amiraux, les épaves fouillées, les sauts, le minerai extrait (100k à 1G), les prestiges, les reliques réunies dans une partie, le Long-courrier, la refonte Mk II et un équipage de 8. Il y a aussi des clins d'œil : plus de 9000⛏, le secteur 42, 1337 pirates, 25 et 100 événements vécus. Onze succès sont secrets : le code Konami, la simulation reprogrammée, le signal des années 80, la vérité sur le gâteau, éteindre et rallumer, la pilule rouge, l'or du dragon le refus de l'assimilation, WAAAGH !, l'inspection passée et les rites d'entretien. Leur description reste cachée tant qu'ils ne sont pas obtenus.

## Pilote automatique

Engagé par défaut (case dans l'onglet NAV, symbole ⟳ dans la barre). C'est lui qui fait avancer une partie laissée seule.

- **Saut :** après 45 s de calme (aucun ennemi, aucun pirate à bord, aucun feu ni brèche) et avec la coque à 75 % au moins (ou au plafond des drones s'il est plus bas). Le pilote automatique tient lieu de pilote : pas besoin de quelqu'un au pont.
- **Destination :** la plus sûre selon les besoins. Il évite les repaires pirates et les nébuleuses, préfère les ceintures et les cimetières d'épaves, va vers une géante gazeuse si le carburant manque, vers un comptoir si les rations manquent.
- **Vaisseau amiral :** le pilote attend qu'il soit abattu.
- **Mur :** si la coque est détruite, le pilote note le secteur et la **puissance** du vaisseau à ce moment. Il ne repasse plus ce secteur tant que la puissance n'a pas augmenté de 20 %. NAV affiche la progression, par exemple « puissance 110 % / 120 % ».
  - Puissance = √(coque effective × force de frappe) : coque max, blindage réactif, charges de bouclier, niveau des canons, armureries et taille de l'équipage.

## Épaves

Dans l'application de bureau, une épave apparaît loin sur le bureau et dérive vers le vaisseau, visible sur le bureau ; une fois en vue, elle suit le défilement de l'espace. Les épaves passent régulièrement (trois fois plus souvent dans un cimetière d'épaves). Un clic les fouille vite ; sinon, **les mineurs les fouillent d'eux-mêmes** tant qu'elles sont visibles, plus lentement. Butin : ferraille, rations, parfois carburant, pièces ou un survivant.

## Progression hors ligne

Au retour, jusqu'à 8 h d'absence sont prises en compte (jusqu'à 24 h avec la boutique du Vide). Une fenêtre de rapport résume ce qui s'est passé. Le pilote automatique regagne les secteurs déjà atteints dans la partie, un saut toutes les 5 minutes, sans dépasser son mur ni le prochain vaisseau amiral. Production estimée à 60 % du rythme normal : minage, rations, raffinerie, atelier et expérience, plus environ une épave fouillée par minute si quelqu'un est au minage, et la réparation de la coque par les drones. L'équipage revient reposé. Il n'y a pas de combats hors ligne.

## Affichage

- Grands nombres abrégés : 1,23k, 45,6k, 1,23M, puis G, T, P, E et notation scientifique.
- Au survol d'une ressource dans la barre : production nette par minute, mesurée sur la dernière minute.

## Équilibrage

Les réglages principaux sont regroupés dans la table `BAL`, en tête du script de `void-drift.html`.

Mesures avec le pilote automatique, simulation accélérée de 6 h :

| Profil | Coques détruites | Secteur | Évolution |
|---|---|---|---|
| Aucune action | 1 | bloqué au mur du secteur 2, accumule ≈ 24 000⛏ | reste au Moucheron |
| Une décision toutes les 10 min (construit, recrute, achète tout ce qu'il peut) | 10 | jusqu'au secteur 7, plafonne entre 4 et 6 | Explorateur ; canons niv. 14, recherche 5 partout |

Sans joueur, la partie ne meurt plus en boucle : elle attend au mur avec ses ressources, qu'il suffit de dépenser au retour. Avec un joueur, elle progresse puis plafonne : c'est le mur que le prestige permet de casser (voir `docs/IDLE.md`).

Mesures plus anciennes, avant le pilote automatique :

Objectif d'alors : une partie laissée seule survit et accumule des ressources, sans progresser de secteur ni de vaisseau.

| Profil | Coques détruites | Morts | Minerai | Ferraille | Évolution |
|---|---|---|---|---|---|
| Aucune action | 0 | 3 | ≈ 22 000 | ≈ 3 000 | reste au Moucheron, secteur 1 |
| Une décision toutes les 10 min (avant contrats et recherche) | 4 | 65 * | ≈ 12 000 | ≈ 30 | Corsaire Noir, secteurs 1 à 2 |
| Une décision toutes les 10 min, avec contrats et recherche | 3 | 72 * | ≈ 1 800 | ≈ 90 | Explorateur, secteurs 1 à 2 ; recherche 4-4-4-4-3-3 |

\* le robot de test recrute sans construire d'hydroponie : l'équipage est affamé en permanence.

Les contrats et la recherche absorbent le minerai et fournissent les pièces qui manquaient : le profil léger atteint une forme de vaisseau de plus en 6 h. Une partie sans joueur n'est pas changée (0 coque détruite), elle accumule seulement des contrats remplis non encaissés.

Réglages dans `BAL` : `techBase`, `techGrowth`, `foundry`, `foundryOre`, `bossEvery`, `bossHp`, `offlineCap`, `autoCalm`, `autoHull`, `autoRetry`.
