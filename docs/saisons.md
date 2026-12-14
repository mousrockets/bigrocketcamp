# Saisons de Rocket League

Rocket League change de saison compétitive à peu près tous les trois mois. L'app compte les peaks, le défi de la saison et les stats saison par saison : elle doit savoir quand chaque saison commence.

## Ce qui dépend de la saison

Une seule source : la liste `seasonStarts` de `src/lib/season.ts`, une ligne par saison (`{ number, start }`, en UTC). La saison en cours s'en déduit (`currentSeason()`) : la dernière saison commencée.

- **Peaks de saison** (cartes de L'équipe) : `src/lib/rank-source.ts` repart de zéro au premier relevé de rang d'une nouvelle saison, et garde le meilleur MMR d'avant la saison (« peak all time » du défi) : dans les tables des rangs pour la saison en cours, et une ligne par saison dans `season_start_bests`, que le défi d'une saison passée relit.
- **Défi de la saison** (Défis) : la saison en cours, et les saisons passées par leur adresse.
- **Page Stats** : le choix des saisons, et la mention « (en cours) ».
- **Historique** : `src/lib/season-mmr.ts` range chaque relevé de MMR dans sa saison d'après son heure.
- **Club fictif** : `scripts/dev-seed.ts` calcule les peaks de la saison en cours.

## À chaque nouvelle saison

Le rappel : chaque lundi, `.github/workflows/season-reminder.yml` ouvre l'issue « Saison N de Rocket League : inscrire sa date » quand la dernière saison inscrite a commencé il y a dix semaines ou plus, sauf si elle est déjà ouverte. On peut aussi le lancer à la main (Actions → Season reminder → Run workflow).

1. Dès que Psyonix annonce la date (teaser, actualité du jeu, notes de patch), ajouter la ligne de la saison à `seasonStarts`, avec la source et la date de vérification dans le commentaire. Une ligne ajoutée à l'avance prend effet à l'heure dite, sans autre déploiement.
2. L'heure : Psyonix lance chaque saison à 9 h, heure du Pacifique. C'est 16:00 UTC quand la Californie est à l'heure d'été (de mars à début novembre), 17:00 UTC sinon. Si une heure officielle est publiée, elle l'emporte.
3. Une heure corrigée après coup : l'historique et le défi suivent, ils relisent la liste à chaque calcul. Les peaks de saison déjà enregistrés en base ne se recalculent pas.
4. Rien d'autre à faire dans l'app : peaks, défi et stats changent de saison tout seuls.

## Si la saison n'est pas ajoutée à temps

L'app continue de croire à l'ancienne saison : les relevés de la nouvelle saison montent le peak de l'ancienne, le meilleur MMR d'avant la saison n'est pas gardé, et Défis et Stats restent sur l'ancienne saison. Une fois la ligne ajoutée, l'historique se range de nouveau correctement ; le meilleur MMR d'avant la saison est pris au premier relevé suivant, et peut alors contenir des relevés de la nouvelle saison.

## Le collecteur

La mise à jour de saison du jeu remet le Stats API de Rocket League à ses valeurs d'origine (`PacketSendRate=0`) : le jeu n'envoie plus les tableaux de match. Le collecteur (depuis sa version 0.8.2) le règle de nouveau à son démarrage et à chaque lancement du jeu. S'il a dû le refaire pendant que le jeu tournait, il affiche « Relance Rocket League » et envoie une notification : il suffit de relancer le jeu une fois. Un collecteur plus ancien ne le refait qu'à son démarrage : il faut alors relancer le collecteur, puis le jeu.
