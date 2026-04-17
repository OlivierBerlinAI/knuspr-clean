# knuspr-clean

A Firefox extension that cleans up the [knuspr.de](https://www.knuspr.de/) shopping experience.

## Screenshots

<table><tr>
<td><img src="docs/screenshot1.png" alt="Disabled nav menus — Inspiration, Marken and Rezepte dropdowns are blocked"></td>
<td><img src="docs/screenshot2.png" alt="Auto-selected unit price sort and hidden trade banners"></td>
</tr></table>

## Features

- **Auto-sort by unit price** — automatically selects "Preis pro Einheit aufsteigend" on every category page, including after SPA navigation
- **Disable hover/click menus** — prevents the Inspiration, Marken, and Rezepte nav dropdowns from opening and overlaying the page content
- **Hide trade banners** — removes the promotional banner carousel from category pages
- **Filter unwanted brands** — hides articles whose brand appears in `brands-blocklist.json` (edit the file and reload the extension)

## Installation

1. Clone or download this repo
2. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on...**
4. Select the `manifest.json` file from this folder

The extension stays active until Firefox is restarted. To make it permanent, the extension would need to be signed via [addons.mozilla.org](https://addons.mozilla.org/en-US/developers/).

## Files

| File | Description |
|------|-------------|
| `manifest.json` | Extension manifest (Manifest V2) |
| `content.js` | Content script — sort automation and menu disabling |
| `style.css` | CSS overrides — hides dropdowns and banners |
| `brands-blocklist.json` | List of brand names whose articles should be hidden |
| `icon.png` | Extension icon |
