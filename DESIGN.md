# Design Brief

## Direction
Dragon Wind — Mystical archive of The Embassy Forum. Ancient forest-meets-cosmos aesthetic: deep forest-green darkness lit by gold dragon fire. Modification keeps the established identity; new work adds a dense admin Backup & Restore surface consistent with the existing editorial system.

## Tone
Deep forest-green (#001612) with rich gold (#d3bc47) ornamental accents — candlelight illuminating ancient dragon manuscripts. Emerald-green (#499359) for interactive highlights. The admin section reads as the same archive, just tooling-focused.

## Differentiation
Gold-bordered editorial cards on a deep green-tinted dark background evoke ancient dragon lore archives. The admin Backup & Restore panel reuses the same gold/emerald language so tooling feels native to the archive, not bolted on.

## Color Palette

| Token      | OKLCH            | Role                                          |
| ---------- | ---------------- | --------------------------------------------- |
| background | 0.134 0.024 152.2| Deep forest-green base (dark)                 |
| foreground | 0.818 0.116 83.5 | Rich gold text — primary content color        |
| card       | 0.19 0.028 150.5 | Lifted card / admin panel surfaces            |
| primary    | 0.818 0.116 83.5 | Rich gold — buttons, borders, CTAs            |
| accent     | 0.527 0.134 149.0| Emerald-green — links, interactive highlights |
| muted      | 0.22 0.03 149    | Subtle surfaces, restore dropzone fill        |
| success    | 0.55 0.14 149    | Backup/restore success confirmation           |
| destructive| 0.55 0.22 25     | Restore-confirm danger emphasis               |

## Typography

- Display: Fraunces — Editorial serif for headings, hero text, and section titles (dragon-scale weight)
- Body: DM Sans — Clean, highly readable sans-serif for paragraphs and UI
- Mono: JetBrains Mono — Code and metadata timestamps (backup/restore timestamps)
- Scale: hero `text-6xl md:text-7xl font-bold tracking-tight`, h2 `text-4xl md:text-5xl font-bold tracking-tight`, label `text-xs font-semibold tracking-widest uppercase`, body `text-base leading-relaxed`

## Elevation & Depth
Editorial depth through layered shadow hierarchy: cards with left gold (4px) border and subtle lifted shadow, hero with prominent shadow-lift, emerald glow on accent elements. Admin panels use a tighter `shadow-panel` (1px + 6px) to separate tooling from editorial cards.

## Structural Zones

| Zone       | Background        | Border                  | Notes                                                         |
| ---------- | ----------------- | ----------------------- | ------------------------------------------------------------- |
| Header     | bg-background     | border-b border-accent  | Sticky nav, gold links on dark green                          |
| Hero       | bg-background     | left-4 border-primary   | Full-width War Threads hero (3-column grid, newest first)     |
| Grid       | bg-background     | —                       | 2-column layout: left (Healing Forums + ZTE Frank), right (Base Rules + Dragon Wind Blog); mobile: single-column |
| Cards      | bg-card           | left-4 border-primary   | Editorial gold-border panels, link to detail pages           |
| Admin      | bg-card           | border border-border    | `panel-admin` cards, `shadow-panel`; Backup & Restore section |
| Dropzone   | bg-muted/40       | border-2 dashed accent  | `dropzone-restore` upload target for restore file            |
| Ticker     | bg-background     | border-t border-accent  | Bottom news ticker (up to 20 entries, 300 chars each)        |
| Footer     | bg-background     | border-t border-accent  | Branding and footer content                                   |

## Spacing & Rhythm
Large gaps between section blocks (gap-8 md:gap-12) for breathing room. Cards use p-6 with gold left-borders (border-l-4 border-primary). Admin Backup & Restore uses tighter p-5 panels with gap-4 for information density.

## Component Patterns

- Buttons: Primary `bg-primary text-primary-foreground rounded-lg hover:opacity-90` (emerald-green button with dark green text); destructive `bg-destructive text-destructive-foreground` for restore-confirm
- Cards: `bg-card shadow-editorial` with left gold border (border-l-4 border-primary), `p-6 rounded-lg`, link to detail page
- Admin panels: `panel-admin` (`bg-card border rounded-lg shadow-panel p-5`) for Backup & Restore
- Links: `text-accent hover:text-primary` (emerald-green, hover gold)
- Badges: `bg-muted text-muted-foreground rounded-full px-3 py-1 text-xs font-semibold`
- Focus: `shadow-accent-ring` on interactive elements
- Glow: `shadow-glow` on accent/emerald highlights
- Success: `text-success` / `bg-success/10` for completed backup/restore feedback

## Motion

- Entrance: Cards fade-in staggered on page load (transition-smooth, 400–500ms); admin section uses `animate-fade-in` (0.35s)
- Hover: Editorial cards lift (hover:shadow-lift hover:-translate-y-0.5)
- Ticker: Continuous horizontal scroll (animate-marquee, 30s linear)
- All motion respects prefers-reduced-motion: reduce

## Constraints

- All colors via OKLCH CSS variables, never raw hex or RGB
- Text always uses high-contrast foreground (gold #d3bc47 on green #001612)
- Gold accent (#d3bc47) used for primary actions, borders, and ornamental accents
- Emerald-green (#499359) used for interactive highlights, links, and secondary structure
- No full-page gradients; depth via layered shadows and card surface treatments
- Background hue stays in 148–152° green-teal family
- Admin Backup & Restore is admin-only, behind login; restore is destructive and gated behind a confirmation step

## Signature Detail
Gold-bordered left edge on editorial cards echoes the dragon's gold-scaled outline from the logo. The admin Backup & Restore panel keeps this gold/emerald language but tightens to a dashed-emerald dropzone and `shadow-panel` elevation — tooling that feels native to the archive, protecting the four content areas from reinstall wipes.
