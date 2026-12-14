# Lumina — Infinite Canvas Workspace

Lumina is a polished, local-first visual workspace for brainstorming, planning, and mapping ideas. It runs entirely in the browser and stores demo accounts, workspaces, canvases, and preferences in `localStorage`.

> **Important:** Authentication and collaboration are simulations for demonstration only. There is no server, database, email delivery, real-time sync, or production-grade security. Do not use real passwords or sensitive information.

## Features

- Infinite canvas with pan, zoom, grid snapping, minimap, selection, resize/rotate handles, and touch gestures.
- Sticky notes, text, shapes, arrows, frames, images, connectors, and comment pins.
- Undo/redo, copy/paste, duplicate, lock, layer ordering, and keyboard shortcuts.
- Workspaces, folders, recent canvases, search, starring, and nine editable templates.
- Local JSON import/export and PNG export. Imports are validated and never overwrite an existing canvas.
- Light and dark themes, responsive sidebar, simulated presence, comments, invitations, and activity feed.
- Demo sign-in and local account registration/reset flows.

## Demo account

- **Email:** `demo@lumina.app`
- **Password:** `Demo1234`

Use the **Use demo account** button on the sign-in screen for a quick start. The reset code is shown in the app because the email flow is simulated.

## Tech stack

- React 19, TypeScript (strict mode), and Vite
- Tailwind CSS 4 via the Vite plugin
- Zustand for local state and persistence
- React Hook Form + Zod for form validation
- Framer Motion, Lucide React, and Sonner
- A custom SVG/DOM canvas renderer (no React Flow dependency)

## Getting started

Requires Node.js 20.19+ and npm.

```bash
npm ci
npm run dev
```

Useful checks and production commands:

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

The production build is written to `dist/`. The app uses hash-based navigation, so it can be hosted as a static Vite site (including Vercel) without server-side routes.

## Data and limits

- Workspaces, canvases, auth simulation, and UI preferences are saved in this browser only. They do not sync across devices or users.
- Use **Profile → Reset local data** to erase Lumina's browser-stored data.
- Images larger than 20 MB are rejected. JSON imports are limited to 25 MB and must contain embedded image data rather than remote image URLs.
- If browser storage is blocked or full, local saving may fail; export important canvases as JSON backups.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `V` / `H` | Select / hand tool |
| `S` / `T` | Sticky note / text |
| `R` / `O` / `D` / `Y` | Rectangle / circle / diamond / triangle |
| `A` / `L` / `F` / `C` / `M` | Arrow / line / frame / connector / comment |
| `Ctrl/Cmd + Z` / `Shift + Z` | Undo / redo |
| `Ctrl/Cmd + C/X/V` | Copy / cut / paste |
| `Ctrl/Cmd + D` | Duplicate selection |
| `Ctrl/Cmd + K` | Open search |
| `Ctrl/Cmd + S` | Save now |
| `Delete` / `Backspace` | Delete selection |
| `Space + drag` | Pan the canvas |
| `Shift + 1` | Fit content to screen |
| `?` | Show all shortcuts |

## Project structure

```text
src/
├── components/     Shared UI components
├── features/       Auth, canvas, collaboration, dashboard, layout, templates
├── hooks/          Canvas interactions and app hooks
├── lib/            Canvas actions, import/export, validation, geometry
├── services/       Local storage, simulated auth, templates, mock collaboration
├── stores/         Zustand domain stores
├── types/          Shared TypeScript types
└── utils/          Formatting and geometry helpers
```
