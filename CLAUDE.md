# react-breadcrumble

A React library for breadcrumbs. Source in `src/`, tests in `tests/`. Package manager: pnpm.

## Commands

| Command                                | What it does                          |
| -------------------------------------- | ------------------------------------- |
| `pnpm test --run`                      | Run all tests once                    |
| `pnpm test --run tests/utils.test.ts`  | Run one test file                     |
| `pnpm test --run -t "buildBreadcrumb"` | Run tests whose name matches          |
| `pnpm lint`                            | ESLint                                |
| `pnpm typecheck`                       | TypeScript, `src` and `tests`         |
| `pnpm format:check`                    | Prettier check (`pnpm format` to fix) |
| `pnpm build`                           | Build, with publint and attw checks   |

CI runs lint, format check, typecheck, build and tests on Node 22 and 24. Run all of them before committing.

## Writing tests

Tests use Vitest. Follow the style in `tests/utils.test.ts`:

- **One file per source file:** `src/utils.ts` is tested in `tests/utils.test.ts`.
- **One `describe` per exported function**, named after the function. Don't add `describe` blocks per bug or per issue.
- **Test names describe behaviour** in plain words, lowercase: `"stops when two parents form a loop"`.
- **Use `test.each` with object rows** when several cases share one assertion, and put the values in the name with `$name`: `"matches $path to $expected"`. Use a plain `test` when a case needs its own setup or several assertions.
- **Compare by `path`.** Paths identify definitions uniquely, labels don't. Use the `paths()` helper for trails, and `?.path` for a single match.
- **Use the shared `definitions` fixture** for normal cases. Build a small local list when a test is about a specific setup, such as definition order or a parent loop.
- **Check order-independence** by running a case against the list and against `list.toReversed()`.
- **Use real values in test paths** (`/users/1`), not placeholders (`/users/{id}`).
- Use `toBe` for strings and identity, `toStrictEqual` for arrays and objects, and `toBeUndefined` for no match.
- Import types with `import type`. `verbatimModuleSyntax` is on.

## Fixing a bug

1. Add a test that reproduces the bug, and check that it fails on the current code.
2. Fix the bug.
3. Run all the commands above.

Don't change existing tests to make a fix pass, unless the old behaviour was the bug. Say so in the commit message if you do.
