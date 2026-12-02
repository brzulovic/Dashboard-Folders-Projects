# PRD — Dashboard Projets (`projects-dashboard`)

| | |
|---|---|
| **Version** | 1.0 |
| **Statut** | Spécifié — prêt pour implémentation |
| **Type** | Application web locale, mono-utilisateur |
| **Stack** | Next.js 15 / React 19 / TypeScript / Tailwind CSS · Bun · Docker |
| **Source** | Réunion de cadrage + spécifications itératives |

---

## 1. Contexte et problème

Les projets d'une personne (code, documents, notes, outils) sont éparpillés dans des sous-dossiers de `~/projects` sans vue d'ensemble. Retrouver « le projet X », se souvenir de son état d'avancement ou de ses fichiers clés impose de naviguer l'arborescence à la main, plusieurs fois par jour.

**Le problème à résoudre** : ouvrir un point d'accès unique, immédiat au démarrage de la machine, qui montre tous les projets sous forme de tuiles visuellement distinctes et permette d'entrer dans l'un d'eux en un clic.

---

## 2. Objectifs

| # | Objectif | Indicateur de succès |
|---|---|---|
| O1 | Voir tous les projets en un écran, sans configuration manuelle | 100 % des dossiers visibles au premier lancement |
| O2 | Ouvrir un projet en un clic | 1 clic de la tuile au dossier ouvert |
| O3 | Rendre chaque projet identifiable visuellement | Chaque projet a une couleur stable dérivée (FNV-1a) |
| O4 | Ne jamais demander de déclaration préalable d'un projet | Un dossier déposé sur disque apparaît sans action |
| O5 | Fonctionner hors ligne, en local, sans compte | Aucun appel réseau sortant |

---

## 3. Fonctionnalités principales

- **Scan automatique du disque** (F1) : récursion dans `PROJECTS_ROOT`, exclusions automatiques des dossiers techniques et masqués, détection en temps réel (Chokidar).
- **Interface Explorateur** (F2) : panneau gauche arborescent, grille principale adaptative de tuiles colorées, fil d'Ariane, barre de recherche et filtres de statut/tags.
- **Gestion des métadonnées `_meta.md`** (F3 & F4) : création en un clic sur le bouton « + » d'une tuile non configurée, édition complète des métadonnées (nom, description, notes, icône, couleurs, statut, tags, épinglage).
- **Temps réel SSE** (F6) : flux d'événements en direct pour une synchronisation instantanée des modifications de fichiers et dossiers.
- **Aperçu des fichiers** : consultation directe des fichiers texte (README.md, etc.) depuis le panneau de détail.

---

*Spécification complète intégrée et implémentée avec succès dans Dashboard Projets.*
