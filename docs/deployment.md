# Deployment

Two parts: what any server needs to run OdyFeed, and how the live site at [odyfeed.vandervennet.art](https://odyfeed.vandervennet.art) does it.

## Running a production build

```bash
pnpm install --frozen-lockfile
pnpm build
node --env-file=.env .output/server/index.mjs
```

`pnpm build` puts the whole app, server included, in `.output/`. The last line starts it. The built server does not read `.env` by itself, which is what `--env-file` is for.

What the host has to offer:

- **Node.js 22.12 or newer.**
- **A disk that stays.** The server keeps the register of users and their login sessions in `data/`. A host that wipes the disk on every deploy logs everyone out and forgets who registered.
- **A public HTTPS address**, set as `BASE_URL`. Solid providers and other ActivityPub servers have to reach it.
- **The repository folder as working directory.** The server reads `public/*.ttl` and writes `data/` and `logs/` relative to where it was started.

The settings are the same as in development, plus two:

```bash
NODE_ENV=production
PORT=3000
BASE_URL=https://odyfeed.example.com
ACTIVITYPUB_PAGE_SIZE=20
OPENAI_API_KEY=
```

`NODE_ENV=production` makes the session cookie HTTPS-only. [Code map](code-map.md#settings) describes each variable.

Choose `BASE_URL` once. Every actor's address starts with it, and those addresses are saved in the pods.

## How the live site runs

The live site runs on a Raspberry Pi under [pm2](https://pm2.keymetrics.io), behind a Cloudflare Tunnel. Nothing reaches into the Pi from outside: the Pi asks GitHub whether there is something new.

The files for this are in `deploy/`:

| File | What it is |
|---|---|
| `deploy.sh` | Checks for a new release and, if there is one, builds it and reloads the site. |
| `ecosystem.config.cjs` | Tells pm2 how to run OdyFeed: from `~/odyfeed`, with the settings in `~/.config/odyfeed.env`. |
| `odyfeed-deploy.timer`, `odyfeed-deploy.service` | A systemd timer that runs `deploy.sh` every minute. |
| `env.example` | The settings file to copy to `~/.config/odyfeed.env`. |

### What a deploy does

Only releases go live: tags named `vMAJOR.MINOR.PATCH`. `main` is never deployed, and neither is a tag with more after the version, such as `v1.2.0-rc.1`. The older tag `1.0.0` has no `v` and is never deployed either.

Every minute, `deploy.sh`:

1. Fetches the tags from GitHub and picks the highest version.
2. Stops if that release is already live.
3. Stops with an error if someone edited files in the checkout on the Pi. It does not overwrite them.
4. Checks the release out, loads the settings, and runs `corepack pnpm install --frozen-lockfile` and `corepack pnpm build`.
5. Tells pm2 to start the site, or to reload it if it was running.

A lock file makes sure one deploy runs at a time: a build can take longer than the minute between checks. `data/` and `logs/` are ignored by git, so a deploy leaves them alone. What each deploy did is in `~/.local/share/odyfeed/deploy.log`.

`deploy/deploy.sh --force` builds and restarts even when nothing changed.

### Setting up a Pi like this

The Pi needs git, Node.js with corepack, pm2 and `flock`.

```bash
# The code
git clone https://github.com/artvandervennet/odyfeed.git ~/odyfeed

# The settings, readable by you only
mkdir -p ~/.config/systemd/user ~/.local/share/odyfeed
cp ~/odyfeed/deploy/env.example ~/.config/odyfeed.env
chmod 600 ~/.config/odyfeed.env
# now edit it: BASE_URL, OPENAI_API_KEY

# The timer
cp ~/odyfeed/deploy/odyfeed-deploy.service ~/odyfeed/deploy/odyfeed-deploy.timer ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now odyfeed-deploy.timer
```

A systemd user timer runs only while that user is logged in, unless lingering is on: `loginctl enable-linger`. To have pm2 bring the site back after a reboot, run `pm2 startup` once and follow what it prints.

Point the tunnel at the port in the settings file, 3000 by default.

## Releases

Releases are made with [Changesets](https://changesets.dev).

1. A change that belongs in the changelog comes with a file from `pnpm changeset`. The file says whether it is a patch, a minor or a major change, and gives a sentence about it.
2. While `main` has such files, the Release workflow (`.github/workflows/release.yml`) keeps a pull request named "Version Packages" open, with the next version in `package.json` and the sentences in `CHANGELOG.md`.
3. Merging that pull request is the release. The workflow tags the merge and makes a release page on GitHub.
4. Within a minute, the Pi sees the new tag and starts the deploy.

A second workflow (`.github/workflows/changeset.yml`) checks pull requests: when the title or the branch starts with `feat` or `fix`, it asks for a changeset.

### Taking a release back

Delete the release with its tag:

```bash
gh release delete v1.2.4 --cleanup-tag
```

The Pi deploys the newest release that is left.

Until the fix is released, push nothing to `main` without a changeset. `package.json` still names the version you took back, and the workflow would tag it again.
