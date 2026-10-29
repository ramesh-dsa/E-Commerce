# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Design-conscious streetwear enthusiasts and modern shoppers across India seeking luxury-grade architectural silhouettes, heavyweight essentials, and elevated craftsmanship without inflated retail markups.

## Product Purpose

VEYRO is a direct-to-consumer architectural streetwear platform engineered for the modern Indian uniform. It provides a seamless, high-performance shopping experience for archival, heavyweight garments built to reject seasonal obsolescence.

## Positioning

Direct partnership with master garment mills in Tirupur, delivering 240+ GSM long-staple combed cotton luxury garments with zero middlemen markups. Every piece is engineered with obsessive structural drape and brutalist utility.

## Operating Context

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript.
- **Styling**: Tailwind CSS v4 with custom `@theme` tokens in `globals.css`.
- **Motion**: `motion/react` with strict 60fps hardware acceleration (transform and opacity only).
- **Surfaces**: High-contrast luxury storefront, cart drawer, wishlist drawer, product catalog, search modal, and admin/design-system guidelines.

## Capabilities and Constraints

- High-contrast visual hierarchy (Ink `#111111`, Gold `#FCD017`, strict neutral scale).
- Zero-geometry animation rule: never animate `top`, `left`, `width`, `height`, or `margin`.
- Strict shared component primitives (`ui/Button`, `ui/Badge`, `features/ProductCard`, `ui/Logo`).
- Full accessibility support (WCAG AA contrast, keyboard navigation, reduced motion support).

## Brand Commitments

- **Studio Voice**: Architectural, brutalist, and declarative.
- **Palette**: One Brand Colour Story (`#111111` Ink, `#FCD017` Gold, clean off-white `#F8F8F6`/`#F3F3F0`, obsidian `#050505`).
- **Typography**: Geist Sans + Geist Mono with geometric vector wordmark (`Logo` and `VeyroMark`).
- **Pillars**:
  1. `01` 240+ GSM Heavyweight Cotton.
  2. `02` Crafted in Tirupur Artisanal Mills.
  3. `03` Zero Middlemen, Radical D2C Value.

## Product Principles

1. **Built For The Archive**: Reject disposable seasonal trends; engineer durable structural drape.
2. **Architectural Brutalism**: Bold typographic scale, purposeful contrast, and zero decorative fluff.
3. **Restraint Over Clutter**: Eliminate AI-slop cliches (no side-tab borders, no generic nested cards, no bouncy easing).
4. **Uncompromising Performance**: Sub-second interactions, smooth GPU transitions, instant drawer feedback.

## Accessibility & Inclusion

- Minimum 4.5:1 text contrast on all text surfaces.
- Explicit keyboard focus rings using palette tokens (`focus-visible:ring-veyro-yellow`).
- Respect `prefers-reduced-motion` across all micro-interactions.
