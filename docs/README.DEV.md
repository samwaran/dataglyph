# Dataglyph — Developer Notes

This repository now contains a minimal Vite + React + Tailwind scaffold that renders the project brief from `docs/dataglyph_project_brief_prd.md`.

Local commands

Install dependencies:

```
npm install
```

Run development server:

```
npm run dev
```

Create production build:

```
npm run build
```

Preview production build locally:

```
npm run preview
```

Vercel

The repo includes `vercel.json` which tells Vercel to run `npm run build` and serve the `dist` folder. On first deploy, Vercel will automatically install dependencies.

Notes

- The original logo image is kept at `src/assets/logo.png`.
- Tailwind is configured to scan `./docs` so future markdown/html there can be referenced.
