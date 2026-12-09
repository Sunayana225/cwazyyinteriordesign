# Alvéo Luxury Design Skill

## Philosophy
Alvéo is not a tool. It is an atelier. Every pixel must feel like walking into a Bond Street showroom where nothing is for sale — everything is commissioned.

## Color System
- Background: `#0c0a09` (warm black, not cold `#000`)
- Surface: `#1c1917` (charcoal with warmth)
- Elevated: `#292524`
- Border: `rgba(168, 162, 158, 0.12)` (whisper-thin warm grey)
- Text primary: `#fafaf9` (warm white)
- Text secondary: `#a8a29e` (warm stone)
- Accent: `#c9a87c` (aged brass)
- Accent hover: `#d4b896`
- Success: `#78716c` (muted stone, never bright green)
- Error: `#991b1b` with `rgba(153, 27, 27, 0.1)` background

## Typography
- Headlines: `font-family: 'Cormorant Garamond', 'Playfair Display', Georgia, serif;` — elegant, high contrast
- Body: `font-family: 'Inter', system-ui, sans-serif;` — clean, invisible
- Tracking: headlines `-0.02em`, body `0`
- Line height: headlines `1.1`, body `1.6`
- Scale: use `clamp()` for fluid sizing
  - Hero: `clamp(3rem, 8vw, 7rem)`
  - H2: `clamp(2rem, 4vw, 3.5rem)`
  - Body: `16px` base

## Spacing
- Base unit: `4px`
- Sections: `clamp(80px, 12vh, 160px)` vertical padding
- Components: `24px` minimum internal padding
- Never use `8px` or `12px` — always `16px`, `24px`, `32px`, `48px`, `64px`

## Borders & Radii
- Buttons: `2px` radius (sharp but not brutalist)
- Cards: `4px` radius
- Large surfaces: `8px` radius max
- Border width: `1px` always, never `2px`
- Use `border-color: rgba(168, 162, 158, 0.12)` for subtle definition

## Shadows
- Never use drop shadows for elevation. Use borders and background shifts.
- If shadow is unavoidable: `0 1px 2px rgba(0,0,0,0.3)` only.

## Animation
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` for entrances
- Duration: `0.6s` for major transitions, `0.3s` for micro
- Stagger: `0.08s` between items
- Use `transform` and `opacity` only
- Respect `prefers-reduced-motion`

## Elevation Strategy
Instead of shadows, use:
1. Background color shift (surface → elevated)
2. Subtle border appearance
3. Scale `1.01` on hover
4. Opacity shifts on inactive elements

## Interactive States
- Hover: `background` lightens by 4%, `border-color` increases opacity
- Active/pressed: `scale(0.995)`, `opacity: 0.9`
- Focus: `outline: 1px solid #c9a87c`, `outline-offset: 2px`
- Disabled: `opacity: 0.3`, no cursor change needed

## Images & Media
- All images: `grayscale(20%)` by default, `grayscale(0%)` on hover
- Image captions: `font-style: italic`, `color: #a8a29e`
- Loading: skeleton with `background: linear-gradient(90deg, #1c1917 25%, #292524 50%, #1c1917 75%)`

## Form Elements
- Inputs: `background: #0c0a09`, `border: 1px solid rgba(168,162,158,0.2)`, `border-radius: 2px`
- Focus: `border-color: #c9a87c`
- Labels: `font-size: 11px`, `text-transform: uppercase`, `letter-spacing: 0.08em`, `color: #a8a29e`
- Placeholder: `color: rgba(168,162,158,0.4)`

## Buttons
- Primary: `background: #c9a87c`, `color: #0c0a09`, `border-radius: 2px`
- Secondary: `background: transparent`, `border: 1px solid rgba(168,162,158,0.3)`, `color: #fafaf9`
- Ghost: `background: transparent`, `color: #a8a29e` → hover: `color: #fafaf9`
- Padding: `14px 28px` minimum
- Font: `12px`, `uppercase`, `letter-spacing: 0.1em`

## Scrollbar
- `width: 6px`
- Track: `transparent`
- Thumb: `rgba(168,162,158,0.2)` → hover: `rgba(168,162,158,0.4)`

## Selection
- `background: rgba(201, 168, 124, 0.3)`
- `color: inherit`

## Patterns to AVOID
- No gradients (unless subtle image overlay)
- No neon colors
- No drop shadows on cards
- No rounded corners above `8px`
- No bright primary colors (blue, green, red)
- No system default fonts for headlines
- No `box-shadow` for elevation
- No `!important` in CSS
