# Design System & Visual Specification

Inspired by the cozy winter-night aesthetic of `dreamymac.com`, adapted for Windows.

## 1. Color Palette

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--bg-night` | `#0a1322` | Primary deep winter night-sky background |
| `--bg-section-alt` | `rgba(255, 255, 255, 0.024)` | Alternating subtle section tint |
| `--glass-bg` | `rgba(255, 255, 255, 0.055)` | Frosted-glass cards, navbar, control tiles |
| `--glass-bg-hover` | `rgba(255, 255, 255, 0.09)` | Hover state for interactive glass surfaces |
| `--glass-border` | `rgba(255, 255, 255, 0.12)` | Subtle top-left glass rim highlight |
| `--text-heading` | `#f5ecdd` | Warm cream primary headings |
| `--text-body` | `#e9e3d8` | Soft warm off-white body copy |
| `--text-muted` | `#8c98ad` | Secondary labels, captions, trust notes |
| `--text-subtle` | `#b8c1d1` | Subtitles and descriptions |
| `--accent-amber` | `#f4c27e` | Eyebrow tags, italic heading emphasis, active toggles |
| `--cta-gradient` | `linear-gradient(135deg, #f7c27a 0%, #e8954a 48%, #c96a2e 100%)` | Primary action pill buttons |
| `--snow-white` | `#f4f8ff` | Snowflakes, snowdrifts, window snowcaps |
| `--frost-ice` | `rgba(210, 232, 255, 0.72)` | Frost overlay & crystalline highlights |

## 2. Typography

- **Display / Headings:** `Fraunces` (serif)
  - Mix upright `#f5ecdd` with italic `#f4c27e` for emphasis (e.g., *"Let it snow on your **Windows**."*).
  - Website Hero H1: `clamp(2.8rem, 6vw, 5.4rem)`
  - Section H2: `clamp(2rem, 4vw, 3.4rem)`
- **Body & UI:** `Inter` (sans-serif, `15px–17px` base)
- **Eyebrow Labels:** `Inter`, `11px–12px`, `font-weight: 600`, `letter-spacing: 0.14em`, `text-transform: uppercase`, color `#f4c27e`.

## 3. Surfaces, Elevation & Mac Liquid Glass

To achieve the **macOS Liquid Glass** look on Windows:
- **OS-Level Backdrop Blur:** Desktop control window uses Electron `backgroundMaterial: 'acrylic'` (Windows 11) with translucent dark-navy tint fallback (`rgba(10, 19, 34, 0.72)`) on Windows 10.
- **Liquid Glass Card / Panel:**
  ```css
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.13) 0%,
    rgba(255, 255, 255, 0.03) 45%,
    rgba(255, 255, 255, 0.07) 100%
  );
  backdrop-filter: blur(20px) saturate(1.8);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 20px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.28),
    inset 0 -1px 0 rgba(255, 255, 255, 0.05),
    0 24px 60px rgba(3, 8, 18, 0.55);
  ```
- **Control App Window:**
  - Compact Liquid Glass floating panel (`~440px × 620px`) with rounded corners, specular top-rim highlight, 3×3 feature toggle grid, Play actions bar, and tabs for **Effects**, **Weather**, **Wallpapers**, **Folders**, and **Settings**.

## 4. Motion & Cozy Feel

- Smooth `cubic-bezier(0.22, 1, 0.36, 1)` transitions (`200ms–350ms`).
- Subtle warm glow pulse on active toggles (amber dot + soft shadow).
- Respect `prefers-reduced-motion` on the website and provide a **Low-Power / Battery Mode** in the desktop app.
