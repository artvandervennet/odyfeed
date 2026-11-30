# Troubleshooting

Start with the log. The server writes what it does to `logs/activitypub.log`, in plain sentences:

```bash
tail -f logs/activitypub.log
```

Most problems below show up there as a line that starts with `[ERROR]`.

## The timeline is empty

The timeline shows the posts of `odysseus`, `poseidon` and `athena`, read from their pods. It is empty when none of those usernames is registered on your OdyFeed, or when the one that is has no posts.

```bash
grep "\[Timeline\]" logs/activitypub.log | tail
```

- `No registered users found`: nobody registered yet. See [Become Poseidon](getting-started.md#5-become-poseidon).
- `Skipping non-myth user`: someone registered under another name. That works for liking and replying, and adds nothing to the timeline.
- `No activities found for poseidon`: he registered, and no posts were written. See the next entry.

## A storyteller registered and has no posts

The posts are written once, during registration, by OpenAI. Two things stop that:

- **No `OPENAI_API_KEY`.** Registration ends with "Failed to generate posts for actor".
- **A key that does not work**, such as the placeholder from `.env.example`. Registration succeeds and every post fails. The log has a line `Failed to generate post for poseidon` per event.

In both cases the username is already taken by your WebID, so registering again changes nothing. To redo it:

1. Stop the server and put a working key in `.env`.
2. Open `data/users/webid-mappings.json` and remove the entry for your WebID. If it is the only one, `rm -rf data` does the same.
3. Start the server, log in and register again.

## "Blocked request. This host is not allowed"

Vite, the dev server, only answers for hosts it knows. Add your tunnel's host to `vite.server.allowedHosts` in `nuxt.config.ts` and restart `pnpm dev`. A leading dot allows every subdomain: `'.example.dev'`.

## Login ends with an error on the setup page

Check three things:

- **You opened OdyFeed on the address in `BASE_URL`.** A login starts and ends on that address, and the cookie that ties the two halves together belongs to that host. Start on `localhost:3000` with a tunnel address in `BASE_URL`, and the second half cannot find the first.
- **The provider can reach you.** From another network, or with your phone off Wi-Fi:

  ```bash
  curl https://your-address/clientid.jsonld
  ```

  The `client_id` in the answer has to be exactly that address.
- **`BASE_URL` has no slash at the end.**

After changing `.env`, restart the server.

## The provider you want is not in the list

In the login dialog, choose **Use custom provider** and enter the provider's address. Read [what OdyFeed expects from a provider](solid.md#what-odyfeed-expects-from-a-provider) first.

## An actor's page says "Actor profile not found or session expired"

The server reads an actor's profile from the pod, logged in as that actor. When the stored login for that pod stops working, it cannot. The owner of the pod logs in to OdyFeed again, and the server has a fresh login to work with.

## A like or a reply does not arrive

The server delivers activities over its public address, even to actors on the same OdyFeed. For a like on Poseidon's post it fetches `BASE_URL/api/actors/poseidon` and posts to his inbox there.

- The tunnel has to be running.
- `BASE_URL` has to be the address the actors were registered under. Their inbox addresses were written into the pod with the `BASE_URL` of that day.

The log shows each step: `Sending activity Like to inbox`, then `Successfully delivered` or `Failed to deliver` with the status code. A `401` from an inbox means the signature did not check out: look for `HTTP signature verification failed` a few lines further.

## A webmention is refused

| Answer | What it means |
|---|---|
| `Target must be on this site` | The `target` is on another host than `BASE_URL`. |
| `Target post not found` | The `target` is the address of a post, and that post does not exist or is not public. |
| `Source does not link to target` | The server fetched the `source` page and did not find a link to the target in it, or could not fetch the page at all. The server has to be able to reach it. |

See [Webmentions](webmentions.md).

## Strange errors after pulling new code

Nuxt keeps generated files in `.nuxt/`. Throw them away and let the install rebuild them:

```bash
rm -rf .nuxt node_modules/.cache
pnpm install
```

## Still stuck

Open an issue at [github.com/artvandervennet/odyfeed/issues](https://github.com/artvandervennet/odyfeed/issues) with what you did, what you expected, and the lines from the log around the moment it went wrong. Leave tokens and keys out.
