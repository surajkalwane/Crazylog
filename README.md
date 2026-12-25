# CrazyLog — Personal Digital Diary

[**Live Demo**](https://crazylog.ai.studio) · [Source code](https://github.com/surajkalwane/Crazylog)

CrazyLog is a personal digital diary for capturing everyday experiences, thoughts, moods, and memorable moments. It combines date-based journaling with mood and activity context, calendar and timeline views, and personal review tools.

## Features

- Create and edit journal entries associated with dates.
- Record mood, energy, sleep, water, notes, gratitude, emotions, and activity tags.
- Mark memorable entries as Best Days.
- Browse entries through calendar and timeline-oriented views.
- Review journaling activity and summaries through insights views.
- Customize themes and mood-pack presentation.
- Add custom activity tags and undo supported delete actions.
- Export backups as JSON and journal content as Markdown; import JSON backups.
- Installable Progressive Web App with browser-local data storage.

## Sample data

On a fresh browser, the demo loads example journal entries so the calendar and insights can be previewed. These are sample records, not personal activity. Journal entries are stored locally in the browser.

## Tech stack

- React 19 and TypeScript
- Vite 8
- Tailwind CSS 4
- IndexedDB with localStorage fallback for browser-local persistence
- PWA tooling and browser APIs

## Run locally

Requirements: Node.js compatible with the installed Vite version and npm.

```bash
git clone https://github.com/surajkalwane/Crazylog.git
cd Crazylog
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Quality checks

```bash
npm run typecheck
npm test
npm run build
```

## Data and privacy notes

Journal content is stored in the browser using IndexedDB where available, with a localStorage fallback. The reviewed implementation does not establish server-side account synchronization. Export a JSON backup before clearing browser data or changing devices.

## Project status

This is an independently developed portfolio project. The public demo is hosted through Google AI Studio.
