# ActivityPub in OdyFeed

ActivityPub is the messaging half of OdyFeed. It is the W3C standard that lets social servers talk to each other: Mastodon speaks it, and so do many others. This page explains the handful of ideas you need, each with OdyFeed's version next to it.

## The idea in one paragraph

Everyone on the network is an **actor**. An actor has an **outbox**, where its own activities appear, and an **inbox**, where other actors deliver theirs. An **activity** is a small JSON message that says who did what to what: Athena liked a post, Odysseus created a note. To tell someone something, you put the activity in their inbox. That is the whole protocol, more or less.

## Actors

Every registered user of an OdyFeed is an actor. The actor's id is an address on OdyFeed:

```
https://odyfeed.example/api/actors/poseidon
```

Ask for it and you get the actor's profile:

```json
{
  "@context": ["https://www.w3.org/ns/activitystreams", { "toot": "http://joinmastodon.org/ns#", "…": "…" }],
  "id": "https://odyfeed.example/api/actors/poseidon",
  "type": "Person",
  "preferredUsername": "poseidon",
  "name": "Poseidon",
  "inbox": "https://odyfeed.example/api/actors/poseidon/inbox",
  "outbox": "https://odyfeed.example/api/actors/poseidon/outbox",
  "followers": "https://odyfeed.example/api/actors/poseidon/followers",
  "following": "https://odyfeed.example/api/actors/poseidon/following",
  "url": "https://odyfeed.example/api/actors/poseidon",
  "published": "2026-01-20T15:49:58.412Z",
  "tone": "wraakzuchtig, almachtig",
  "publicKey": {
    "id": "https://odyfeed.example/api/actors/poseidon#main-key",
    "owner": "https://odyfeed.example/api/actors/poseidon",
    "publicKeyPem": "-----BEGIN PUBLIC KEY-----\n…"
  }
}
```

The profile is the business card of the actor. It tells other servers where to deliver (`inbox`), where to read (`outbox`), and which key to check signatures with (`publicKey`). `tone` is OdyFeed's own addition: the mood a storyteller writes in.

OdyFeed builds this document once, when you register, and saves it in your pod as `profile/activitypub`. The endpoint reads it from there every time (`createActorProfile` in `server/utils/actorHelpers.ts`).

## Finding an actor by name: WebFinger

People do not type addresses, they type names like `@poseidon@odyfeed.example`. WebFinger turns the name into the address. A server that wants to find Poseidon asks:

```
GET /.well-known/webfinger?resource=acct:poseidon@odyfeed.example
```

and OdyFeed answers:

```json
{
  "subject": "acct:poseidon@odyfeed.example",
  "aliases": ["https://odyfeed.example/api/actors/poseidon"],
  "links": [
    { "rel": "self", "type": "application/activity+json", "href": "https://odyfeed.example/api/actors/poseidon" },
    { "rel": "http://webfinger.net/rel/profile-page", "type": "text/html", "href": "https://odyfeed.example/actors/poseidon" }
  ]
}
```

The `self` link is the actor. The other one is the page a person can look at. OdyFeed answers only for its own domain, taken from `BASE_URL`, and only for usernames that registered (`server/routes/.well-known/webfinger.ts`).

## Activities

An activity is JSON with at least a `type`, an `actor` and an `object`. Two real ones follow.

**A post.** This is what sits in Odysseus's outbox for the first event of the story. A `Create` activity wraps a `Note`:

```json
{
  "@context": "https://www.w3.org/ns/activitystreams",
  "id": "https://odyfeed.example/api/actors/odysseus/status/8c1d…",
  "type": "Create",
  "actor": "https://odyfeed.example/api/actors/odysseus",
  "published": "2026-01-20T15:45:23.000Z",
  "to": ["https://www.w3.org/ns/activitystreams#Public"],
  "object": {
    "@context": "https://www.w3.org/ns/activitystreams",
    "id": "https://odyfeed.example/api/actors/odysseus/status/8c1d…",
    "type": "Note",
    "published": "2026-01-20T15:45:23.000Z",
    "attributedTo": "https://odyfeed.example/api/actors/odysseus",
    "content": "Een onbekende stad, een wanhoopsoorlog. …",
    "to": ["https://www.w3.org/ns/activitystreams#Public"],
    "myth:aboutEvent": "https://odyfeed.example/events/01-trojan-horse"
  }
}
```

`to` says who it is for. The special address `…#Public` means everyone. `myth:aboutEvent` is OdyFeed's own field: it ties the post to an event of the Odyssey, and the timeline groups by it.

**A like.** Athena likes that post:

```json
{
  "@context": "https://www.w3.org/ns/activitystreams",
  "type": "Like",
  "id": "https://odyfeed.example/api/actors/athena/outbox/1769000000000-like",
  "actor": "https://odyfeed.example/api/actors/athena",
  "object": "https://odyfeed.example/api/actors/odysseus/status/8c1d…",
  "to": ["https://odyfeed.example/api/actors/odysseus"]
}
```

Here the object is only the address of the post, and the like is addressed to its author. The browser builds likes and replies in `app/api/activities.ts`.

## The outbox: sending

To do something, you post an activity to your own outbox:

```
POST /api/actors/athena/outbox
```

The server (`server/api/actors/[username]/outbox.post.ts`):

1. Checks the session cookie: only Athena may post to Athena's outbox, and the activity's `actor` has to be her.
2. Accepts the types `Create`, `Like`, `Follow`, `Undo` and `Announce`. The app itself sends three of them: `Create` for a reply, `Like`, and `Undo` to take a like back.
3. Saves the activity in her pod, in `social/outbox/`.
4. Delivers it, as described below.
5. Answers `201` with the result: `"federated": { "total": 1, "successful": 1, "failed": 0 }`.

