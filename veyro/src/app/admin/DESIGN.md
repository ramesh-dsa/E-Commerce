# VEYRO Admin — Apple Design System

## Philosophy
Calm, precise, typographic. Inspired by App Store Connect, macOS Settings, and Apple Store checkout.

## Color Palette
- Canvas: `#f5f5f7`
- Surface: `#ffffff`
- Text Primary: `#1d1d1f`
- Text Muted: `#6e6e73`
- Border: `#d2d2d7`
- Border Strong: `#86868b`
- Accent/Primary: `#0071e3`
- Primary Hover: `#0066cc`
- Success: `#34c759`
- Warning: `#ff9500`
- Danger: `#ff3b30`

## Typography
- UI: "SF Pro Text", -apple-system, BlinkMacSystemFont, Inter, sans-serif
- Display/Headings: "SF Pro Display", -apple-system, BlinkMacSystemFont, "Inter Tight", Inter, sans-serif
- Scale: 11, 12, 13, 14, 15, 17, 20, 24, 28, 34px
- Weights: 400 body, 500 controls, 600 headings/values
- Tracking: -0.01em body, -0.02em headings
- Numbers: tabular-nums

## Layout
- Sidebar: 260px expanded, 72px collapsed, grouped nav with uppercase group labels (11px/600)
- Top bar: 52px
- Content: max-width 1280px, 24px padding
- Cards: 18px radius, 1px border #d2d2d7, subtle shadow
- Tables: 48px rows, hairline separators, no vertical lines

## Components (src/components/admin/ui/)
- Button (primary/secondary/ghost/destructive/link)
- Card, CardHeader, CardTitle, CardDescription
- Input
- Table primitives
- Badge
- PageHeader

## Anti-Slop Checklist
- [x] Apple palette only (no gold outside logo)
- [x] No gradients/glassmorphism/glow
- [x] Hairline separators over heavy containers
- [x] Type-driven hierarchy
- [x] Row actions as quiet buttons
- [x] Sentence case labels
- [x] Proper focus states
