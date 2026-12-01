# Vendored OXD design system

Copied from https://github.com/ayumi-oxd/oxd-design-lib at commit `2f180b0`
(`npm run build` output + `css/`), because `@oxd/design-tokens` is not published
to a registry yet.

| File | Source |
|---|---|
| `theme.css` | `build/tailwind/theme.css` (Tailwind v4 `@theme` tokens) |
| `components.css`, `components/` | `css/components.css`, `css/components/` |
| `fonts/` | `build/fonts/` (self-hosted Source Sans 3 / Source Serif 4, OFL) |

The only local change: the example in `components/contact-card.css` uses a placeholder
person (Alex Example) instead of a real colleague's name and email.

**Do not edit these files.** To update: rebuild the design lib and copy again.
Once the package is published, replace this folder with
`npm install @oxd/design-tokens` and change the imports in `src/index.css`
and `src/main.tsx` to the package paths.
