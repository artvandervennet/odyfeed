# How it works

OdyFeed is a social feed where the server owns almost nothing. The posts are in the pods of the people who wrote them. The server's job is to fetch them, show them, and pass messages along.

This page is the tour. Two companion pages go deeper: [Solid](solid.md) for the storage half, [ActivityPub](activitypub.md) for the messaging half.

## The three parts

```mermaid
flowchart LR
    B["Browser<br/>the Vue app"]
    S["OdyFeed server<br/>Nitro"]
    P1[("Poseidon's pod")]
    P2[("Your pod")]
    O["Other ActivityPub<br/>servers"]

    B -- "JSON over HTTP" --> S
    S -- "reads and writes files" --> P1
    S -- "reads and writes files" --> P2
    S <-- "signed activities" --> O
```

**The browser** runs a Vue app (Nuxt, rendered entirely in the browser). It draws the timeline and builds the activities you send: a like, a reply. It only ever talks to the OdyFeed server.

**The OdyFeed server** is the Nitro server that ships with Nuxt, in `server/`. It answers the browser, speaks ActivityPub to other servers, and reads and writes pods. It has no database.

**The pods** are folders on the web, one per person, hosted by a Solid provider such as solidcommunity.net. Poseidon's posts are JSON files in Poseidon's pod.

## Who keeps what

| Where | What |
|---|---|
| A pod | The actor's ActivityPub profile, everything the actor sent (`social/outbox/`), everything the actor received (`social/inbox/`), who follows the actor (`social/followers/`), and the actor's private signing key (`settings/keys.json`). |
| The server, in `data/` | Which WebID took which username, who is logged in, and the webmentions the site received. |
| The repository, in `public/` | The story: three actors and fifteen events, as Turtle files. See [The story](the-story.md). |
| The browser | A session cookie and your light or dark choice. |

Delete `data/` and no post is lost. Delete a pod and that actor's posts are gone.

## One address, one file

A post has a public address on OdyFeed and a file in a pod. They are not the same thing:

| | |
|---|---|
| The post's address | `https://odyfeed.example/api/actors/poseidon/status/3f2a…` |
| The file | `https://poseidon.solidcommunity.net/social/outbox/3f2a….json` |

The rest of the world knows only the address. When someone asks for it, the server looks up which pod belongs to `poseidon`, reads the file with that id from `social/outbox/`, and returns the post inside it. The same goes for an actor's profile, inbox and outbox: each has an address under `/api/actors/poseidon` and lives in the pod.

## The server acts for you

Your browser never touches your pod. When you log in, your Solid provider gives the OdyFeed server a token that lets it read and write your pod as you. The server keeps that token in `data/sessions/` and uses it whenever your pod is involved, including when you are not there: if Athena likes one of your posts at three in the morning, the server writes her like into your pod.

That is the trade OdyFeed makes. Your data sits in a place you control, and you trust the OdyFeed you logged in to with the key to it. [Solid](solid.md#logging-in) describes the login.

## Opening the timeline

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as OdyFeed server
    participant P as Storyteller pods

    B->>S: GET /api/timeline
    Note over S: Who registered as odysseus,<br/>poseidon or athena?
    S->>P: list social/outbox/
    P-->>S: the files in it
    S->>P: read the files, eight at a time
    P-->>S: one activity per file
    Note over S: keep the posts, drop the replies,<br/>group by event
    S-->>B: events, each with its posts
```

The server reads `data/users/webid-mappings.json` to find the pods of the three storytellers, then reads the three outboxes side by side. Every file holds one activity. The server keeps the ones that create a post and are not a reply to something.

Each post names the event it is about, in a field called `myth:aboutEvent`. The server reads the fifteen events from `public/events.ttl`, puts every post under its event, and returns the events in the order of the story. The browser draws one section per event, with a small boat in the progress bar that sails from island to island as you scroll.

Reading the pods costs one request per post, so the server keeps the timeline it built in memory (`server/utils/timelineCache.ts`). A visitor gets that one at once. When it is older than a minute they still get it, and the server builds a new one behind the request, for whoever comes next. A new post, a like or a reply throws the kept timeline away, so the next request reads the pods and shows it. The server also builds the timeline when it starts.

The page asks for the timeline in its first lines, before the app itself has loaded (`nuxt.config.ts`), and the app picks that answer up.

## Liking a post

You are logged in as Athena and you like Poseidon's post about the Cyclops.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as OdyFeed server
    participant A as Athena's pod
    participant P as Poseidon's pod

    B->>S: POST /api/actors/athena/outbox<br/>a Like activity
    S->>A: save the Like in social/outbox/
    S->>A: read settings/keys.json
    Note over S: Who is this for? Poseidon.<br/>Fetch his profile, find his inbox.
    S->>S: POST /api/actors/poseidon/inbox<br/>signed with Athena's key
    Note over S: Fetch Athena's profile,<br/>check the signature with her public key
    S->>P: save the Like in social/inbox/
    S->>P: add Athena to the post's likes<br/>in social/outbox/
    S-->>B: 201 Created
```

Step by step:

1. The browser builds a `Like` activity and posts it to **your own outbox**. It also bumps the like count on screen straight away, without waiting.
2. The server checks that you are Athena, saves the activity in Athena's pod, and reads her private key from the same pod.
3. The activity is addressed to Poseidon. The server fetches his ActivityPub profile, finds his inbox address there, signs the request with Athena's key, and delivers it.
4. Poseidon's inbox happens to be on the same OdyFeed. That changes nothing: the server sends itself a real HTTP request and checks the signature as it would for a stranger. To check it, it fetches Athena's profile and takes her public key from it.
5. The like is saved in Poseidon's inbox. The server then opens the liked post in his outbox and adds Athena to its list of likes. That list is where the count on the timeline comes from.

Taking a like back sends an `Undo` down the same road, and the server removes Athena from the list.

## Replying

A reply travels the same way, with a bigger parcel: a `Create` activity carrying a `Note`, which is ActivityPub's word for a short post. The note says which post it answers (`inReplyTo`).

The reply is saved in your outbox under its own id, so it has an address like any post. On Poseidon's side, the server saves the activity in his inbox and adds the reply's address to the `replies` of the post it answers. When someone opens that post, the browser follows those addresses and shows the replies underneath.

## Reading your inbox

The **Inbox** page asks the server for `/api/actors/athena/inbox`. Only Athena gets an answer: the server checks the session cookie. It lists `social/inbox/` in her pod, reads the activities, and the page sorts them into likes, follows and replies.

## Where the code is

| What | Where |
|---|---|
| The timeline | `server/api/timeline.get.ts`, `server/utils/timeline.ts`, `server/utils/timelineCache.ts` |
| Outbox and inbox | `server/api/actors/[username]/outbox.post.ts`, `inbox.post.ts` |
| Every read and write in a pod | `server/utils/podStorage.ts` |
| Signing and delivering | `server/utils/crypto.ts`, `server/utils/federation.ts` |
| Checking a signature | `server/utils/httpSignature.ts` |
| Building a like or a reply | `app/api/activities.ts` |

[Code map](code-map.md) has the full list.
