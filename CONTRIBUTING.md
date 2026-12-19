# Contributing to pi-anthropic-tool-search

Keep changes small, targeted, and tested.

Before opening a PR, use Node.js 22.x (at least 22.19.0) or 24.x and Bun 1.5.0:

```bash
npm ci
npm run check
npm test
npm pack --dry-run
```

`npm run check` type-checks the project, runs Bun's native lint and format checks, then verifies the policy with `test/lint-policy.ts`. No standalone linter, formatter, or JavaScript lint plugin is needed. `npm test` remains independent of Bun.

The previous Biome `recommended` preset is not the same as Bun's `correctness` category. `.oxlintrc.json` adds rules for the TypeScript files in `src`, `test`, and `vitest.config.ts`. Keep these explicit mappings when updating Bun:

| Original policy | Bun rule |
| --- | --- |
| `noNonNullAssertion` | `typescript/no-non-null-assertion` |
| `useImportType` | `typescript/consistent-type-imports` and `typescript/no-import-type-side-effects` |
| `useConst` | `prefer-const` |
| `noExplicitAny` | `typescript/no-explicit-any` |

Bare Node imports, bracketed string keys, regex control characters, and empty interfaces remain allowed. The formatter sorts imports, uses tabs of width 3, and wraps at 120 columns.

If behavior changes, update `README.md`, `CHANGELOG.md`, and tests.

Tests follow `#given X #when Y #then Z` naming with `// given / // when / // then` body comments.

Do not use `any`, `@ts-ignore`, or `@ts-expect-error`. Validate and narrow unknown data at boundaries.
