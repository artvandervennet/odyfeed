# Code map

Where things are, for when you know what you are looking for. For how the pieces work together, read [How it works](how-it-works.md) first.

## The stack

| | |
|---|---|
| Framework | [Nuxt 4](https://nuxt.com) with Vue 3 and TypeScript. The pages render in the browser (`ssr: false`). |
| Server | Nitro, Nuxt's own server, in the same project. |
| Data fetching | [Pinia Colada](https://pinia-colada.esm.dev): queries for reads, mutations for writes. One Pinia store, for the login state. |
| Solid | Inrupt's `@inrupt/solid-client` and `@inrupt/solid-client-authn-node`, both on the server. |
| RDF | [N3](https://github.com/rdfjs/N3.js), to read the Turtle files. |
| Look | [Gesso](https://github.com/artvandervennet/gesso), a design system of CSS, with OdyFeed's "Aegean" theme. The buttons, the header's navigation and the scheme switch are [artui](https://github.com/artvandervennet/artui)'s `artui-*` custom elements in Gesso's skin. |
| Posts | The `openai` package, model `gpt-4o-mini`. |
| Releases | [Changesets](https://changesets.dev). |

## Folders

```
app/            The Vue app
  pages/          One file per route
  components/     Actor/, Post/, Webmention/, atoms/, the header, footer and login dialog
    ui/             artui's controls, copied in as source by its CLI (components.json)
  lib/artui/      What artui's controls share
  queries/        Reads: timeline, inbox, one post, replies, webmentions, login state
  mutations/      Writes: like, reply, webmention, register and log out
  api/            The fetch calls behind the queries and mutations
  composables/    Shared logic: usePostActions, useAuth, useEventProgress, …
  stores/         authStore.ts, the one Pinia store
  assets/css/     main.css (the app's own styles) and theme.css (generated, do not edit)
server/         The Nitro server
  api/            The JSON and ActivityPub endpoints
  routes/         Endpoints outside /api: WebFinger, the client ID document, the Turtle files
  middleware/     auth.ts turns the session cookie into event.context.auth
  plugins/        warmTimeline.ts builds the timeline when the server starts
  utils/          Everything else: pods, sessions, signatures, delivery, RDF, logging
shared/         Used by both sides
  constants.ts    Namespaces, pod folder names, endpoint paths
  types/          The TypeScript types for activities, actors, API answers
public/         Static files, and the story: actors.ttl, events.ttl, vocab.ttl
deploy/         How the live site is deployed (see Deployment)
.changeset/     Changelog entries waiting for the next release
.github/        The two workflows and the issue and pull request templates
```

`data/` and `logs/` appear when the server first writes to them. Git ignores both.

## Pages

| Route | File | What it shows |
|---|---|---|
| `/` | `app/pages/index.vue` | The timeline, one section per event. |
| `/actors/:username` | `app/pages/actors/[username]/index.vue` | An actor and that actor's posts. |
| `/actors/:username/status/:statusId` | `app/pages/actors/[username]/status/[statusId].vue` | One post with its replies. Like and reply from here. |
| `/inbox` | `app/pages/inbox.vue` | What you received: likes, follows, replies. |
| `/profile` | `app/pages/profile.vue` | Your actor's addresses, and log out. |
| `/setup` | `app/pages/setup.vue` | Where you land after logging in. Sends new users to `/register`. |
| `/register` | `app/pages/register.vue` | Choose a username. |
| `/about` | `app/pages/about.vue` | About the project. |

## Server endpoints

The ActivityPub endpoints are described in [ActivityPub](activitypub.md#the-endpoints). Each endpoint and its file:

| Method | Address | File in `server/` |
|---|---|---|
| GET | `/api/timeline` | `api/timeline.get.ts` |
| GET | `/api/actors/:username` | `api/actors/[username]/index.get.ts` |
| GET | `/api/actors/:username/posts` | `api/actors/[username]/posts.get.ts` |
| GET | `/api/actors/:username/status/:statusId` | `api/actors/[username]/status/[statusId].get.ts` |
| GET, POST | `/api/actors/:username/inbox` | `api/actors/[username]/inbox.get.ts`, `inbox.post.ts` |
| GET, POST | `/api/actors/:username/outbox` | `api/actors/[username]/outbox.get.ts`, `outbox.post.ts` |
| GET | `/api/actors/:username/followers` | `api/actors/[username]/followers.get.ts` |
| GET | `/api/actors/:username/following` | `api/actors/[username]/following.get.ts` |
| GET | `/api/auth/login?issuer=…` | `api/auth/login.get.ts` |
| GET | `/api/auth/callback` | `api/auth/callback.get.ts` |
| GET | `/api/auth/status` | `api/auth/status.get.ts` |
| GET | `/api/auth/me?webId=…` | `api/auth/me.get.ts` |
| POST | `/api/auth/register` | `api/auth/register.post.ts` |
| POST | `/api/auth/logout` | `api/auth/logout.post.ts` |
| POST | `/api/webmentions` | `api/webmentions/index.post.ts` |
| GET | `/api/webmentions/site` | `api/webmentions/[...path].get.ts` |
| GET | `/api/webmentions/posts/:username/:statusId` | `api/webmentions/[...path].get.ts` |
| GET | `/.well-known/webfinger` | `routes/.well-known/webfinger.ts` |
| GET | `/.well-known/host-meta` | `routes/.well-known/host-meta.ts` |
| GET | `/clientid.jsonld` | `routes/clientid.jsonld.ts` |
| GET | `/actors`, `/events`, `/vocab` | `routes/actors.ts`, `events.ts`, `vocab.ts` |

`/api/actors/:username/posts` is for the app's own profile page: a plain list of that actor's posts, without replies.

## Server utilities

All in `server/utils/`.

| File | What it does |
|---|---|
| `podStorage.ts` | Every read and write in a pod: folders, access rules, activities, the key, likes and replies. |
| `solidSession.ts` | Gives you a `fetch` that is logged in as a given WebID (`getAuthenticatedFetch`), renewing the token when needed. |
| `solidStorage.ts` | Keeps the Inrupt library's session data in `data/solid-sessions/`. |
| `sessionStorage.ts`, `sessionCookie.ts` | OdyFeed's own session files and the `odyfeed_session` cookie. |
| `authHelpers.ts` | `requireAuth` and `optionalAuth` for endpoints, and who may see a note. |
| `aclGenerator.ts` | The three access-rule templates. |
| `typeIndexGenerator.ts` | The type index files. |
| `crypto.ts` | Key pairs and request signing. |
| `httpSignature.ts` | Checking the signature on an incoming request. |
| `federation.ts` | Finding inboxes and delivering activities. |
| `actorHelpers.ts` | Builds an actor's profile; maps usernames to WebIDs and pods. |
| `actorEndpointHelpers.ts` | Collections, paging, and turning pod file names into post addresses. |
| `rdf.ts` | Reads `public/*.ttl` into actors and events. |
| `timeline.ts` | Reads the storytellers' posts from their pods and groups them by event. |
| `timelineCache.ts` | Keeps the last timeline in memory, and throws it away when a post changes. |
| `postGenerator.ts` | Asks OpenAI for the storytellers' posts. |
| `microformats.ts` | Reads the page a webmention came from. |
| `webmentionStorage.ts` | Where under `data/` a webmention is kept. |
| `fileStorage.ts` | Reads and writes JSON under `data/`. |
| `logger.ts` | Writes `logs/activitypub.log`. |

## What the server writes to disk

Everything is relative to the folder the server was started in.

| Path | What |
|---|---|
| `data/users/webid-mappings.json` | The register: for every WebID, its username and actor address. |
| `data/sessions/` | One file per logged-in WebID, plus two small maps. See [Solid](solid.md#what-the-server-stores-about-a-login). |
| `data/solid-sessions/` | The Inrupt library's session data. |
| `data/webmentions/site.json` | The webmentions the site received. |
| `data/webmentions/posts/<username>/<statusId>.json` | The webmentions one post received. |
| `logs/activitypub.log` | The log. |

`data/sessions/` and `data/solid-sessions/` hold tokens that open people's pods. Treat them like passwords.

## Settings

Environment variables, read from `.env` by `pnpm dev`.

| Variable | Default | What it is |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | The public address of this OdyFeed, without a slash at the end. Actor addresses, the Solid client ID and the login callback are built from it. |
| `OPENAI_API_KEY` | none | Used when someone registers as a storyteller. |
| `ACTIVITYPUB_PAGE_SIZE` | `20` | Activities per page of an inbox, outbox, followers or following collection. |
| `NODE_ENV` | none | `production` makes the session cookie HTTPS-only. |
| `PORT` | `3000` | The port the server listens on. |

The built server (`node .output/server/index.mjs`) does not read `.env` by itself. [Deployment](deployment.md) shows how to pass the settings.

## Conventions

- Functions are written as `const name = function () {}`.
- Vue components use `<script setup lang="ts">`.
- Comments explain why, not what.
- CSS uses Gesso's tokens, native nesting and logical properties.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `fix: …`, `feat: …`, `docs: …`.

[CONTRIBUTING](../CONTRIBUTING.md) has the rest.
