# The Art of Rucking — static site (Option B)

Plain HTML, CSS and JavaScript. No build step, no dependencies.

```
index.html
css/styles.css
js/main.js
assets/img/      logo, portrait, hero, film poster, Sunday Funday photo, icons, share image
assets/video/    taor-film-720p.mp4 (18 MB web copy of the promo)
```

## Run it

Open `index.html`, or serve the folder: `npx serve .` / `python3 -m http.server`.
Deploy the folder as-is to any static host.

## To do before launch

Search the HTML for `TODO`. Each one is listed here:

Done after the 2026-11-28 meeting with Michael: class times (all by appointment), street address, email (info@theartofrucking.com), phone number removed, Free Workouts section removed, Sunday Funday added.

1. **Form delivery**: set `data-endpoint` on `#join-form` to a form backend that accepts a JSON POST. While it is empty, submitting opens the visitor's email app addressed to info@theartofrucking.com.
2. **Ruck guide link**: commented out in the film section; the link on the current site is broken.
3. **Captions**: add a `.vtt` captions file for the film and uncomment the `<track>` line.
4. **Photos**: the hero is now a slideshow. The first slide (`hero-*`) is a frame from the promo video; the other six are from Michael's Drive photo shoot: `hero-class-bands` (TAOR), `hero-crew-walk` (TAOR-30), `hero-coach-squat` (TAOR-11), `hero-crew-laugh` (TAOR-31), `hero-coach-form` (TAOR-10), `hero-thumbs-up` (TAOR-29). To add a slide, make 768/1280/1920 JPG + WebP copies and copy a `<picture class="hero__slide">` block in `index.html`. `film-poster-*` is still a video frame.
5. **Domain**: canonical, Open Graph and JSON-LD URLs assume `https://www.theartofrucking.com/`.
6. **info@ mailbox**: make sure info@theartofrucking.com actually receives mail before launch. The domain has no MX records yet.

## What's built in

- Semantic landmarks, one `h1`, ordered headings, skip link, visible focus styles
- Works without JavaScript (menu stays open, form falls back to `mailto:`)
- Responsive from 320 px up; mobile menu with `aria-expanded` and Escape to close
- WebP with JPG/PNG fallbacks, `srcset`/`sizes`, width and height on every image, lazy loading below the fold, hero preloaded
- Video loads nothing until play (`preload="none"`)
- Form: labels, autocomplete, inline errors, live status region, honeypot
- Title, meta description, canonical, Open Graph, `ExerciseGym` structured data
- Respects `prefers-reduced-motion`; print styles
- Design tokens as CSS custom properties at the top of `styles.css`

## Fonts

Loaded from Google Fonts (Anton, Saira Stencil One, Barlow). To drop the third-party request, download the three families as WOFF2, add `@font-face` rules, and remove the `<link>` tags.
