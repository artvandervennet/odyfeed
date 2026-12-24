<p align="center">
  <img src="public/logo.svg" width="96" alt="">
</p>

<h1 align="center">OdyFeed</h1>

<p align="center">
  The Odyssey, told as a social feed.<br>
  <a href="https://odyfeed.vandervennet.art">odyfeed.vandervennet.art</a>
</p>

<p align="center">
  <a href="https://github.com/artvandervennet/odyfeed/releases"><img src="https://img.shields.io/github/v/release/artvandervennet/odyfeed" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/artvandervennet/odyfeed" alt="MIT licence"></a>
</p>

Odysseus, Poseidon and Athena each post their side of the voyage, from the wooden horse at Troy to the reunion with Penelope. You log in with a Solid pod, and like and reply.

OdyFeed is a learning project. It shows two web standards working together in one small app:

- **[Solid](docs/solid.md).** Every post, like and reply is a file in the pod of the person who made it. The OdyFeed server has no database.
- **[ActivityPub](docs/activitypub.md).** Every user is an actor with an inbox and an outbox, and what passes between them is signed.

![The OdyFeed timeline: the first event of the Odyssey, with a post by Odysseus](docs/images/timeline.png)

## What is in it

- A timeline of fifteen events, each with the posts of the storytellers who were there.
- Login with a Solid pod. Registering sets up the pod: folders, access rules, a key pair and an ActivityPub profile.
- Likes and replies that travel as signed ActivityPub activities, from one pod to another.
- An inbox for what your actor received.
- WebFinger, so an actor has a name: `@poseidon@your-domain`.
- [Webmentions](docs/webmentions.md): another site can tell OdyFeed it linked to it. Each one adds a shark to the sea on the home page.
- The story as Linked Data: actors, events and a small vocabulary in Turtle.

## Quick start

You need Node.js 22.12 or newer, a Solid pod, a tunnel such as ngrok, and an OpenAI API key.

```bash
git clone https://github.com/artvandervennet/odyfeed.git
cd odyfeed
corepack enable
pnpm install
cp .env.example .env    # set BASE_URL to your tunnel's address, and your OpenAI key
pnpm dev
```

Open your tunnel's address, log in with your pod, and register as `poseidon`. The timeline fills with his three posts.

The tunnel is not optional: your Solid provider has to reach your machine during login. [Getting started](docs/getting-started.md) walks through every step.

## Documentation

| Page | Read it when |
|---|---|
| [Getting started](docs/getting-started.md) | You want it running on your machine. |
| [How it works](docs/how-it-works.md) | You want the tour: who stores what, and what happens when you like a post. |
| [Solid in OdyFeed](docs/solid.md) | You want to understand pods, WebIDs, the login and access rules. |
| [ActivityPub in OdyFeed](docs/activitypub.md) | You want to understand actors, inboxes, activities and signatures. |
| [The story](docs/the-story.md) | You want to know where the Odyssey comes from, or add to it. |
| [Webmentions](docs/webmentions.md) | You want to mention OdyFeed from your own site. |
| [Code map](docs/code-map.md) | You are looking for a file, an endpoint or a setting. |
| [Deployment](docs/deployment.md) | You want to host it, or know how the live site is released. |
| [Troubleshooting](docs/troubleshooting.md) | Something does not work. |

## Built with

[Nuxt 4](https://nuxt.com) and Vue 3, TypeScript, [Pinia Colada](https://pinia-colada.esm.dev), Inrupt's [Solid client libraries](https://docs.inrupt.com/developer-tools/javascript/client-libraries/), [N3](https://github.com/rdfjs/N3.js) the [Gesso](https://github.com/artvandervennet/gesso) design system and [artui](https://github.com/artvandervennet/artui)'s components.

## Contributing

Contributions are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to propose a change, and the [Code of Conduct](CODE_OF_CONDUCT.md) applies to everyone taking part. Found a security problem? See [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE), © Art Van der Vennet.

---

*"Tell me, Muse, of the man of many ways, who was driven far journeys..."*<br>
Homer, The Odyssey
