# Design v2

The design system for the redesign. The reference design is `../TraderFront.mockup` (outside this repository); the screen-by-screen plan is [REDESIGN_TODO.md](../../../REDESIGN_TODO.md).

## Files

| File | What it holds |
| --- | --- |
| `index.css` | Entry, imported once from `src/main.js` after `style.css` |
| `tokens.css` | Fonts, colors, radius, spacing, motion |
| `utilities.css` | Text helpers (`ds-t-2`, `ds-mono`, `ds-ltr` and so on) and shared keyframes |
| `components.css` | Component classes (`ds-card`, `ds-btn`, `ds-group`, `ds-seg` and so on) |
| `fonts/` | Geist, Geist Mono, IBM Plex Sans Arabic (SIL Open Font License 1.1) |
| `icons/` | Phosphor icons, regular (`ph ph-house`) and fill (`ph-fill ph-house`), MIT license |

## Naming

- Every class starts with `ds-`. The app already uses names such as `group` (Tailwind), `card`, `buy`, `sell`, `success` and `price`, so unprefixed names would restyle current pages.
- State classes are not prefixed: `is-active`, `is-open`, `is-loading`, `has-file`. They are only used together with a `ds-` class, for example `ds-seg-btn is-active`.
- Keyframes are prefixed too (`ds-spin`, `ds-shimmer`), because the app already has its own `spin` and `shimmer`.
- Vue transition names follow the classes: `<Transition name="ds-money-swap">`, `<TransitionGroup name="ds-list">`, `ds-slide-next` and `ds-slide-prev`.
- Use Tailwind's own `truncate` and `sr-only`; they are not duplicated here.

## Colors and the theme store

Nothing here replaces the theme store. `stores/theme.js` keeps setting the brand palette (`--color-primary-*`), the surface ramp (`--color-surface-*`), `--color-on-primary` and the `.dark` class on `<html>`, and the tokens read from those:

- `--accent`, `--accent-hover` and `--on-accent` are the theme's brand color (shade 500 and 600) and its text color on a fill.
- `--accent-text` is a readable step of the brand for text and links: shade 400 on dark, shades 700/800 on light.
- Dark themes use the mockup's near-black ink with 35% of the theme's own surface color mixed in (`--surface-tint`), so Blue stays cool and Amber stays warm. Layers and secondary text are mixes of `--text` into `--bg`, so contrast steps stay the same in every theme.
- The Light theme (no `.dark`) uses the mockup's light neutrals.
- Buy and sell (`--buy`, `--sell`) and profit and loss (`--up`, `--down`) are fixed and do not follow the theme.

## What is not here yet

Page-wide base styles (body font and size, background, focus ring, `color-scheme`) come with the app shell in step 0.2, since they change every page at once. Interactive pieces such as sheets, segmented control and slide to confirm become Vue components in `src/components/v2/` when the first screen needs them.
