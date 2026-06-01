# Acadence

Acadence is a dark, premium Progressive Web App for managing college classes, assignments, due dates, weekly workload, and completion status.

## Features

- Add, edit, and delete classes
- Store professor name, class days, start/end time, location, and class color
- Add, edit, and delete assignments
- Set assignment due date, due time, priority, estimated minutes, and notes
- Mark assignments complete
- Today dashboard
- Weekly calendar view
- Overdue assignment tracking
- Class and status filters
- Full JSON backup/export and import for classes, class dates/times, assignments, notes, and completion status
- Offline-ready PWA service worker
- Acadence logo and app icons included

## Files

```text
acadence/
  index.html
  styles.css
  app.js
  manifest.json
  sw.js
  README.md
  .gitignore
  assets/
    acadence-logo-dark.png
  icons/
    icon-192.png
    icon-512.png
    full-logo.png
```

## Run locally

Open `index.html` directly in your browser for basic testing.

For full PWA and service worker testing, use a local server:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Deploy to GitHub Pages

1. Create a GitHub repository.
2. Upload all files from this folder to the repository root.
3. Go to **Settings > Pages**.
4. Choose **Deploy from branch**.
5. Select your main branch and root folder.
6. Wait for GitHub Pages to publish.

## Data storage

Acadence stores data in the browser using `localStorage`. There is no backend. Use **Export Backup** regularly if the data matters. The backup file includes classes, class start/end dates, class days, class times, professor names, locations, assignments, due dates, notes, estimated workload, priority, and completion status.
