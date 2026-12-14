# VOID//DRIFT comme jeu idle

Ce document confronte le jeu aux principes du genre idle (incremental), dit ce qui est fait et propose la suite.

## Les principes du genre

1. **La progression continue sans le joueur.** Le jeu avance seul ; le joueur revient pour prendre des décisions qui accélèrent. L'absence n'est jamais punie durement.
2. **Des chiffres qui montent, sur plusieurs ordres de grandeur.** Les coûts croissent de façon géométrique (×1,07 à ×2,5 par niveau) ; la production suit grâce à des multiplicateurs qui s'empilent. D'où l'affichage abrégé (k, M, G…).
3. **Pas de plafond dur.** Chaque amélioration se rachète indéfiniment ; seuls les rendements décroissent.
4. **Un mur, puis un prestige.** La progression ralentit jusqu'à presque s'arrêter. Le joueur réinitialise alors une partie de sa progression contre une monnaie permanente qui multiplie tout : la partie suivante va plus loin, plus vite.
5. **L'automatisation se débloque.** Ce qui se fait d'abord à la main (sauter, encaisser, acheter) s'automatise ensuite : c'est une récompense en soi.
6. **Des objectifs à toutes les échelles.** Quelques secondes (prochain achat), quelques minutes (prochain palier), quelques heures (prochain vaisseau, prochain prestige).
7. **Des retours lisibles.** Production par seconde ou par minute, temps avant le prochain achat, rapport d'absence.
8. **Hors ligne généreux, mais borné.** La production continue pendant l'absence, avec un plafond de durée qu'on peut augmenter.

## Audit (avant cette série de changements)

| Principe | État | Problème |
|---|---|---|
| 1. Progression sans le joueur | ✗ → ✓ | Choix explicite : « une partie laissée seule ne progresse ni de secteur ni de vaisseau ». Les sauts sont uniquement manuels. |
| 2. Ordres de grandeur | ✗ | Valeurs de l'ordre de la centaine ou du millier ; aucun affichage abrégé. |
| 3. Pas de plafond | ✗ → ✓ | Recherche limitée au niveau 5, salles au niveau 3, cinq formes de vaisseau. |
| 4. Mur et prestige | ✗ → ✓ | Aucune boucle de réinitialisation. Le mur existe (la difficulté des secteurs dépasse le vaisseau), mais rien ne permet de le casser. |
| 5. Automatisation | ~ | Postes vacants pourvus automatiquement, fouille des épaves par les mineurs. Pas de saut automatique. |
| 6. Objectifs | ~ | Contrats (minutes), refontes (heures). Rien au-delà du Long-courrier. |
| 7. Retours | ✗ → ✓ | Pas de taux de production. Rapport d'absence réduit à une ligne de journal. |
| 8. Hors ligne | ~ | 4 h à 60 %, sans progression. |
| Punition de l'absence | ✗ | Coque détruite : 25 % de la cargaison perdue. Sans joueur, un vaisseau qui saute trop loin mourrait en boucle. |

## Phase 1 : fondations (faite)

- **Pilote automatique** (engagé par défaut) : la partie avance seule de secteur en secteur, en choisissant la destination la plus sûre.
- **Mur du pilote** : après une coque détruite, il attend que la puissance du vaisseau ait augmenté de 20 %. Une partie sans joueur ne meurt plus en boucle ; elle attend au mur avec ses ressources.
- **Recherche sans plafond**, coût géométrique ; les réductions (blindage, propulsion) deviennent multiplicatives pour ne jamais atteindre zéro.
- **Grands nombres abrégés**, **production par minute** au survol des ressources.
- **Absence prise en compte jusqu'à 8 h** (au lieu de 4).

Mesures (6 h simulées) : sans joueur, 1 coque détruite puis attente au mur du secteur 2 ; avec une décision toutes les 10 min, secteur 7 au mieux, plafond entre 4 et 6. Le mur est là, il manque le prestige.

## Phase 2 : prestige (faite)

**« Dériver dans le Vide »** (onglet OBJ, section « Le Vide ») : à partir du secteur 6, le joueur abandonne son vaisseau et repart d'un Moucheron neuf, contre des **éclats du Vide ◆**. Confirmation en deux clics (5 s).

