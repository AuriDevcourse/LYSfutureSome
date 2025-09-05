# TechBBQ Image Generator — Everything You Need

This single spec is all you need to fully replicate or adapt the app elsewhere. It consolidates purpose, required files, assets, design rules, code knobs to turn, and step‑by‑step adaptation instructions.

Use it to retheme for a new event/brand by swapping images, changing font(s), and moving text/cutouts.

---

## 1) What the app does
- __Goal__: Generate a composited 1500×1500 image consisting of a background, a user’s profile image placed behind a PNG overlay cutout, and text (name + job/company) with word wrapping.
- __User flow__:
  1) Upload profile photo
  2) Pick overlay mode (e.g., Attending/Speaking)
  3) Adjust scale and position of the photo
  4) Enter text (name + job/company), click Update Text
  5) Download final image as high‑quality JPG

---

## 2) Files you need to run it
- __Core__
  - `index.html`
  - `app.js`
  - `styles.css`
- __Assets__
  - Background image (optional — solid color fallback exists)
  - One or more PNG overlays with transparency for the cutout
- __Fonts__
  - Google Fonts link in `index.html` or local files in `font/` with `@font-face`

Folder layout example:
- `index.html`
- `app.js`
- `styles.css`
- `images/` → `background.jpg`, `attending.png`, `speaking.png`
- `font/` → optional `.ttf/.woff2`

---

## 3) Key configurable knobs (what to change in `app.js`)
These constants control the layout/branding. Adjust them to fit a new design.

- __Canvas size__
  - `CANVAS_WIDTH`, `CANVAS_HEIGHT` (default 1500×1500)
- __Assets__
  - `BACKGROUND_IMAGE = './images/bg1.jpg'`
  - `OVERLAY_IMAGES = { attending: './images/attending.png', speaking: './images/speaking.png' }`
- __Profile image area (where the uploaded photo is drawn)__
  - `PROFILE_X`, `PROFILE_Y` → top‑left of the square area
  - `PROFILE_SIZE` → width=height of the square area (the image is centered inside it, then offset by sliders)
- __Text (name + job/company)__
  - `FONT_FAMILY` (e.g., 'Archivo Expanded')
  - `FONT_SIZE` (name size)
  - `FONT_WEIGHT` (name weight)
  - `TEXT_X`, `TEXT_Y` (anchor point for the name)
  - Job/company font is set where text is drawn (see `drawTextOnOverlay()` and `downloadCanvas()`) — change weight/size there (e.g., `300 50px`)
- __Wrapping width / right margin__
  - Wrapping calls use `maxWidth = CANVAS_WIDTH - TEXT_X - 90`.
  - Adjust the `90` to a different right margin or compute a fixed `maxWidth`.
- __Controls__
  - Scale slider limits: `min=0.1`, `max=4.0`, `step=0.05`
  - Position sliders: default `-400..400` for both X and Y
- __Download__
  - Filename: `'techbbq-profile.jpg'` inside `downloadCanvas()`

Tip: There’s an older duplicate `drawOverlay()` near the top of `app.js` referencing `OVERLAY_IMAGE` (undefined). The later `drawOverlay()` is the one in use. Safe to remove the older one to keep code clean.

---

## 4) How the rendering works (mental model)
- __Three canvases__:
  - Background canvas (`bgCanvas`) → background color or image
  - Overlay canvas (`overlayCanvas`) → overlay PNG + text
  - Main canvas (`#main-canvas`) → final composition target
- __Pipeline__:
  1) Draw background on `bgCanvas` (or fallback color)
  2) Draw uploaded profile image at `PROFILE_X/PROFILE_Y` with scaling and slider offsets
  3) Draw overlay PNG and text on `overlayCanvas`
  4) Composite `overlayCanvas` onto the main canvas
- __Download__: A temporary canvas reproduces the visible state (background + profile + overlay + text) and exports high‑quality JPG.

---

## 5) Step‑by‑step to adapt for a new brand/design
1) __Add assets__
   - Put your new background (optional) and overlay PNG(s) in `images/`.
   - Overlays must be full‑canvas PNGs with transparent cutout where the photo should show through.

2) __Point code to the new images__ (`app.js`)
   - Set `BACKGROUND_IMAGE` to your background path, or keep fallback color.
   - Update `OVERLAY_IMAGES` for each mode you need.

