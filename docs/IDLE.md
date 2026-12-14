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
| 1. Progression sans le joueur | ✗ | Choix explicite : « une partie laissée seule ne progresse ni de secteur ni de vaisseau ». Les sauts sont uniquement manuels. |
| 2. Ordres de grandeur | ✗ | Valeurs de l'ordre de la centaine ou du millier ; aucun affichage abrégé. |
| 3. Pas de plafond | ✗ | Recherche limitée au niveau 5, salles au niveau 3, cinq formes de vaisseau. |
| 4. Mur et prestige | ✗ | Aucune boucle de réinitialisation. Le mur existe (la difficulté des secteurs dépasse le vaisseau), mais rien ne permet de le casser. |
| 5. Automatisation | ~ | Postes vacants pourvus automatiquement, fouille des épaves par les mineurs. Pas de saut automatique. |
| 6. Objectifs | ~ | Contrats (minutes), refontes (heures). Rien au-delà du Long-courrier. |
| 7. Retours | ✗ | Pas de taux de production. Rapport d'absence réduit à une ligne de journal. |
| 8. Hors ligne | ~ | 4 h à 60 %, sans progression. |
| Punition de l'absence | ✗ | Coque détruite : 25 % de la cargaison perdue. Sans joueur, un vaisseau qui saute trop loin mourrait en boucle. |

## Phase 1 : fondations (faite)

- **Pilote automatique** (engagé par défaut) : la partie avance seule de secteur en secteur, en choisissant la destination la plus sûre.
- **Mur du pilote** : après une coque détruite, il attend que la puissance du vaisseau ait augmenté de 20 %. Une partie sans joueur ne meurt plus en boucle ; elle attend au mur avec ses ressources.
- **Recherche sans plafond**, coût géométrique ; les réductions (blindage, propulsion) deviennent multiplicatives pour ne jamais atteindre zéro.
- **Grands nombres abrégés**, **production par minute** au survol des ressources.
- **Absence prise en compte jusqu'à 8 h** (au lieu de 4).

Mesures (6 h simulées) : sans joueur, 1 coque détruite puis attente au mur du secteur 2 ; avec une décision toutes les 10 min, secteur 7 au mieux, plafond entre 4 et 6. Le mur est là, il manque le prestige.

## Phase 2 : prestige (proposée)

**« Dériver dans le Vide »** : à partir du secteur 8, le joueur peut abandonner son vaisseau et repartir d'un Moucheron neuf, contre des **éclats du Vide ◆**.

- **Gain :** ◆ = ⌊(secteur max ÷ 4)²⌋ − ◆ déjà gagnés à partir de ce secteur. Un secteur plus profond rapporte nettement plus, ce qui pousse à aller loin avant de réinitialiser.
- **Effet passif :** chaque ◆ détenu donne +10 % de production et de dégâts (multiplicatif sur tout).
- **Ce qui est remis à zéro :** secteur, vaisseau, salles, ressources, niveaux d'amélioration et de recherche, contrats.
- **Ce qui est conservé :** ◆, améliorations achetées avec des ◆, réglages, statistiques. Option à trancher : garder un ou deux membres d'équipage (leurs compétences) comme « vétérans ».
- **Boutique du Vide** (◆ dépensés, effet permanent) :
  - absence prise en compte plus longtemps (8 h → 12 h → 24 h) et à meilleur rendement ;
  - encaissement automatique des contrats ;
  - achat automatique des améliorations (laser, canons, blindage) ;
  - ressources de départ, recrue de départ supplémentaire ;
  - refonte moins chère.
- **Fin de partie :** au-delà du Long-courrier, des niveaux de salle et de vaisseau sans fin (« Long-courrier +1, +2… ») pour que l'écart entre deux prestiges se compte en heures, pas en minutes.

## Phase 3 : finitions (proposée)

- **Rapport de retour** : fenêtre au retour, avec la production, les secteurs franchis et les contrats remplis.
- **Paliers** : tous les 10 niveaux d'une amélioration, son effet double.
- **Achat par lots** : ×1, ×10, max.
- **Temps avant achat** sur les boutons qu'on ne peut pas encore payer.
- **Progression hors ligne du pilote** : estimer les secteurs franchis pendant l'absence, plafonnés au mur.