Reading works for everyone. `GET /api/actors/athena/outbox` returns an `OrderedCollection` with the number of activities and a link to the first page; `?page=1` returns the activities themselves, `ACTIVITYPUB_PAGE_SIZE` to a page.

## Delivery

Delivery is in `server/utils/federation.ts`, and it is short:

1. Collect the addresses in `to` and `cc`, and drop `…#Public`: that one is a label, not a place.
2. Fetch each address. It is an actor's profile, and the profile names an inbox.
3. POST the activity to each inbox, all at once, each request signed with the sender's key.

It makes no difference whether the inbox is on another server or on the same OdyFeed. The request goes over HTTP either way.

## Signatures: proving who sent it

An inbox accepts letters from the whole internet, so every letter has to prove where it came from. ActivityPub servers do that with HTTP Signatures.

Each actor has an RSA key pair, 2048 bits, made at registration (`generateActorKeyPair` in `server/utils/crypto.ts`). The public half is in the profile, for everyone. The private half is in the actor's pod, in `settings/keys.json`, readable by the owner only.

To sign a request, the sender writes down a few facts about it, one per line:

```
(request-target): post /api/actors/odysseus/inbox
host: odyfeed.example
date: Mon, 30 Nov 2026 14:00:00 GMT
digest: SHA-256=X48E9qOokqqrvdts8nOJRJN3OWDUoyWxBf7kbu9DBPE=
```

The `digest` is a hash of the body, so the body cannot be swapped. The sender signs those four lines with the private key and sends the result along in a header:

```
Signature: keyId="https://odyfeed.example/api/actors/athena#main-key",algorithm="rsa-sha256",headers="(request-target) host date digest",signature="kV3s…"
```

The receiver (`server/utils/httpSignature.ts`) reads `keyId`, fetches that actor's profile, takes the public key from it, rebuilds the same four lines from the request it got, and checks the signature against them. A match means the holder of Athena's private key sent exactly this request. No match, and the inbox answers `401`.

## The inbox: receiving

```
POST /api/actors/odysseus/inbox
```

Anyone may post here, with a valid signature. The server (`server/api/actors/[username]/inbox.post.ts`) checks the signature first, then looks at the type:

| Type | What OdyFeed does |
|---|---|
| `Follow` | Sends an `Accept` back to the follower's inbox, signed with Odysseus's key, and saves the follow in `social/followers/`. |
| `Like` | Adds the sender to the `likes` of the post, in Odysseus's outbox. |
| `Undo` of a `Like` | Removes the sender from the `likes`. |
| `Create` of a reply | Adds the reply's address to the `replies` of the post it answers. |
| `Announce`, `Accept` | Keeps them in the inbox. |

Every one of these is first saved in `social/inbox/` in Odysseus's pod. Any other type gets a polite `202` and is not kept.

The inbox can be read by its owner only: `GET /api/actors/odysseus/inbox` needs Odysseus's session cookie.

### A follow, start to finish

```mermaid
sequenceDiagram
    participant R as Another server
    participant S as OdyFeed server
    participant P as Odysseus's pod

    R->>S: GET /.well-known/webfinger?resource=acct:odysseus@…
    S-->>R: the actor's address
    R->>S: GET /api/actors/odysseus
    S->>P: read profile/activitypub
    S-->>R: the profile, with inbox and public key
    R->>S: POST /api/actors/odysseus/inbox<br/>a signed Follow
    S->>R: GET the follower's profile
    Note over S: check the signature
    S->>P: save the Follow in social/inbox/
    S->>P: read settings/keys.json
    S->>R: POST to the follower's inbox<br/>a signed Accept
    S->>P: save the Follow in social/followers/
    S-->>R: 202 Accepted
```

Every follow is accepted. There is no approval step.

## The endpoints

| Method | Address | Who | What |
|---|---|---|---|
| GET | `/.well-known/webfinger` | Everyone | Name to actor address. |
| GET | `/.well-known/host-meta` | Everyone | Points to WebFinger, for older software. |
| GET | `/api/actors/:username` | Everyone | The actor's profile. |
| GET | `/api/actors/:username/outbox` | Everyone | What the actor sent. |
| POST | `/api/actors/:username/outbox` | The actor, logged in | Send an activity. |
| GET | `/api/actors/:username/inbox` | The actor, logged in | What the actor received. |
| POST | `/api/actors/:username/inbox` | Any server, signed | Deliver an activity. |
| GET | `/api/actors/:username/followers` | Everyone | The followers collection. |
| GET | `/api/actors/:username/following` | Everyone | The following collection. |
| GET | `/api/actors/:username/status/:statusId` | Everyone | One post, as a `Note`. |

ActivityPub answers come with the content type `application/ld+json; profile="https://www.w3.org/ns/activitystreams"`.

## Try it

With an actor registered (see [Getting started](getting-started.md)):

```bash
# The profile
curl https://your-address/api/actors/poseidon

# The first page of the outbox
curl "https://your-address/api/actors/poseidon/outbox?page=1"

# One post: take an id from the outbox
curl https://your-address/api/actors/poseidon/status/THE-ID
```

The server writes what it does to `logs/activitypub.log`: every delivery, every signature it checked, every file it saved in a pod. Keep it open in a second terminal with `tail -f logs/activitypub.log` and like a post. You can watch the like travel.
