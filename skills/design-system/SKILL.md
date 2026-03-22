---
name: design-system
description: "Project design system and style language reference. Defines design tokens (colors, typography, spacing, shadows), component patterns, and UI conventions. Loaded by the ui-engineer agent before writing any frontend code. Use when building UI, reviewing frontend code, or establishing design conventions. Triggers on: design system, design tokens, colors, typography, theme, style guide, component library, UI standards."
user-invocable: true
disable-model-invocation: false
---

# Design System

This skill defines the project's visual language. All frontend code MUST use
these tokens — never hardcode colors, spacing, or typography values.

## How to Customize

Replace the placeholder values below with your organization's design system.
The ui-engineer agent loads this skill before writing any UI code.

---

## Color Tokens

### Brand Colors
| Token | Value | Usage |
|-------|-------|-------|
| `--color-primary` | `#1a56db` | Primary actions, active states, links |
| `--color-primary-hover` | `#1648b8` | Primary hover state |
| `--color-primary-foreground` | `#ffffff` | Text on primary backgrounds |
| `--color-secondary` | `#6b7280` | Secondary actions, less emphasis |
| `--color-secondary-foreground` | `#ffffff` | Text on secondary backgrounds |
| `--color-accent` | `#f59e0b` | Highlights, badges, attention |
| `--color-accent-foreground` | `#1f2937` | Text on accent backgrounds |

### Semantic Colors
| Token | Value | Usage |
|-------|-------|-------|
| `--color-background` | `#ffffff` | Page background |
| `--color-foreground` | `#111827` | Default text |
| `--color-card` | `#f9fafb` | Card and panel backgrounds |
| `--color-card-foreground` | `#111827` | Text on cards |
| `--color-muted` | `#f3f4f6` | Disabled, secondary backgrounds |
| `--color-muted-foreground` | `#6b7280` | Helper text, placeholders |
| `--color-border` | `#e5e7eb` | Borders, dividers |
| `--color-ring` | `#1a56db` | Focus rings |

### Status Colors
| Token | Value | Usage |
|-------|-------|-------|
| `--color-success` | `#059669` | Success messages, positive indicators |
| `--color-warning` | `#d97706` | Warning messages, caution indicators |
| `--color-destructive` | `#dc2626` | Errors, destructive actions, delete |
| `--color-info` | `#2563eb` | Informational messages |

### Dark Mode
| Token | Light | Dark |
|-------|-------|------|
| `--color-background` | `#ffffff` | `#111827` |
| `--color-foreground` | `#111827` | `#f9fafb` |
| `--color-card` | `#f9fafb` | `#1f2937` |
| `--color-border` | `#e5e7eb` | `#374151` |
| `--color-muted` | `#f3f4f6` | `#374151` |

---

## Typography

### Font Stack
| Token | Value |
|-------|-------|
| `--font-sans` | `'Inter', system-ui, -apple-system, sans-serif` |
| `--font-mono` | `'JetBrains Mono', 'Fira Code', monospace` |

### Type Scale
| Token | Size | Line Height | Weight | Usage |
|-------|------|------------|--------|-------|
| `--text-xs` | `0.75rem` | `1rem` | 400 | Badges, metadata |
| `--text-sm` | `0.875rem` | `1.25rem` | 400 | Helper text, captions |
| `--text-base` | `1rem` | `1.5rem` | 400 | Body text |
| `--text-lg` | `1.125rem` | `1.75rem` | 500 | Subheadings |
| `--text-xl` | `1.25rem` | `1.75rem` | 600 | Section headings |
| `--text-2xl` | `1.5rem` | `2rem` | 700 | Page headings |
| `--text-3xl` | `1.875rem` | `2.25rem` | 700 | Hero headings |

---

## Spacing

Use a 4px base unit. All spacing values MUST be multiples of 4.

| Token | Value | Usage |
|-------|-------|-------|
| `--space-1` | `0.25rem` (4px) | Tight: icon-to-text gap |
| `--space-2` | `0.5rem` (8px) | Compact: inline elements |
| `--space-3` | `0.75rem` (12px) | Default: input padding |
| `--space-4` | `1rem` (16px) | Standard: card padding, element gaps |
| `--space-6` | `1.5rem` (24px) | Comfortable: section gaps |
| `--space-8` | `2rem` (32px) | Spacious: section margins |
| `--space-12` | `3rem` (48px) | Layout: page margins |
| `--space-16` | `4rem` (64px) | Layout: major section breaks |

---

## Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | `0.25rem` | Small elements: badges, chips |
| `--radius-md` | `0.375rem` | Default: inputs, buttons |
| `--radius-lg` | `0.5rem` | Cards, panels |
| `--radius-xl` | `0.75rem` | Modals, dialogs |
| `--radius-full` | `9999px` | Avatars, pills |

---

## Shadows

| Token | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle: buttons, inputs |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.07)` | Default: cards, dropdowns |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Elevated: modals, popovers |

---

## Breakpoints

| Token | Value | Target |
|-------|-------|--------|
| `sm` | `640px` | Mobile landscape |
| `md` | `768px` | Tablet |
| `lg` | `1024px` | Desktop |
| `xl` | `1280px` | Large desktop |
| `2xl` | `1536px` | Wide monitors |

**Mobile-first approach**: write base styles for mobile, then add `@media (min-width: ...)` for larger screens.

---

## Component Conventions

### Buttons
| Variant | Usage | Example |
|---------|-------|---------|
| Primary | Main actions (Save, Submit, Confirm) | Solid primary color |
| Secondary | Alternative actions (Cancel, Back) | Outlined or ghost |
| Destructive | Delete, remove, irreversible | Red/destructive color |
| Ghost | Tertiary, toolbar actions | No background, text-only |

All buttons MUST have:
- Visible focus ring (2px, offset 2px, ring color)
- Disabled state (reduced opacity, no pointer events)
- Loading state (spinner, disabled interaction)
- Minimum touch target: 44x44px (mobile), 32x32px (desktop)

### Forms
- Labels above inputs (not inline or floating)
- Required fields marked with `*` and `aria-required="true"`
- Error messages in red below the input with `aria-describedby`
- Help text in muted color below the input
- Group related fields with `<fieldset>` and `<legend>`

### Data Display
- Tables for structured data (> 3 columns)
- Cards for entity summaries (< 4 key fields)
- Lists for sequential items
- Empty states with illustration and call-to-action

### Feedback
- Toast notifications for transient success messages (auto-dismiss 5s)
- Inline alerts for persistent warnings/errors
- Confirmation dialogs for destructive actions
- Loading skeletons (not spinners) for content areas

---

## Anti-Patterns (Do NOT Use)

- Hardcoded hex colors (`#1a56db`) — use tokens (`var(--color-primary)` or `text-primary`)
- Arbitrary Tailwind values (`text-[#1a56db]`, `p-[13px]`) — use scale values
- `outline: none` without a replacement focus indicator
- `<div onClick>` instead of `<button>`
- `placeholder` as the only label
- Color as the only indicator (add icons or text for colorblind users)
- Fixed pixel widths for text containers (use `max-w-prose`)
- `!important` to override styles (fix specificity instead)

---

## Customization Guide

To adapt this design system for your organization:

1. **Replace color values** with your brand colors (maintain WCAG contrast ratios)
2. **Replace font families** with your approved fonts
3. **Adjust spacing scale** if your design system uses a different base unit
4. **Add component-specific patterns** for your common UI elements
5. **Add dark mode values** if your apps support dark mode
6. **Add icon library** reference (Lucide, Heroicons, Phosphor, custom)

The ui-engineer agent will read this skill and enforce these tokens in all frontend code.
