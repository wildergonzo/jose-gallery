# José Art Gallery

A static art gallery website showcasing the oil and watercolor paintings of
**José Gonzales Guzmán**, a Bolivian painter known for his landscape and rural
scenes.

## Live site

The gallery is published via GitHub Pages:

**https://wildergonzo.github.io/jose-gallery/**

- Gallery: https://wildergonzo.github.io/jose-gallery/
- About the artist: https://wildergonzo.github.io/jose-gallery/acerca.html

## Structure

- `index.html` — page and controls of the 3D gallery room. Site text is in Spanish.
- `assets/js/room.js` — the room itself: what hangs where, drawing (plain WebGL, no libraries), and movement.
- `acerca.html` — artist biography, exhibitions, and education. `about.html` redirects here.
- `assets/js/gallery.js` — list of paintings (titles, sizes) and the full-size viewer.
- `images/fulls/` — full-resolution paintings.
- `images/mid/` — 1400px copies shown in the 3D room.
- `images/thumbs/` — gallery thumbnails.
- `images/profile.jpg` — artist profile photo.
- `assets/` — CSS, JavaScript, fonts, and Sass sources.

## Running locally

This is a static site with no build step. Serve the folder with any static file server
(opened straight from disk, browsers block the 3D room from using the images), for example:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Source

Repository: https://github.com/wildergonzo/jose-gallery

Gallery template based on work by @ajlkn.