- **Gain :** ◆ = ⌊(secteur record de la partie ÷ 4)²⌋ : 2 au secteur 6, 4 au 8, 9 au 12, 16 au 16, 25 au 20. Aller plus loin rapporte nettement plus.
- **Bonus permanent :** +25 % de production et de dégâts par ◆ gagné, au total ; la coque encaisse ÷√bonus. Dépenser des ◆ ne réduit pas le bonus.
  - Production concernée : minage, rations, raffinerie, atelier, fonderie, butin des pirates et des épaves, production hors ligne.
- **Remis à zéro :** secteur, vaisseau, salles, ressources, améliorations, recherche, contrats.
- **Conservé :** ◆, boutique, réglages, pilote automatique, journal, statistiques (nombre de prestiges, meilleur secteur).
- **Boutique du Vide** :

| Achat | Niveaux | Coût | Effet |
|---|---|---|---|
| Mémoire du Vide | 4 | 2, 4, 8, 16◆ | absence prise en compte +4 h par niveau (jusqu'à 24 h) |
| Courtier | 1 | 3◆ | contrats remplis encaissés automatiquement |
| Intendant | 1 | 5◆ | achète seul laser, canons et blindage, le moins cher d'abord, en gardant 25 % de réserve |
| Cale pleine | 10 | 1, 2, 3…◆ | ressources de départ : +200⛏ +60⚙ +4▲ +3⚒ par niveau |
| Vétérans | 2 | 4, 10◆ | les membres les plus expérimentés gardent nom, trait et compétences |
| Chantier du Vide | 3 | 2, 4, 6◆ | refontes −15 % par niveau (multiplicatif) |

**Mesures** (simulation accélérée, une décision toutes les 10 min, prestige quand le record ne bouge plus depuis 1 h, achats en boutique dès que possible) :

| Partie | Durée | Record | Secteur 6 atteint en | ◆ gagnés | Bonus au départ |
|---|---|---|---|---|---|
| 1 | 2,3 h | 6 | 1,3 h | 2 | ×1 |
| 2 | 2,7 h | 7 | 0,8 h | 3 | ×1,5 |
| 3 | 2,5 h | 9 | 0,5 h | 5 | ×2,3 |
| 4 | 1,8 h | 11 | 0,3 h | 7 | ×3,5 |
| 5 | 2,5 h | 14 | 0,2 h | 12 | ×5,3 |

Chaque partie va plus loin et plus vite que la précédente. Le premier prestige arrive en 2 à 4 h selon le hasard des secteurs.

Réglages dans `BAL` : `voidMin`, `voidDiv`, `voidBonus` ; boutique dans `VSHOP`.

## Phase 3 : finitions (faite)

- **Rapport de retour** : au retour d'une absence ou d'une pause de 5 minutes ou plus, une fenêtre résume la production, les secteurs regagnés et les contrats à encaisser. Un clic la ferme ; elle disparaît seule au bout d'une minute.
- **Progression du pilote pendant l'absence** : il regagne les secteurs déjà atteints dans la partie (le vaisseau les tient), un saut toutes les 5 minutes, en payant le carburant, sans dépasser son mur ni le prochain vaisseau amiral. Il ne découvre jamais de secteur nouveau hors ligne.
- **Paliers** : tous les 10 niveaux de laser, de canons ou de blindage, l'effet double (×2 au niveau 10, ×4 au 20…). Le journal annonce le palier.
- **Achat par lots** : ×1, ×10 (exactement dix niveaux, si on peut les payer) ou max (tout ce qui est payable), pour les améliorations et la recherche.
- **Temps avant achat** : à côté d'un bouton qu'on ne peut pas encore payer, durée estimée d'après la production de la dernière minute.
- **Sans fin** :
  - niveaux de salle sans plafond (au-delà du niveau 3, coût en pièces ×1,8 par niveau ; postes limités à 3) ;
  - refontes au-delà du Long-courrier : Mk II, Mk III… (coût de la dernière refonte × 2,5 à chaque fois, coque +80, rendement des salles +25 %).

**Mesures** (même boucle de prestige qu'en phase 2, 12 h) : records 6, 11, 14, 16 puis 19 ; secteur 6 atteint en 1,2 h, puis 0,8 h, 0,3 h et 0,2 h. Sans joueur, rien ne change : une coque détruite, puis attente au mur du secteur 2.
