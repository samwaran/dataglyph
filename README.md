# Dataglyph

An interactive, client-side chart builder and data visualization editor with real-time preview, multi-series editing, CSV import/export, custom styling, and crisp SVG/PNG/JPG exports.

Dataglyph runs 100% in the browser with no backend server, database, or API keys required.

## Features

- **Chart Types:** Line (Simple, Multiple, Compound, Curved, Stepped, Dashed), Area (Simple, Overlapping, Stacked, Stream, Spline), Bar (Vertical, Horizontal, Grouped, Stacked, Floating), and Pie (Simple, Doughnut, Exploded, 3D, Nested).
- **Multi-Series & CSV Import/Export:** Up to 6 data series with per-series colors, CSV/TSV paste or file upload with live table preview, sample datasets, and CSV export.
- **Presentation Controls:** Title, subtitle, bottom-left source caption, floating metric badges, number formatting (prefix, suffix, decimal precision), and toggleable reference lines (average, median, linear trendline, custom threshold).
- **Undo / Redo & Shareable URLs:** In-memory undo/redo stack (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl+Y`) and stateless URL-encoded chart state sharing.
- **Theme Synchronization:** Seamless Light and Dark modes synchronized with the chart canvas background.
- **High-Resolution Exports:** Export as PNG (with optional transparent background), JPG, standalone SVG, or copy PNG directly to the clipboard across `Auto`, `16:9`, `4:3`, `1:1`, and `2:1` aspect ratios.

## Run Locally

**Prerequisites:** Node.js (v20+)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```
4. Preview the production build locally:
   ```bash
   npm run preview
   ```

No environment variables are required.

## Deploy to Vercel

Dataglyph includes a preconfigured `vercel.json` for Vite SPA hosting:

1. Push the repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Vercel automatically detects `vercel.json` (`buildCommand: npm run build`, `outputDirectory: dist`, and SPA fallback rewrite).
4. Deploy — no environment variables or serverless configuration needed.

## License

MIT — see [LICENSE](./LICENSE).
