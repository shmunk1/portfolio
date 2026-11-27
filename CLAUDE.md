# Portfolio — Thomas Eïto

Portfolio perso (marketing, UX/UI, product building), en recherche d'alternance à Bordeaux. HTML / CSS / JS pur, sans build. En ligne : https://shmunk1.github.io/portfolio/ (GitHub Pages). Réponds en français.

## Où sont les choses
- `index.html` : accueil (hero, parcours, projets `#work`, à propos, compétences, hobbies, contact). Styles : `css/style.css`, scripts : `js/main.js`.
- Une page d'étude de cas par projet : `yeat-archive.html`, `saint-archive.html`, `uzi-archive.html`, `oikos105.html`, `ags-basket.html`, `yeat-insta.html`.
- Version anglaise dans `en/` (mêmes noms de fichiers). **Toute modif de texte se fait dans les deux langues.**
- Médias : `images/<projet>/` en `.webp` (images) et `.mp4` (captures vidéo). Polices locales dans `fonts/`, CV dans `docs/CV.pdf`.

## Ajouter un projet
1. Copier une page d'étude de cas existante, en FR et en `en/`.
2. Mettre les médias dans `images/<projet>/` (webp, léger).
3. Ajouter la carte dans `#work` de `index.html` et `en/index.html`.
4. Ajouter les deux URL dans `sitemap.xml`, et mettre à jour les balises meta/og de la page.

## Règles
- Garder le style existant (fond `#0b0b0b`, polices Anton / Schibsted Grotesk / JetBrains Mono). Respecter `prefers-reduced-motion`.
- Images en webp, texte alternatif sur chaque image.
