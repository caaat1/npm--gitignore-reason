# gitignore-reason

Check that every `.gitignore` entry has a reason: it ignores something, or a comment names what will produce it.

## Commands

- `pnpm install` — the version `packageManager` names; not `npm install`, which writes a lockfile of its own
- `pnpm run build` — `dist/`, what ships
- `pnpm run validate` — type-check, lint, `taut-check`, tests and the stats check; must pass before push
- `pnpm run lint:fix` — lint with autofix; ESLint also formats (taut runs Prettier inside it)

## Conventions

- Generic type parameters use a `T_` prefix (`T_Name`, not `TName`) — the underscore makes `T` a separate word boundary.
- Files and directories starting with `-` are temporary: git-ignored and excluded from tsconfig.
- Keep JSON keys and config lists in ASCII order (`&` < `*` < `-` < `.` < digits < uppercase < lowercase) unless order is load-bearing.
- `verbatimModuleSyntax` is on — use `import type` for type-only imports.
- Relative imports name the `.ts` file (`./app.ts`): Node runs the sources as they are, and the build rewrites the specifiers to `.js` (`rewriteRelativeImportExtensions`).
- Lint is taut, every rule on at its strictest. Where the project needs less, `eslint.config.ts` records the decision with its reason, and `taut-check` keeps the records honest.
- `moduleDetection: "force"` — every file is a module; global augmentations must use `declare global {}`.
- git decides what an entry matches: ask it (`src/git/`), never imitate its matching rules.
- Tests build throwaway repositories in the system's temporary folder, each with a global excludes file of its own.
