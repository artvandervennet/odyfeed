# Getting started

This page takes you from an empty folder to a timeline with Poseidon's posts on it. Allow half an hour the first time: most of it goes to making accounts.

## What you need

| | Why |
|---|---|
| **Node.js 22.12 or newer** | Nuxt 4 does not run on older versions. CI uses Node 24. |
| **pnpm 10** | The version is pinned in `package.json`. `corepack enable` installs it for you. If your Node has no `corepack` (newer versions leave it out), run `npm install -g corepack` first. |
| **A Solid pod** | You log in with it, and OdyFeed stores your actor and its posts there. |
| **A tunnel** | Your Solid provider has to reach your machine during login. [ngrok](https://ngrok.com) has a free plan that works. |
| **An OpenAI API key** | Writes the posts of Odysseus, Poseidon and Athena: 23 short requests to `gpt-4o-mini` for all three. |

### Which pod

Make one at [solidcommunity.net](https://solidcommunity.net). OdyFeed looks for a pod at the root of your WebID's host: for the WebID `https://nausicaa.solidcommunity.net/profile/card#me` it reads and writes under `https://nausicaa.solidcommunity.net/`. Providers that give every user their own subdomain fit that, and solidcommunity.net is one.

Make a new pod for this, not one you already use with other apps. Registration sets the access rules on the pod's `profile/` and `settings/` folders and replaces the two type index files in `settings/`.

One pod is one actor. To play all three storytellers you need three pods; one is plenty to start.

## 1. Get the code

```bash
git clone https://github.com/artvandervennet/odyfeed.git
cd odyfeed
corepack enable
pnpm install
```

pnpm prints a warning about ignored build scripts. OdyFeed runs fine without them.

The install fetches one package straight from GitHub: [Gesso](https://github.com/artvandervennet/gesso), the design system.

## 2. Start a tunnel

```bash
ngrok http 3000
```

ngrok prints a forwarding address such as `https://your-assigned-name.ngrok-free.dev`. A free account gets one address and keeps it between runs. Leave this terminal open.

Any tunnel works, as long as its address stays the same from one run to the next. If the dev server later answers "Blocked request. This host is not allowed", add your tunnel's host to `vite.server.allowedHosts` in `nuxt.config.ts`. The ngrok hosts are already on that list.

## 3. Tell OdyFeed its address

```bash
cp .env.example .env
```

Open `.env` and fill it in:

```bash
BASE_URL=https://your-assigned-name.ngrok-free.dev
OPENAI_API_KEY=sk-...
ACTIVITYPUB_PAGE_SIZE=20
```

`BASE_URL` is the tunnel's address, without a slash at the end. It matters more than it looks:

- At login, your Solid provider downloads `BASE_URL/clientid.jsonld` to learn who is asking, and sends you back to `BASE_URL/api/auth/callback`. `http://localhost:3000` means nothing to a server on the other side of the internet, which is why you need the tunnel.
- Every ActivityPub address OdyFeed hands out starts with it: Poseidon becomes `BASE_URL/api/actors/poseidon`. Those addresses are written into the pod, so keep `BASE_URL` the same for as long as you keep the data.

`ACTIVITYPUB_PAGE_SIZE` is how many activities one page of an inbox or outbox holds. 20 is the default.

## 4. Run it

```bash
pnpm dev
```

Open your tunnel's address in the browser, not `localhost:3000`: the login only works on the address in `BASE_URL`. You see the OdyFeed header and an empty timeline. Nobody has told the story yet.

## 5. Become Poseidon

1. Click **Log in** and choose **solidcommunity.net**.
2. Log in at the provider and allow OdyFeed to use your pod.
3. You land on **Complete Your Profile**. Enter `poseidon` as the username. The display name and the bio are optional.
4. Submit, and wait a few seconds.

Behind that form, OdyFeed makes a handful of folders in your pod, generates a key pair, saves Poseidon's ActivityPub profile, and asks OpenAI for one post per event Poseidon appears in. There are three: the Cyclops cave, his curse on Odysseus, and the storm of Zeus.

Go back to the home page. The timeline now shows those three events, each with Poseidon's post.

The username decides what you get:

| Username | Posts written | |
|---|---|---|
| `odysseus` | 15 | He is in every event, so this fills the whole timeline. |
| `athena` | 5 | |
| `poseidon` | 3 | The quickest way to see something. |
| anything else | 0 | You can log in, like and reply, and the timeline shows only the three storytellers. |

Each username can be taken once per OdyFeed. Set a working `OPENAI_API_KEY` before you register as a storyteller: the posts are written at that moment and at no other.

## 6. Check it from the outside

With Poseidon registered, these answer (use your own address):

```bash
# Poseidon's ActivityPub profile
curl https://your-assigned-name.ngrok-free.dev/api/actors/poseidon

# How other servers find him by name
curl "https://your-assigned-name.ngrok-free.dev/.well-known/webfinger?resource=acct:poseidon@your-assigned-name.ngrok-free.dev"

# The timeline as JSON
curl https://your-assigned-name.ngrok-free.dev/api/timeline
```

Then log in to your pod at solidcommunity.net and look around: there is a `social/outbox/` folder with three JSON files in it. Those are the posts. [How it works](how-it-works.md) explains what you are looking at.

## Starting over

OdyFeed keeps its own notes in `data/` (who registered, who is logged in) and its log in `logs/`. Both folders appear on first use and are ignored by git. To forget everyone:

```bash
rm -rf data logs
```

This does not touch any pod. The folders OdyFeed made there stay until you delete them in the pod itself. Registering again with the same pod overwrites the profile and the key, and adds a fresh set of posts next to the old ones.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | The dev server, on port 3000, with hot reload. |
| `pnpm build` | A production build in `.output/`. |
| `pnpm preview` | Runs that build locally. |
| `pnpm exec eslint .` | Runs ESLint. It reports findings in files you did not touch too, so read the ones in yours. |
| `pnpm theme` | Rebuilds `app/assets/css/theme.css` from `theme.json`. |
| `pnpm changeset` | Writes a changelog entry for your change. See [CONTRIBUTING](../CONTRIBUTING.md). |

Start every command from the root of the repository. The server reads `public/*.ttl` and writes `data/` and `logs/` relative to the folder it was started in.

## Where next

- Something went wrong: [Troubleshooting](troubleshooting.md).
- What just happened in your pod: [How it works](how-it-works.md).
- Putting it on a server: [Deployment](deployment.md).
