# OdyFeed documentation

OdyFeed tells the Odyssey as a social feed, with the posts stored in Solid pods and the messages sent over ActivityPub. These pages explain how to run it and how it works.

## New here

Read these three in order:

1. [Getting started](getting-started.md). Run OdyFeed on your machine and get a timeline with posts on it.
2. [How it works](how-it-works.md). The tour: the browser, the server and the pods, and what happens when you like a post.
3. [The story](the-story.md). Where the fifteen events and the three storytellers come from.

## The two standards

Both pages start from zero and use OdyFeed as the example.

- [Solid in OdyFeed](solid.md). Pods, WebIDs, logging in, and who may read what.
- [ActivityPub in OdyFeed](activitypub.md). Actors, inboxes and outboxes, activities, and signatures.

There is a third, smaller one: [Webmentions](webmentions.md), for mentions from other websites.

## Looking something up

- [Code map](code-map.md). Folders, endpoints, files on disk, settings.
- [Deployment](deployment.md). Running a production build, the live site, and releases.
- [Troubleshooting](troubleshooting.md). Problems and their fixes.

Want to change something? [CONTRIBUTING](../CONTRIBUTING.md) is the place to start.

## The specifications

For when you want the source.

| Standard | Used for |
|---|---|
| [ActivityPub](https://www.w3.org/TR/activitypub/) and [ActivityStreams 2.0](https://www.w3.org/TR/activitystreams-core/) | Actors, inboxes, outboxes, and the shape of an activity |
| [HTTP Signatures](https://datatracker.ietf.org/doc/html/draft-cavage-http-signatures-12) (draft 12) | Signing deliveries |
| [WebFinger](https://www.rfc-editor.org/rfc/rfc7033) | Finding an actor by name |
| [Solid Protocol](https://solidproject.org/TR/protocol) | Pods |
| [Solid-OIDC](https://solidproject.org/TR/oidc) | Logging in |
| [Web Access Control](https://solidproject.org/TR/wac) | Who may read and write what |
| [Turtle](https://www.w3.org/TR/turtle/) and the [RDF primer](https://www.w3.org/TR/rdf11-primer/) | The story files |
| [Webmention](https://www.w3.org/TR/webmention/) and [microformats2](https://microformats.org/wiki/microformats2) | Mentions from other sites |
