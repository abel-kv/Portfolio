# Portfolio Repository

This repository contains a TanStack Start + Vite app that redirects the site root to a standalone portfolio site stored in `public/portfolio`.

The portfolio itself is a static HTML/CSS/JavaScript project, while the app shell exists to serve and preview it inside the full repository.

## Overview

- Main app: TanStack Start with file-based routing
- Portfolio entry point: `public/portfolio/index.html`
- Root route: `src/routes/index.tsx` redirects to the portfolio page
- Styling and interactivity for the portfolio live in `public/portfolio/css/style.css` and `public/portfolio/js/script.js`

## Tech Stack

- React 19
- TanStack Start / TanStack Router
- Vite
- Tailwind CSS 4
- TypeScript
- Static HTML, CSS, and JavaScript for the portfolio pages

## Project Structure

```text
.
├── public/
│   └── portfolio/
│       ├── index.html
│       ├── assets/
│       ├── css/
│       └── js/
└── src/
    ├── routes/
    │   ├── __root.tsx
    │   └── index.tsx
    ├── components/
    ├── lib/
    └── styles.css
```

## Getting Started

1. Install dependencies.

   ```bash
   bun install
   ```

2. Start the development server.

   ```bash
   bun run dev
   ```

3. Open the app in the browser and it will redirect to the portfolio at `/portfolio/index.html`.

## Available Scripts

- `bun run dev` - start the local development server
- `bun run build` - create a production build
- `bun run preview` - preview the production build locally
- `bun run lint` - run ESLint across the repository
- `bun run format` - format the codebase with Prettier

## Working On The Portfolio

- Update the visible content in `public/portfolio/index.html`.
- Adjust layout and styling in `public/portfolio/css/style.css`.
- Edit portfolio interactions in `public/portfolio/js/script.js`.
- Replace or add static assets in `public/portfolio/assets/`.

## Notes

- `src/routes/routeTree.gen.ts` is generated and should not be edited by hand.
- The app route in `src/routes/index.tsx` intentionally redirects to the static portfolio so the portfolio is what users see first.
- If you add new route files under `src/routes/`, they will become available automatically through file-based routing.
