# Design v2

The design system for the redesign. The reference design is `../TraderFront.mockup` (outside this repository); the screen-by-screen plan is [REDESIGN_TODO.md](../../../REDESIGN_TODO.md).

## Files

| File | What it holds |
| --- | --- |
| `index.css` | Entry, imported once from `src/main.js` after `style.css` |
| `tokens.css` | Fonts, colors, radius, spacing, motion |
| `base.css` | Page-wide basics: font, page colors, `color-scheme`, focus ring for `ds-` controls, scroll lock |
| `utilities.css` | Text helpers (`ds-t-2`, `ds-mono`, `ds-ltr` and so on) and shared keyframes |
| `components.css` | Component classes (`ds-card`, `ds-btn`, `ds-group`, `ds-seg` and so on) |
| `shell.css` | App shell: layout around pages, page transitions, popovers, sheets as dialogs on desktop, PrimeVue toast restyle, hover states |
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

## Layout

- Below 1024px: the app layout. A fixed top bar (brand on the main tabs, back button and title on inner screens) and the floating tab bar for signed-in users.
- From 1024px: the website layout, with a fixed top navigation.
- `--ds-shell-top` is the height of whichever top bar is showing; anything a page pins to the top should sit below it.
- Pages get transitions from `App.vue`: `ds-page` on the website; `ds-tab`, `ds-push` and `ds-pop` in the app. Going back restores the scroll position.
- Screens can add buttons to the app top bar with `<Teleport to="#ds-topbar-actions">`.

## Vue components (`src/components/v2/`)

| Component | Use |
| --- | --- |
| `DsSheet` | Bottom sheet on mobile (drag down to close), centred dialog from 1024px. `v-model:open`, `title`, `large`, `flush`, `#foot` slot. Locks page scroll while open. |
| `DsPopover` | Menu that drops from its trigger. Put both inside a `ds-pop-wrap` element; a click outside or Esc closes it. |

Other interactive pieces, such as the segmented control and slide to confirm, are added here when the first screen needs them.