3) __Align the profile photo with the cutout__ (`app.js`)
   - Adjust `PROFILE_X`, `PROFILE_Y`, `PROFILE_SIZE` so the rendered photo lines up perfectly with the transparent hole in your overlay.
   - Use the scale + position sliders in the UI to verify alignment.

4) __Move and restyle text__ (`app.js` + `index.html` font link)
   - Update `TEXT_X`, `TEXT_Y` for the starting position of the name.
   - Update `FONT_FAMILY`, `FONT_SIZE`, `FONT_WEIGHT` for the name.
   - Update job/company font where text is drawn (`drawTextOnOverlay()` and `downloadCanvas()`), e.g., `overlayCtx.font = '300 50px ...'`.
   - Change the Google Fonts `<link>` in `index.html` if you switch to another font family.

5) __Adjust wrap width / margin__ (`app.js`)
   - Change the `- 90` right margin or pass a fixed `maxWidth` to `wrapText(...)`.

6) __Optional: Output size & on‑screen preview__
   - Change `CANVAS_WIDTH/HEIGHT` for output resolution.
   - Match `.canvas-container` sizes in `styles.css` for a correct aspect ratio preview.

7) __Test and export__
   - Try long names/job titles to confirm wrapping.
   - Ensure the overlay PNG sits above the photo and text is readable.
   - Click Download and verify the JPG matches the preview.

---

## 6) Design rules (defaults you can replace)
- __Font__: `'Archivo Expanded'` for name/headlines (loaded in `index.html` via Google Fonts). You can swap to any other font.
- __Colors__: Text color is white `#f2f2f2` by default; background fallback is `#2c3e50`.
- __Layout__: Default 1500×1500 canvas; profile area 450×450 at `(1050,1050)`; text starts near left side `(80,340)` with 90px right margin.
- __Z‑order__: Background → Profile photo → Overlay PNG + Text.

---

## 7) Minimal checklist for replication
- __Files present__: `index.html`, `app.js`, `styles.css`, `images/` assets, optional `font/`.
- __Paths correct__: `BACKGROUND_IMAGE`, `OVERLAY_IMAGES` point to existing files.
- __Profile area aligned__: `PROFILE_X/Y/SIZE` matches overlay cutout.
- __Text positioned__: `TEXT_X/Y`, font sizes/weights updated.
- __Wrapping width__/margin correct for your design.
- __Download tested__: Output JPG name and quality as desired.

---

## 8) Quick mapping from spec to code
- __Background__: `BACKGROUND_IMAGE`, `imageCache.background`, drawn in `draw()` / `redrawMainCanvas()`.
- __Overlay__: `OVERLAY_IMAGES[...]`, loaded into `imageCache[type]`, drawn in `drawOverlay()`.
- __Text__: `drawTextOnOverlay()` for preview; duplicated in `downloadCanvas()` for final export.
- __Profile image__: Uploaded → scaled/positioned in `redrawMainCanvas()` using `PROFILE_X/Y/SIZE`, `profileScale`, `profileX`, `profileY`.
- __Controls__: Inputs and sliders wired in `initApp()` and listeners for `#scaleControl`, `#positionX`, `#positionY`, `#updateText`.
- __Export__: `downloadCanvas()` composes and triggers download.

---

## 9) Pitfalls and tips
- __Overlay PNG must be full‑size__ and align to the same canvas dimensions as your app (e.g., 1500×1500). If you switch to 1080×1080 or 1920×1080, update both the PNG and `CANVAS_WIDTH/HEIGHT`.
- __Font loading__: If you change fonts, ensure they’re loaded before drawing; use Google Fonts `<link>` or local `@font-face`.
- __Duplicate `drawOverlay()`__: Remove/ignore the early unused function to avoid confusion.
- __Large images__: The upload handler resizes huge images for performance; keep as is unless you need raw originals.

---

## 10) What to change for a new brand (TL;DR)
- Put new overlay PNG(s) and optional background into `images/`.
- Update `BACKGROUND_IMAGE`, `OVERLAY_IMAGES`.
- Tune `PROFILE_X`, `PROFILE_Y`, `PROFILE_SIZE` to match the new cutout.
- Set `TEXT_X`, `TEXT_Y`, `FONT_FAMILY`, `FONT_SIZE`, `FONT_WEIGHT`; update job/company font where drawn.
- Adjust wrap width/right margin if needed.
- Test and export.
