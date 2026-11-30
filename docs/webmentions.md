# Webmentions

A webmention is a way for one website to tell another: "I linked to you." It is a W3C standard, a good deal smaller than ActivityPub, and it needs no account anywhere. If you write about OdyFeed on your own site, your site can let OdyFeed know, and OdyFeed lists you in its footer. Link to one post, and you are listed under that post.

## How it goes

Nausicaa writes a post on her own site with a link to an OdyFeed page. Her site then sends OdyFeed two addresses:

```bash
curl -X POST https://odyfeed.example/api/webmentions \
  -d "source=https://nausicaa.example/a-ship-on-the-beach" \
  -d "target=https://odyfeed.example/about"
```

`source` is her post. `target` is the OdyFeed page she linked to. That can be the site (the home page, the About page, an actor's page) or one post, such as `https://odyfeed.example/actors/poseidon/status/c603fcca-3674-4fed-bf02-95e7f6d81c2e`.

OdyFeed does not take her word for it (`server/api/webmentions/index.post.ts`):

1. It checks that the target is on this site: the address has to be on the host in `BASE_URL`.
2. If the target is a post, it checks that the post exists and that anyone may read it.
3. It fetches the source page and looks for a link to the target in it. No link, no mention. A slash at the end makes no difference: a link to `https://odyfeed.example` counts for the target `https://odyfeed.example/`.
4. It reads what it can about the post from the page itself: who wrote it, when, and what it says.
5. It saves the mention and answers `202 Accepted`. A mention of a post goes in `data/webmentions/posts/<username>/<id>.json`, every other one in `data/webmentions/site.json`.

Other sites find the endpoint because every OdyFeed page announces it in its `<head>`:

```html
<link rel="webmention" href="/api/webmentions">
```

## What OdyFeed reads from your page

Step 4 uses [microformats](https://microformats.org/wiki/microformats2): class names that mark up a page so a program can read it. Here is a source page that gives OdyFeed everything it looks for:

```html
<article class="h-entry">
  <p class="e-content">
    Reading about <a class="u-in-reply-to" href="https://odyfeed.example/about">OdyFeed</a> tonight.
  </p>
  <a class="p-author h-card" href="https://nausicaa.example/">Nausicaa</a>
  <time class="dt-published" datetime="2026-11-30T12:00:00Z">30 November</time>
</article>
```

The class on the link says what kind of mention it is:

| Class on the link | Kind |
|---|---|
| `u-in-reply-to` | a comment |
| `u-like-of` | a like |
| `u-repost-of` | a repost |
| none of these | a mention |

A page without any microformats still counts, as long as it has the link. It is listed as a plain mention.

OdyFeed's own About page is marked up this way too (`app/pages/about.vue`): it is an `h-entry` that replies to a neighbouring project, so it can be the source of a webmention as well as a target.

## Where mentions show up

`GET /api/webmentions/site` returns the mentions of the site:

```json
{
  "total": 1,
  "items": [
    {
      "id": "wm-ed1b7fd3-2981-436b-a451-ee24f31cb657",
      "source": "https://nausicaa.example/a-ship-on-the-beach",
      "target": "https://odyfeed.example/about",
      "type": "comment",
      "verified": true,
      "received": "2026-11-30T13:48:15.013Z",
      "author": { "name": "Nausicaa", "url": "https://nausicaa.example/" },
      "content": { "text": "Reading about OdyFeed tonight." },
      "published": "2026-11-30T12:00:00Z"
    }
  ]
}
```

The footer of every page shows the count and the most recent ones. On the home page, each of them also adds a shark to the sea in the progress bar. Write about OdyFeed and you put a shark in the water.

`GET /api/webmentions/posts/<username>/<id>` returns the mentions of one post, in the same shape. The post's own page lists them under its replies: comments, likes, then the rest.

There are two forms for when your site does not send webmentions itself. The one in the footer of every page mentions the site: paste the address of a page of yours that links to OdyFeed's home address. The one on a post's page, under the post's webmentions, mentions that post: your page has to link to that page's address.

Sending the same source and target again replaces the earlier mention, so you can update your post and send it once more.
