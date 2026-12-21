# Changelog

All notable changes to **Dataglyph** are documented in this file.

## [V2.1 Alpha] - 2026-12-22

### Added
- **Multi-Series Data & CSV Import/Export**
  - Support for up to 6 real data series with per-series names, colors, and editable values.
  - CSV/TSV paste and file upload modal with sample datasets, live table preview, and CSV export.
- **Undo / Redo Workflow**
  - Header Undo/Redo buttons with disabled states and keyboard shortcuts (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, and `Ctrl+Y`).
  - Debounced stateless in-memory history stack (up to 50 entries) that groups rapid typing edits and skips interception inside form inputs.
- **Presentation Elements Inside SVG**
  - Optional **Subtitle** rendered cleanly below the chart title.
  - Optional **Source Caption** rendered bottom-left inside the SVG (opposite the `"created with Dataglyph"` watermark).
  - Toggleable **Reference Lines** supporting Average, Median, Trendline (linear regression), and Custom threshold values with custom colors and labels.
- **Number Formatting Controls**
  - Prefix, suffix, and decimal precision (`Auto`, `0`, `1`, `2`) controls with a live preview badge.
  - Applied consistently across axes, value labels, hover tooltips, doughnut center totals, reference line badges, and auto-calculated floating metric badges.
- **Upgraded Exports & Interactive Canvas**
  - Export popover supporting PNG, JPG, standalone SVG download, Copy PNG to Clipboard, transparent PNG option, and aspect ratio presets (`Auto`, `16:9`, `4:3`, `1:1`, `2:1`).
  - Interactive hover tooltips, crosshairs, and toggleable value labels (interactive-only overlays excluded from exports).
- **SEO & Social Metadata**
  - Added description and Open Graph meta tags (`og:title`, `og:description`) to `index.html`.
- **Vercel Deployment Configuration**
  - Updated `vercel.json` to modern Vite SPA hosting (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`, and SPA fallback rewrite).
  - Added `.env.example` confirming zero environment variables are required.

### Changed
- **Header Cleanup**
  - Removed the `V1.0 BETA` badge from the application header.
- **Chart Category & Type Controls**
  - Replaced the header Chart Category `<select>` with a custom styled dropdown menu with proper spacing and active checkmark to fix text/arrow overlap.
  - Moved the chart subtype selector out of the header and into the top of the **Data Settings** panel as **Type**.
- **Full Light/Dark Theme Synchronization**
  - Added class-based Tailwind dark variant (`@custom-variant dark`) in `src/index.css`.
  - Toggling Light/Dark mode now also switches the chart canvas background between pure white (`#ffffff`) and dark (`#0B0C10`) so downloaded charts match the selected theme.
  - Updated the `Stark Light` canvas preset to pure white (`#ffffff`).
- **Live Aspect Ratio Sizing**
  - Linked the live chart preview container directly to the selected export aspect ratio (`16:9`, `4:3`, `1:1`, `2:1`, `Auto`) so exported charts fill the full frame without letterbox margins and keep watermarks/captions pinned to the true corners.
- **Standalone Runtime & Dependency Cleanup**
  - Removed all external AI SDK, API key, and scaffolding references from `README.md`, `vite.config.ts`, `metadata.json`, `.env.example`, and removed unused leftover docs/assets so Dataglyph runs 100% client-side with no API keys required.
  - Removed unused server and animation dependencies (`express`, `dotenv`, `@types/express`, `tsx`, `motion`) and deduplicated `vite` into `devDependencies`.
  - Synced `package.json` (`dataglyph@2.1.0-alpha`) and `package-lock.json` versions for clean, reproducible Vercel builds.
  - Updated `clean` script in `package.json` to remove `dist` only.

### Fixed
- Fixed horizontal bar axes, stacked/stream area band paths, bar-axis overlap, clipped floating metric badges, and light-mode contrast across headers, dropdowns, and sidebar controls.
- Fixed SVG background rectangle sizing during export to match the exact `viewBox` dimensions.
- Fixed URL Share state recovery to preserve subtitle, source caption, number formatting, and reference lines without polluting Undo/Redo history.
