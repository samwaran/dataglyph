---
name: Obsidian Glyph
colors:
  surface: '#0b1326'
  surface-dim: '#0b1326'
  surface-bright: '#31394d'
  surface-container-lowest: '#060e20'
  surface-container-low: '#131b2e'
  surface-container: '#171f33'
  surface-container-high: '#222a3d'
  surface-container-highest: '#2d3449'
  on-surface: '#dae2fd'
  on-surface-variant: '#cbc3d7'
  inverse-surface: '#dae2fd'
  inverse-on-surface: '#283044'
  outline: '#958ea0'
  outline-variant: '#494454'
  surface-tint: '#d0bcff'
  primary: '#d0bcff'
  on-primary: '#3c0091'
  primary-container: '#a078ff'
  on-primary-container: '#340080'
  inverse-primary: '#6d3bd7'
  secondary: '#4cd7f6'
  on-secondary: '#003640'
  secondary-container: '#03b5d3'
  on-secondary-container: '#00424e'
  tertiary: '#4ae176'
  on-tertiary: '#003915'
  tertiary-container: '#00a74b'
  on-tertiary-container: '#003111'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#e9ddff'
  primary-fixed-dim: '#d0bcff'
  on-primary-fixed: '#23005c'
  on-primary-fixed-variant: '#5516be'
  secondary-fixed: '#acedff'
  secondary-fixed-dim: '#4cd7f6'
  on-secondary-fixed: '#001f26'
  on-secondary-fixed-variant: '#004e5c'
  tertiary-fixed: '#6bff8f'
  tertiary-fixed-dim: '#4ae176'
  on-tertiary-fixed: '#002109'
  on-tertiary-fixed-variant: '#005321'
  background: '#0b1326'
  on-background: '#dae2fd'
  surface-variant: '#2d3449'
typography:
  headline-lg:
    fontFamily: Hanken Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-md:
    fontFamily: Hanken Grotesk
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  data-label:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.05em
  data-value:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  headline-lg-mobile:
    fontFamily: Hanken Grotesk
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 64px
  gutter: 20px
  margin: 32px
---

## Brand & Style

The design system is engineered for high-density data environments where precision meets a futuristic, "cyber-noir" aesthetic. It targets data scientists, developers, and analysts who require a tool that feels like a professional terminal but operates with modern fluidness.

The visual style is a fusion of **Minimalism** and **Glassmorphism**, specifically tailored for dark-mode environments. It utilizes deep "obsidian" surfaces to reduce eye strain, punctuated by high-vibrancy "neon" accents that draw focus to critical data points. The interface relies on thin, precise strokes and subtle background blurs to create a sense of depth and technical sophistication without visual clutter.

## Colors

The palette is anchored by a deep obsidian background to establish a void-like space for data. 

- **Primary (Electric Purple):** Used for primary actions, active states, and the primary data series.
- **Secondary (Cyan):** Used for secondary data series and informational accents.
- **Tertiary (Toxic Green):** Reserved for success states, "go" actions, and tertiary data points.
- **Neutral (Slate/Charcoal):** Provides the structural framework, using varying opacities for glass effects.

Interactive elements should leverage a subtle glow (outer glow) using the accent color's hex with 20-30% opacity to simulate light emission on a glass surface.

## Typography

This design system employs a dual-font strategy to balance legibility with a high-tech character. 

**Hanken Grotesk** is used for the structural UI—navigation, headings, and descriptive text—to maintain a professional, modern feel. 

**JetBrains Mono** is utilized for all data-related strings, including axis labels, coordinates, code snippets, and input values. This reinforces the "dataglyph" concept, making the data feel like a core part of the machine's output. Labels should often be set in uppercase with slight tracking (letter-spacing) to enhance the technical look.

## Layout & Spacing

The layout follows a **Fixed Grid** model for the sidebar controls and a **Fluid Grid** for the central chart canvas. 

- **Desktop:** 12-column grid. Sidebars are fixed at 320px. The central workspace expands to fill remaining space.
- **Tablet:** 8-column grid. Sidebars collapse into a drawer or bottom sheet.
- **Mobile:** 4-column grid. Emphasis is placed on the chart preview, with settings hidden behind a modal configuration layer.

The spacing rhythm is based on a 4px baseline, but defaults to 16px (sm) and 24px (md) for most component relationships to ensure the UI feels airy and "clean" despite the dark color palette.

## Elevation & Depth

Hierarchy is achieved through **Glassmorphism** and **Tonal Layers**. 

1. **Base Layer:** The darkest obsidian (`#020617`).
2. **Surface Layer:** Translucent charcoal (`#1E293B` at 60% opacity) with a 12px backdrop blur.
3. **Interactive Layer:** Elements have a 1px solid stroke (white at 10% opacity) to define edges.

Instead of traditional drop shadows, this design system uses **Accent Glows**. When an element is active or hovered, it emits a soft, diffused glow in its respective accent color (e.g., a cyan glow for a secondary button). This creates the illusion of a backlit interface.

## Shapes

The shape language is "Soft" yet precise. A standard corner radius of 4px (`rounded-sm`) is applied to most UI elements like buttons and inputs to keep the look sharp and technical. Larger containers like cards or chart areas use 8px (`rounded-lg`) to provide a subtle structural soften. 

Data points in charts (nodes) should be perfect circles with a secondary "halo" ring to emphasize their interactive nature.

## Components

- **Buttons:** Primary buttons use a solid gradient of Primary to Secondary colors. Ghost buttons use a 1px border with the JetBrains Mono font for the label.
- **Inputs:** Dark obsidian backgrounds with a 1px "ghost border." On focus, the border glows with the Primary color.
- **Chips/Tags:** Small, pill-shaped elements with low-opacity background tints of the accent colors and high-contrast text.
- **Cards/Panels:** Utilize the glassmorphic style—semi-transparent with a 1px top-border highlight to simulate light catching the edge of a glass pane.
- **Charts:** Lines should be thin (1.5px to 2px) with a subtle "neon path" glow. Grid lines must be very faint (5-10% opacity white) to remain secondary to the data.
- **Switches/Toggles:** Use the "Toxic Green" for the active state to provide a clear, high-contrast visual cue of "System ON."