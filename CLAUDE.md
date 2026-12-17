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

Tests use Vitest. Follow the style in the existing files in `tests/`:

- **One file per source file:** `src/utils.ts` is tested in `tests/utils.test.ts`, `src/BreadcrumbContext.tsx` in `tests/BreadcrumbContext.test.tsx`.
- **One `describe` per exported function or component**, named after it. Methods of the context, like `updateBreadcrumb`, get a nested `describe` inside the provider's. Don't add `describe` blocks per bug or per issue.
- **Test names describe behaviour** in plain words, lowercase: `"stops when a parent has no definition"`.
- **Use `test.each` with object rows** when several cases share one assertion, and put the values in the name with `$name`: `"matches $path to $expected"`. Use a plain `test` when a case needs its own setup or several assertions.
- **Compare by `path`.** Paths identify definitions uniquely, labels don't. Use the `paths()` helper for lists and trails, and `?.path` for a single match.
- **Use the shared fixture** from `tests/fixtures.ts` (`definitions` and `paths`) for normal cases. Build a small local list when a test is about a specific setup, such as definition order or a parent loop.
- **Check order-independence** by running a case against the list and against `list.toReversed()`.
- **Use real values in test paths** (`/users/1`), not placeholders (`/users/{id}`).
- Use `toBe` for strings and identity, `toStrictEqual` for arrays and objects, and `toBeUndefined` for no match.
- Import types with `import type`. `verbatimModuleSyntax` is on.

### React tests

- Name the file `.test.tsx` and start it with `// @vitest-environment jsdom`. Other tests run in Node.
- Use `@testing-library/react`. Add `afterEach(cleanup)`, because Vitest globals are off and Testing Library can't clean up by itself.
- Test hooks and the context with `renderHook` and a `BreadcrumbProvider` wrapper. Wrap state changes in `act`.
- Only use `render` and `screen` when the test is about what gets rendered.
- If a test expects an error during render, mock `console.error` in that test, and restore mocks in `afterEach`.

## Fixing a bug

1. Add a test that reproduces the bug, and check that it fails on the current code.
2. Fix the bug.
3. Run all the commands above.

Don't change existing tests to make a fix pass, unless the old behaviour was the bug. Say so in the commit message if you do.
