---
name: Lumina Glyph
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#4a4455'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#7b7487'
  outline-variant: '#ccc3d8'
  surface-tint: '#732ee4'
  primary: '#630ed4'
  on-primary: '#ffffff'
  primary-container: '#7c3aed'
  on-primary-container: '#ede0ff'
  inverse-primary: '#d2bbff'
  secondary: '#00687a'
  on-secondary: '#ffffff'
  secondary-container: '#57dffe'
  on-secondary-container: '#006172'
  tertiary: '#843700'
  on-tertiary: '#ffffff'
  tertiary-container: '#aa4900'
  on-tertiary-container: '#ffdecf'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#eaddff'
  primary-fixed-dim: '#d2bbff'
  on-primary-fixed: '#25005a'
  on-primary-fixed-variant: '#5a00c6'
  secondary-fixed: '#acedff'
  secondary-fixed-dim: '#4cd7f6'
  on-secondary-fixed: '#001f26'
  on-secondary-fixed-variant: '#004e5c'
  tertiary-fixed: '#ffdbca'
  tertiary-fixed-dim: '#ffb690'
  on-tertiary-fixed: '#341100'
  on-tertiary-fixed-variant: '#783200'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  headline-xl:
    fontFamily: Geist
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Geist
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Geist
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
  body-md:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-mono:
    fontFamily: Space Mono
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  button:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  container-max: 1280px
  gutter: 24px
---

## Brand & Style

The design system is a high-contrast, professional adaptation of technical aesthetics for light-mode environments. It targets developers, data scientists, and creative technologists who require absolute clarity without sacrificing visual energy. 

The style is **Cyber-Minimalism**: a fusion of clean, Swiss-inspired layouts with the high-octane accents of futuristic interfaces. It evokes an emotional response of precision, high-speed performance, and "daylight" clarity. By stripping away the heavy shadows of traditional tech themes and replacing them with vibrant neon strokes against stark white surfaces, the UI feels both clinical and cutting-edge.

## Colors

This color palette prioritizes WCAG AAA legibility while retaining a "luminescent" quality through strategic accentuation.

- **Primary (Vibrant Purple):** Used for primary actions and active states. It provides a sophisticated bridge between the tech-centric cyan and the aggressive orange.
- **Secondary (Cyan):** Reserved for informational accents, progress indicators, and data visualization.
- **Tertiary (Orange):** Used sparingly for critical alerts, warnings, or high-priority CTAs to ensure they pop against the white canvas.
- **Surface & Backgrounds:** Use absolute white (`#FFFFFF`) for the base layer to maximize contrast. Sub-surfaces use a very light cool gray (`#F8FAFC`) to create subtle hierarchy.
- **Typography:** The neutral color is a deep Obsidian Blue-Black (`#0F172A`) to ensure maximum readability and a premium feel.

## Typography

The typography system leverages the technical precision of **Geist** for its primary communication. Its neutral, low-contrast letterforms ensure that the "high-contrast" nature of the design system doesn't become fatiguing.

To maintain the "Glyph" heritage, **Space Mono** is utilized for labels, metadata, and code snippets. This provides a structural, engineered feel to the interface. All headlines utilize tight letter spacing to appear more "locked-in" and architectural.

## Layout & Spacing

The layout utilizes a **12-column fluid grid** for desktop, transitioning to a **4-column grid** for mobile. 

- **Grid Logic:** Elements are aligned to a strict 4px baseline grid. 
- **Density:** The design system favors high-information density. Margins are kept wide (24px on desktop) to provide breathing room, but internal component padding is tight to maintain a technical, efficient aesthetic.
- **Reflow:** On tablet, gutters shrink to 16px. On mobile, horizontal margins are 16px to maximize screen real estate for content.

## Elevation & Depth

This design system eschews traditional soft shadows in favor of **Tonal Layering** and **Hard-Edge Depth**.

- **Layers:** Depth is communicated by shifting background colors from White (`#FFFFFF`) to Off-White (`#F1F5F9`).
- **Outlines:** Instead of ambient shadows, components use 1px solid borders. For inactive states, borders are a faint gray (`#E2E8F0`). For active or hovered states, they "light up" using the Primary or Secondary brand colors.
- **Glassmorphism:** Used sparingly for sticky navigation bars or overlays. A high-strength backdrop blur (20px) with a 70% opaque white tint ensures content remains legible over complex backgrounds.

## Shapes

The shape language is disciplined and geometric. 

- **Corner Radius:** A consistent "Soft" (0.25rem) radius is applied to almost all elements to prevent the UI from feeling overly aggressive or "sharp."
- **Pills:** Only used for status indicators (chips) or specific toggle elements to distinguish them from functional buttons.
- **Interactive States:** On hover, buttons do not just change color; they should feel "active" through a slight 2px offset or the appearance of a high-contrast bottom border, mimicking a physical click-plate.

## Components

- **Buttons:** Primary buttons are solid Primary Purple with White text. Secondary buttons use a "Ghost" style: 1px borders in Neutral, switching to Cyan on hover.
- **Input Fields:** Use a subtle `#F8FAFC` background with a bottom-only 2px border. When focused, the border transforms into a Primary Purple stroke.
- **Chips:** Utilize the "Pill" shape with a light tint of the accent color (e.g., 10% opacity Cyan background with 100% opacity Cyan text).
- **Cards:** No shadows. Defined by a 1px `#E2E8F0` border. On hover, the border color shifts to the Primary color and the background shifts to `#FFFFFF`.
- **Data Tables:** High-density, using `label-mono` for headers. Rows are separated by thin 1px horizontal lines; zebra-striping is avoided to maintain the clean, minimalist aesthetic.