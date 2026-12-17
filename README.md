# Devtrail

Devtrail is a local-first work journal for developers. Log a work session, see how much time you spent over the last seven days, and keep track of what shipped.

[Open the live demo](https://ahalpars.github.io/devtrail/)

## Run locally

Open `index.html` in a modern desktop browser. The app has no dependencies, build step, or backend.

To publish it as a GitHub Pages demo, push this folder to a repository. In the repository’s **Settings → Pages**, select **Deploy from a branch**, then choose your default branch and the `/ (root)` folder.

## Features

- Add, edit, and delete entries with a project, date, duration, status, and optional notes.
- Add tasks to a checklist and check or uncheck them as you work. Tasks and their completion state are saved in your browser.
- Start or pause a focus timer, then send the elapsed time to the entry form. A running timer survives a page reload.
- Restore Riverbend as your logged time reaches 25, 75, 150, and 250 minutes. Each milestone changes the illustration. Progress reflects your saved work entries and excludes sample entries.
- Hold the left mouse button and drag to rotate the 3D neighborhood. Scroll over the map to zoom. With the map focused, the arrow keys rotate it and plus or minus changes the zoom. Browsers without WebGL show the illustrated map.
- Earn one restoration credit per 25 minutes of logged work. Spend credits in any order on Orchard Park, the Footbridge, the Reed Beds, and the Night Market. Completed projects stay on the map if you edit your log. The credit balance still reflects the log, so shortened or deleted entries can delay the next purchase.
- See all-time totals and a daily chart for the last seven calendar days.
- Search titles, project names, and notes, or filter by status.
- Export all entries as a UTF-8 CSV.
- Explore the dashboard with sample entries and remove them when you’re ready.

Entries live in the browser’s `localStorage`. Each browser profile and site address has its own copy. Export a CSV before clearing the browser’s site data if you want to keep a record.

## Source

| File | Purpose |
| --- | --- |
| `index.html` | Dashboard and work entry dialog |
| `styles.css` | Responsive layout and chart styling |
| `app.js` | Entry editing, summaries, filters, storage, and CSV export |
| `world.js` | Restoration milestones and the Riverbend illustration |
| `world-3d.js` | WebGL terrain, landmarks, and camera controls |
