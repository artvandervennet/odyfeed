# Contributing to OdyFeed

Thank you for wanting to help. This page explains how to get a change into OdyFeed.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- Look through the [issues](https://github.com/artvandervennet/odyfeed/issues) and pull requests, so you do not do work someone else is doing.
- For a large change, open an issue first and describe what you have in mind.
- Get OdyFeed running: [Getting started](docs/getting-started.md). [How it works](docs/how-it-works.md) and the [Code map](docs/code-map.md) show you where things are.

## Making a change

1. Fork the repository and make a branch. Start its name with the kind of change: `feat/…`, `fix/…`, `docs/…`.
2. Make your change.
3. Check it:

   ```bash
   pnpm build
   pnpm exec eslint .
   ```

   The build has to pass. ESLint also reports findings in files you did not touch, so read the ones in yours. OdyFeed has no test suite: try your change in the browser.
4. Commit with a [Conventional Commits](https://www.conventionalcommits.org) message (see below).
5. Add a changeset if your change is a feature or a bug fix (see below).
6. Push to your fork and open a pull request.

## Commit messages

```
<type>(<scope>): <subject>
```

The scope is optional. The types:

| Type | For |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, with no change in meaning |
| `refactor` | A change that neither fixes a bug nor adds a feature |
| `perf` | A performance improvement |
| `test` | Tests |
| `chore` | Build, tooling, CI |

Two examples:

```
fix: keep the scroll bar's colours under Gesso 1.10.0's light-dark() theme
```

```
feat(inbox): show who liked a post
```

## Changesets

For a feature or a bug fix, run `pnpm changeset`, choose patch for a fix or minor for something new, and write one sentence for the changelog. Commit the file it makes in `.changeset/`. A task (docs, CI, tests, refactoring) needs none. CI asks for the changeset when the title or the branch of the pull request starts with `feat` or `fix`.

[Deployment](docs/deployment.md#releases) explains what happens to a changeset after the merge.

## Pull requests

- Fill in the template: what changed, why, and how you checked it.
- Link the issue it closes, if there is one: `Closes #123`.
- Keep a pull request to one subject. Two small ones are easier to review than one large one.
- If your change alters how OdyFeed works, update the page in `docs/` that describes it.

A maintainer reviews it and may ask for changes.

## Code conventions

- **Vue**: `<script setup lang="ts">`, the Composition API.
- **Functions**: function expressions, `const name = function () {}`.
- **TypeScript**: types on parameters and return values.
- **CSS**: Gesso's tokens, native nesting, logical properties.
- **Comments**: only where the code cannot say it. A comment explains why.
- **Formatting**: follow the file you are in.

If you use an AI coding tool, [AGENTS.md](AGENTS.md) has the rules for it.

## Reporting a bug, suggesting a feature

Open an [issue](https://github.com/artvandervennet/odyfeed/issues/new/choose) and pick the template that fits. For a bug, the most useful things are the steps to reproduce it and the lines from `logs/activitypub.log` around the moment it went wrong. Leave tokens and keys out.

A security problem does not go in a public issue: see [SECURITY.md](SECURITY.md).

## Licence

By contributing, you agree that your contribution is licensed under the [MIT licence](LICENSE) of the project.
