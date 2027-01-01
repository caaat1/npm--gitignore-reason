# gitignore-reason

A `.gitignore` starts as a template and only ever grows. Tools come and go,
their entries stay, and nobody dares to delete a line that may still matter.

gitignore-reason checks that every entry has a reason to be there. Either it
ignores something right now, or a comment names what will produce it:

```gitignore
# npm: installed packages
node_modules/

# tsc: the build
/dist/

/coverage/
```

```sh
npx gitignore-reason
```

```text
gitignore-reason: 3 entries
  live      .gitignore:2  node_modules/
  declared  .gitignore:5  /dist/
  dead      .gitignore:7  /coverage/
dead or doubled entries found
```

Here `/dist/` hasn't been built yet, but its comment says what will write it.
Nothing explains `/coverage/`, so the check fails.

## The reason line

```gitignore
# <producer>: <why>
```

One such line covers its whole block, up to the next blank line. Without it, a
tool can only say that a pattern matches nothing, and in a fresh clone that is
true of nearly every good entry. With it, the check can run in CI, before
anything is built.

## What it reports

- **live**: the entry decides that some path is ignored. A `!` entry is live
  when it keeps a path, committed or not.
- **declared**: it decides nothing yet, but its block names the producer.
- **dead**: neither. The check fails.

It also notes:

- an entry given twice in one file, which fails the check
- an entry whose paths another entry decides, and where that one is
- an entry your global excludes file already holds
- untracked paths that look generated, such as `dist/` or `*.log`, and may
  need an entry

Every `.gitignore` in the repository is checked, nested ones included, except
those inside ignored folders. Nothing is changed: removing a line stays your
decision.

## Use

```text
gitignore-reason [folder] [--json]
```

The folder may be anywhere inside the repository; the whole repository is
checked. `--json` prints the findings as data.

| Exit code | Meaning                                                  |
| --------- | -------------------------------------------------------- |
| 0         | every entry is live or declared, and none is given twice |
| 1         | an entry is dead or given twice                          |
| 2         | the check could not run                                  |

From code:

```js
import { checkRepository } from 'gitignore-reason'

const { entry, isPassed } = await checkRepository(process.cwd())
```

## Limits

- git decides what matches, so the rules are those of your git version. When
  two entries match a path, git names only the last one. The other is reported
  as covered: look at both before removing either.
- Keep entries that protect secrets, such as `.env`, even when no such file
  exists. Give them a reason line.
- The global excludes file is read from `core.excludesFile`, or else from
  `~/.config/git/ignore`. `XDG_CONFIG_HOME` is not followed.
- `.git/info/exclude` is not checked.

## Requirements

- Node `^22.22.2 || ^24.15.0 || >=26.0.0`
- git

## License

Apache-2.0
