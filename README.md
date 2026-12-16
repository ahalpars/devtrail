# Devtrail

Devtrail is a local-first work journal for developers. Log a work session, see how much time you spent over the last seven days, and keep track of what shipped.

## Run locally

Open `index.html` in a modern desktop browser. The app has no dependencies, build step, or backend.

To publish it as a GitHub Pages demo, push this folder to a repository. In the repository’s **Settings → Pages**, select **Deploy from a branch**, then choose your default branch and the `/ (root)` folder.

## Features

- Add, edit, and delete entries with a project, date, duration, status, and optional notes.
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
