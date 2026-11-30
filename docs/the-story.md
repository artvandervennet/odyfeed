# The story

OdyFeed's timeline is the Odyssey: fifteen events, from the wooden horse at Troy to the reunion with Penelope, told by three of the people who were there. Odysseus lived all of it. Athena helped. Poseidon did the opposite.

None of that is hard-coded. The story is data, in three small files in `public/`. This page explains the files, how they turn into posts, and how to add to them.

## The cast

`public/actors.ttl`:

```turtle
@prefix myth: <https://odyfeed.vandervennet.art/vocab#> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .
@base <https://odyfeed.vandervennet.art/> .

<actors/poseidon>
    a myth:Actor ;
    foaf:name "Poseidon" ;
    myth:tone "wraakzuchtig, almachtig" ;
    myth:avatar "https://api.dicebear.com/7.x/avataaars/svg?seed=poseidon" .
```

This is Turtle, a way of writing down facts as short sentences. Each sentence has three parts: a thing, a property, a value. Read the block above aloud:

- `<actors/poseidon>` **is a** `myth:Actor`.
- His **name** is "Poseidon".
- His **tone** is "wraakzuchtig, almachtig": vengeful, almighty.

A semicolon means "and about the same thing", a full stop ends it. The `@prefix` lines are abbreviations: `foaf:name` is short for `http://xmlns.com/foaf/0.1/name`, a property that many other datasets use for a name too. That shared vocabulary is the point of this kind of data, which goes by the name RDF or Linked Data.

There are three actors:

| Username | Name | Tone |
|---|---|---|
| `odysseus` | Odysseus | slim, berekend, volhardend (clever, calculating, persistent) |
| `poseidon` | Poseidon | wraakzuchtig, almachtig (vengeful, almighty) |
| `athena` | Athena | beschermend, strategisch (protective, strategic) |

The story is written in Dutch, and so are the posts. The interface is in English.

## The events

`public/events.ttl` has one block per event:

```turtle
<events/02-cyclops-cave>
    a myth:Event ;
    dct:title "In de grot van de Cyclopen" ;
    myth:sequence 2 ;
    myth:location "Eiland van de Cyclopen" ;
    myth:description "Polyphemus, de eenogige reus, verslindt enkele mannen totdat Odysseus hem verblind." ;
    myth:involvesActor <actors/odysseus>, <actors/poseidon> .
```

`myth:sequence` is the event's place in the story. `myth:involvesActor` says who has something to say about it: here Odysseus, who blinded the Cyclops, and Poseidon, who is the Cyclops's father and takes it personally.

| # | Id | Title | In English | Who posts |
|---|---|---|---|---|
| 1 | `01-trojan-horse` | De list van het paard | The trick of the horse | Odysseus, Athena |
| 2 | `02-cyclops-cave` | In de grot van de Cyclopen | In the cave of the Cyclopes | Odysseus, Poseidon |
| 3 | `03-poseidon-curse` | De vloek van Poseidon | Poseidon's curse | Poseidon, Odysseus |
| 4 | `04-circe-transformation` | De betovering van Circe | Circe's spell | Odysseus, Athena |
| 5 | `05-underworld` | De afdaling in Hades | The descent into Hades | Odysseus |
| 6 | `06-sirens-song` | Het lied van de Sirenen | The song of the Sirens | Odysseus |
| 7 | `07-scylla-charybdis` | Tussen Scylla en Charybdis | Between Scylla and Charybdis | Odysseus |
| 8 | `08-zeus-storm` | De toorn van Zeus | The wrath of Zeus | Odysseus, Poseidon |
| 9 | `09-calypso-island` | Gevangen op Ogygia | Captive on Ogygia | Odysseus |
| 10 | `10-phaeacians-shore` | Gestrand op Scheria | Washed ashore on Scheria | Odysseus |
| 11 | `11-return-ithaca` | Terugkeer naar Ithaka | Return to Ithaca | Odysseus, Athena |
| 12 | `12-father-son-reunion` | Vader en zoon herenigd | Father and son reunited | Odysseus |
| 13 | `13-bow-contest` | De wedstrijd van de boog | The contest of the bow | Odysseus, Athena |
| 14 | `14-suitors-slaughter` | De slachting van de vrijers | The slaughter of the suitors | Odysseus, Athena |
| 15 | `15-penelope-reunion` | Hereniging met Penelope | Reunion with Penelope | Odysseus |

That makes fifteen posts for Odysseus, five for Athena and three for Poseidon.

## The vocabulary

`foaf:name` and `dct:title` come from vocabularies that already existed. Nobody had one for the tone of a Greek god, so OdyFeed has its own: `public/vocab.ttl` defines `myth:Actor`, `myth:Event`, `myth:tone`, `myth:sequence`, `myth:involvesActor`, `myth:aboutEvent` and a few more, each with a one-line description.

The three files are also served as data, with the content type `text/turtle`:

| Address | File |
|---|---|
| `/actors` | `public/actors.ttl` |
| `/events` | `public/events.ttl` |
| `/vocab` | `public/vocab.ttl` |

## From data to posts

The server reads the Turtle with the [N3](https://github.com/rdfjs/N3.js) parser (`server/utils/rdf.ts`) and turns it into plain objects: a list of actors, a list of events in story order.

The posts are written when a storyteller registers. If the username someone picks is one of the three in `actors.ttl`, `server/utils/postGenerator.ts` takes every event that involves that actor and asks OpenAI's `gpt-4o-mini` for a post. The prompt is in Dutch. In English it comes to:

> Write a short social media post from the perspective of the Greek mythological figure Poseidon. The event is: "In de grot van de Cyclopen". Description of the event: "…". Poseidon's tone is: "wraakzuchtig, almachtig". Keep it short and punchy. Not too many emoji. It should read like a tweet from Poseidon, if he were real.

Each answer becomes an ActivityPub `Note` with one extra field that names its event:

```json
"myth:aboutEvent": "https://odyfeed.example/events/02-cyclops-cave"
```

and is saved in the storyteller's pod, in `social/outbox/`. [ActivityPub](activitypub.md#activities) shows the whole post.

## From posts to the timeline

`server/api/timeline.get.ts` collects the posts of the three storytellers from their pods and sorts each one under its event. It matches on the last part of the event's address, `02-cyclops-cave`, and ignores the domain in front. A post written when the site lived at another address still finds its event after a move. That has happened once.

Events without a post are left out, so the timeline grows as storytellers join.

On the home page, the bar at the bottom of the screen is the same story as a sea chart: one island per event, a boat that sails along as you scroll, and one shark for every [webmention](webmentions.md) the site has received.

## Adding to the story

**A new event.** Add a block to `public/events.ttl` with the next `myth:sequence` and the actors involved. Posts are written at registration, so a storyteller who registered earlier has no post for the new event. Register that storyteller again on a fresh setup to see it (see [Starting over](getting-started.md#starting-over)).

**A new storyteller.** Add a block to `public/actors.ttl`, say `<actors/penelope>`, and name her in the `myth:involvesActor` of the events she has a view on. Whoever registers as `penelope` gets her posts, and the timeline shows them.

**A different story.** The timeline takes its cast and its events from these files alone. Replace them and it tells the Iliad instead.
