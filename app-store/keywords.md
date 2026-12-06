# App Store search metadata (from 1.13.3)

Decision of 6 December 2026: the game name may appear in the **text** metadata
(subtitle, keywords, description) as long as the listing says the app is
unofficial. The visuals stay clean: no game artwork, card names or the game name
in the icon or screenshot captions.

Apple's search reads the app name, the subtitle and the keywords field. The
description is not indexed, so the subtitle does the real work.

## Subtitle (Informations sur l'app, 30 characters max)

| Listing | Subtitle | Length |
| --- | --- | --- |
| English (US) | `Skull King score keeper` | 23 |
| French | `Compteur de points Skull King` | 29 |

## Keywords (iOS version → Keywords, 100 characters max)

| Listing | Keywords | Length |
| --- | --- | --- |
| English (US) | `king,skullking,score,scorekeeper,card game,tricks,bids,points,tally,pirate,counter,scoreboard` | 93 |
| French | `king,skullking,score,marqueur,jeu de cartes,plis,paris,points,pirate,compteur,classement,feuille` | 96 |

"Skull" comes from the name and "Skull King" from the subtitle, so the keywords
do not repeat them. `skullking` catches the one-word spelling.

## Risk

The app was rejected once under 4.1(a), and Guideline 2.3.7 forbids
third-party trademarks in keywords. Many listed score keepers use the name, but
that does not guarantee review approval. If Apple rejects for this reason, the
fallback is to move the game name out of the subtitle and keep `king` only.

Subtitle and keywords only change with a new version submission. Search
position is never guaranteed, especially for a recent app with few downloads.
