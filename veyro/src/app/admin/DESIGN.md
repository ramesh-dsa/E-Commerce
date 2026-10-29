# VEYRO Admin — Atelier Ops Design System

Runtime source of truth: `.admin-theme` in `src/app/globals.css`.
TypeScript mirror: `src/app/admin/tokens.ts`.
Primitives: `src/components/admin/ui`.

## Principles

1. One strong idea per screen. Operational density without visual noise.
2. Ink on paper. Warm neutral canvas, white surfaces, black type, one gold accent.
3. Gold marks attention and state. It is never a background for large areas.
4. Borders define structure. Shadows are almost absent.
5. Motion explains cause and effect only. No page transitions, parallax, or decorative animation.

## Tokens

| Role | Value |
| --- | --- |
| Canvas | `#FAFAF9` |
| Surface | `#FFFFFF` |
| Sunken / secondary | `#F5F5F4` |
| Hover | `#F0EFED` |
| Border | `rgba(17,17,17,0.08)` |
| Border strong | `rgba(17,17,17,0.12)` |
| Border hover | `rgba(17,17,17,0.18)` |
| Text primary | `#111111` |
| Text muted | `#78716C` |
| Text faint | `#A8A29E` |
| Primary | `#111111` |
| On primary | `#FFFFFF` |
| Accent | `#FCD017` |
| Accent ink | `#8A6A00` |
| Accent soft | `rgba(252,208,23,0.18)` |
| Success | `#15803D` |
| Warning | `#B45309` |
| Danger | `#DC2626` |
| Info | `#1D4ED8` |

Always consume these through CSS variables (`var(--admin-*)`) or `ADMIN_TOKENS`.
Never add a new hex value inside a component.

## Typography

- UI/body: Inter. Headings: Plus Jakarta Sans.
- Allowed sizes: 11, 12, 13, 14, 16, 20, 24, 28px.
- Weights: 400, 500, 600, 700. `800` is reserved for the wordmark.
- Headings: `-0.01em` tracking. Micro-labels: 11px, uppercase, `0.08em`–`0.14em`.
- Tables, metrics, money, dates: `tabular-nums`.

## Shape and spacing

- Card radius 12px, input/button/select 8px, inner item 6px, badge full.
- 1px border on every surface. Card shadow: `0 1px 2px rgba(17,17,17,0.04)`.
- Popover/dropdown shadow: `0 12px 32px -12px rgba(17,17,17,0.18)`.
- 4pt spacing grid. Page padding 24px desktop / 16px mobile.
- Sidebar 240px expanded, 68px collapsed. Table rows 44px. Controls 36px.
- Radii above 14px are not allowed on cards.

## Components

- `Button` — primary (ink), secondary (bordered), ghost, danger; sizes sm/md/lg; icon support.
- `IconButton` — 36px, requires `aria-label`.
- `Badge` — neutral, accent, primary, success, warning, danger, info; optional dot.
- `Card`, `CardHeader`, `CardBody` — 12px radius, token border, optional card shadow.
- `PageHeader` — title 24px, muted subtitle 13px, actions on the right, optional back link.
- `StatCard` — label 11px uppercase, value 24px tabular, optional delta.
- `Toolbar`, `Tabs`, `SegmentedControl` — 36px controls, 6–8px radii, gold only for active state.
- `Input`, `Textarea`, `Field`, `Select`, `Checkbox`, `Toggle` — 8px, 36px controls, gold focus ring.
- `Table` — 44px rows, 12px header, no zebra striping.
- `Modal`, `Drawer`, `ConfirmDialog` — solid scrim, 12px panel, no glass or blur.
- `EmptyState`, `Skeleton`, `StatusBadge` — shared, token-only.

## Interaction

- Focus: visible 2px ink ring with a 3px gold soft ring. Never remove focus styles.
- Hover: border darkening or `--admin-surface-hover` background. No lifts, glows, or scale.
- Active/selected: ink text plus controlled gold underline or gold soft fill.
- Icon-only controls: `aria-label` mandatory.
- Respect `prefers-reduced-motion`; only short opacity/translate feedback is allowed.

## Charts

- Ink line on neutral grid. Flat gold fill at low opacity; no gradients or glows.
- Legend markers use the same five palette values: ink, gold, warm gray, light gray, deep gold.
- Tooltips are solid surface, 8px radius, token border and popover shadow.

## Banned

Gradients, glassmorphism/backdrop blur, glow effects, purple/violet/indigo/fuchsia,
decorative icon colors, emoji, cards above 14px radius, oversized soft shadows,
zebra tables, rainbow charts, animated page transitions, parallax, filler copy
("beautiful", "amazing", "powerful"), and any hard-coded color outside the token layer.
