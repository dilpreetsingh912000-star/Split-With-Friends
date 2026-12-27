---
name: "Lavender Mist"
description: "Airy lilac-wash minimalism with frosted white cards, deep plum accents, and crisp obsidian contrast pills for Split with friends."
---

## Overview

Lavender Mist is the visual system for **Split with friends**, a mobile-first group trip expense tracker built for friends travelling together in India. Inspired by soft lilac-to-ivory atmospheric gradients, frosted white cards, and high-contrast obsidian-and-plum pills, it keeps rupee math effortless to scan on a phone with generous 48px+ tap targets.

## Colors

Every color has a clear job so balances and actions read at a glance:

- **Primary (`#5E3A7A` / `on-primary: #FFFFFF`)**: Deep plum for key highlights, active states, and the "Total spent" hero card.
- **Primary Container (`#EBE0F5` / `on-primary-container: #2A123D`)**: Soft lilac tint for category icon badges, selected friend chips, and atmospheric top washes.
- **Secondary (`#16131C` / `on-secondary: #FFFFFF`)**: Obsidian contrast for the primary floating CTA ("Add expense") and the "Your net" balance card.
- **Surface (`#F6F2FA` / `on-surface: #1B1722`)**: Warm lilac-mist page background with deep plum-charcoal body text.
- **Surface Container Low (`#FFFFFF`) & Surface Container (`#EFE9F6`)**: Crisp white cards and expense rows, with soft lilac-tinted hover/grouped containers.
- **On-Surface Variant (`#5C546A`) & Outline (`#DCD2E8`)**: Muted metadata ("Paid by Aarav · Split 5 ways") and subtle 1px card borders.
- **Success (`#15803D` / `success-container: #DCFCE7` / `on-success-container: #14532D`)**: Money owed to you ("Owed ₹4,240", "Gets back").
- **Danger (`#B91C1C` / `danger-container: #FEE2E2` / `on-danger-container: #7F1D1D`)**: Money someone owes ("Owes ₹2,410") and destructive/error states.

```yaml
colors:
  primary: "#5E3A7A"
  on-primary: "#FFFFFF"
  primary-container: "#EBE0F5"
  on-primary-container: "#2A123D"
  secondary: "#16131C"
  on-secondary: "#FFFFFF"
  surface: "#F6F2FA"
  on-surface: "#1B1722"
  surface-container-low: "#FFFFFF"
  surface-container: "#EFE9F6"
  on-surface-variant: "#5C546A"
  outline: "#DCD2E8"
  success: "#15803D"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  danger: "#B91C1C"
  danger-container: "#FEE2E2"
  on-danger-container: "#7F1D1D"
```

## Typography

**Plus Jakarta Sans** handles display rupee totals, screen titles, and card headings (always with `tabular-nums` for `₹` amounts). **Inter** handles metadata, input labels, and status pills for crisp legibility on 390px phone screens.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.35px
  headline-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.1px
```

## Layout & Spacing

Mobile-first single column (`max-w-md` centered) built on a strict **4px** base grid with `16px` (`gutter-lg`) page margins, `12px` (`gutter-md`) between stacked rows, and `24px` (`gutter-xl`) between major sections. Sticky bottom CTAs use `pb-28` on `<main>` so content never hides behind the dock.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 28px
  page-margin: 16px
```

## Elevation & Depth

Cards sit on `surface-container-low` (`#FFFFFF`) with a crisp `1px` `outline` border (`#DCD2E8`) and soft ambient elevation (`shadow-sm` / `shadow-md`). Avoid heavy drop shadows paired with dark borders.

## Shapes

Pill-inspired softness throughout:

- **Buttons & Status Pills (`full`, `9999px`)**: Full capsule shape for primary CTAs, friend chips, and balance badges.
- **Hero Summary Cards (`lg`, `24px` / `xl`, `28px`)**: Generous corners for the Total Spent and Net Balance cards.
- **List Rows & Inputs (`DEFAULT`, `16px`)**: Friendly rounded rectangles for expense rows, friend balance rows, and form inputs.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  lg: 24px
  xl: 28px
  full: 9999px
```

## Component Styles

- **Buttons**: Primary CTAs are `h-14` (`56px`) full-pill obsidian (`bg-secondary text-on-secondary`) or deep plum (`bg-primary text-on-primary`) with a leading icon badge. Secondary actions are `min-h-[44px]` soft-lilac pills (`bg-surface-container-low border border-outline`).
- **Cards**: `bg-surface-container-low border border-outline rounded-lg p-gutter-lg` for standard containers, and `bg-gradient-to-br from-primary to-on-primary-container text-on-primary rounded-lg p-gutter-lg` for hero metrics.
- **List Rows**: `min-h-[64px]` white cards (`rounded-DEFAULT`) with a `40px`–`44px` circular avatar or `bg-primary-container` icon badge on the left, title + muted subtitle in the center, and `tabular-nums` rupee amount or status pill on the right.
- **Inputs**: `min-h-[52px]` `rounded-DEFAULT` (`16px`) on `bg-surface-container-low` with `border-outline`, `focus:border-primary focus:ring-2 focus:ring-primary/20`, and clear `label-lg` above.

## Motion & Micro-interaction

Snappy `120ms` ease-out transitions on button presses, chip toggles, and row hover states.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

Warm, plain-spoken, rupee-first copy in sentence case: `"Add expense"`, `"Settle up"`, `"Owed ₹4,240"`, `"Owes ₹2,410"`, `"Trip not found"`, `"No internet, try again"`.

## Screens
Pictures of the design. Build our own plain HTML and CSS to match them.
Class-like names above (such as `bg-primary`) only describe the look.

- create-trip.png
- trip-home.png
- empty.png (trip home with no expenses)
- add-expense.png
- settle-up.png
- error-not-found.png
- error-no-internet.png
