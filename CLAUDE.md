# Working on IrishHillsMX

## Git workflow: branches and pull requests, never straight to main

- Never commit or push directly to `main`. `main` is what the live site serves.
- Do every change on a feature branch, then open a pull request into `main`.
- If a PR for the current work is already open, keep committing to its branch so
  the change joins that PR, and update the PR title and description to match.
  Otherwise, create a new branch and open a new PR once the change is pushed.
- The owner reviews and merges PRs. Do not merge a PR yourself.
- Write PR descriptions in plain language: what changed and how it was checked.

## Owner wording

When the owner gives text for the site and says to keep it word for word, use it
exactly as given, and note it in `PRODUCT.md` as owner wording.
