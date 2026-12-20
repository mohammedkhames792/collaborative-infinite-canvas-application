# Lumina — Infinite Canvas Workspace

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-Static%20Build-646CFF?style=flat&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/State-Zustand-111827?style=flat)](https://zustand-demo.pmnd.rs/)

A local-first visual workspace for brainstorming, planning, and mapping ideas directly in the browser. Built with a custom SVG/DOM canvas renderer (no React Flow dependency), **Lumina** persists demo accounts, workspaces, folders, canvases, and preferences in `localStorage` with zero backend or database required.

> **Important:** Authentication and collaboration are client-side simulations for demonstration only. There is no server, database, email delivery, real-time sync, or production-grade security. Do not use real passwords or sensitive information.

---

## Table of Contents

- [Demo Account](#demo-account)
- [Live Demo](#live-demo)
- [Screenshots & Preview](#screenshots--preview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Data & Storage Limits](#data--storage-limits)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Author](#author)

---

## Demo Account

- **Email:** `demo@lumina.app`
- **Password:** `Demo1234`

Click **Use demo account** on the sign-in screen for instant access. Because email delivery is simulated, password reset codes are displayed directly inside the app.

---

## live demo

[Open the live demo](https://collaborative-infinite-canvas-appli.vercel.app/)

---

## Screenshots & Preview

|                  Dashboard (Dark Mode)                   |                   Dashboard (Light Mode)                   |
| :------------------------------------------------------: | :--------------------------------------------------------: |
| ![Dashboard Dark](public/screenshots/dashboard-dark.jpg) | ![Dashboard Light](public/screenshots/dashboard-light.jpg) |

|                       Management Panel                       |                 Auth / Canvas View                 |
| :----------------------------------------------------------: | :------------------------------------------------: |
| ![Management Panel](public/screenshots/management-panel.jpg) | ![Auth Canvas](public/screenshots/auth-canvas.jpg) |

|                                    Dashboard (Mobile)                                    |                                 Auth (Mobile)                                  |
| :--------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------: |
| <img src="public/screenshots/dashboard-mobile.jpg" alt="Dashboard Mobile" width="240" /> | <img src="public/screenshots/auth-mobile.jpg" alt="Auth Mobile" width="240" /> |

---

## Features

- **Infinite Canvas Engine:** Smooth pan, zoom, grid snapping, minimap, multi-selection, resize/rotate handles, and touch gestures powered by a custom SVG/DOM renderer.
- **Rich Element Toolkit:** Sticky notes, text blocks, shapes, arrows, frames, embedded images, connectors, and comment pins.
- **Editing & History:** Undo/redo, copy/paste, cut, duplicate, lock/unlock, layer ordering, and full keyboard shortcut support.
- **Organization & Templates:** Workspaces, folders, recent canvases, search, starring, and nine editable starter templates.
- **Import & Export:** Validated local JSON import/export (never overwrites an existing canvas) plus PNG export.
- **Themes & Simulated Collaboration:** Light/dark themes, responsive sidebar, simulated presence, comments, invitations, and activity feed.
- **Local Auth Flows:** Demo sign-in plus local account registration and simulated reset flows.

---

## Tech Stack

| Category                   | Technology                          | Notes                                                |
| :------------------------- | :---------------------------------- | :--------------------------------------------------- |
| **UI & Build**             | React 19, TypeScript (strict), Vite | Hash-based routing for static hosting (e.g., Vercel) |
| **Styling**                | Tailwind CSS 4                      | Configured via the Vite plugin                       |
| **State Management**       | Zustand                             | Domain stores with browser persistence               |
| **Forms & Validation**     | React Hook Form + Zod               | Client-side schema validation                        |
| **Motion, Icons & Toasts** | Framer Motion, Lucide React, Sonner | Transitions, iconography, notifications              |
| **Canvas Renderer**        | Custom SVG / DOM                    | Zero React Flow dependency                           |

---

## Data & Storage Limits

- **Browser-Scoped Persistence:** Workspaces, canvases, simulated auth state, and UI preferences stay in the current browser only—no cross-device or multi-user sync.
- **Resetting Data:** Open **Profile → Reset local data** to clear Lumina's stored browser data.
- **File Constraints:** Images larger than **20 MB** are rejected. JSON imports are capped at **25 MB** and must include embedded image data rather than remote image URLs.
- **Backups:** If browser storage is full or blocked, local saves may fail—export important canvases as JSON backups regularly.

---

## Keyboard Shortcuts

| Shortcut                     | Action                                     |
| :--------------------------- | :----------------------------------------- |
| `V` / `H`                    | Select / hand tool                         |
| `S` / `T`                    | Sticky note / text                         |
| `R` / `O` / `D` / `Y`        | Rectangle / circle / diamond / triangle    |
| `A` / `L` / `F` / `C` / `M`  | Arrow / line / frame / connector / comment |
| `Ctrl/Cmd + Z` / `Shift + Z` | Undo / redo                                |
| `Ctrl/Cmd + C/X/V`           | Copy / cut / paste                         |
| `Ctrl/Cmd + D`               | Duplicate selection                        |
| `Ctrl/Cmd + K`               | Open search                                |
| `Ctrl/Cmd + S`               | Save now                                   |
| `Delete` / `Backspace`       | Delete selection                           |
| `Space + drag`               | Pan the canvas                             |
| `Shift + 1`                  | Fit content to screen                      |
| `?`                          | Show all shortcuts                         |

---

## Project Structure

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

Getting Started
Prerequisites
Node.js 20.19+ and npm

Install & Run
Bash
npm ci
npm run dev
Verification & Production Build
Bash
npm run typecheck
npm test
npm run build
npm run preview

## 👨‍💻 Developer

**Mohamed Khamis** — Front-End Developer

[![GitHub](https://img.shields.io/badge/GitHub-Account-181717?style=flat&logo=github)](https://github.com/mohammedkhames792)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Profile-0A66C2?style=flat&logo=linkedin)](https://www.linkedin.com/in/mohamed-khamis-b50485270/)
[![Portfolio](https://img.shields.io/badge/Portfolio-Website-0F172A?style=flat&logo=google-chrome)](https://my-portfolio-three-lemon-10.vercel.app/)
```
