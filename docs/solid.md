# Solid in OdyFeed

Solid is the storage half of OdyFeed. This page explains the three Solid ideas the app leans on (a pod, a WebID, a login that works across providers) and then shows what OdyFeed does with each.

## A pod and a WebID

A **pod** is a folder on the web that belongs to you. It has an address, it holds files and more folders, and every one of them has a rule that says who may read it and who may write to it. A company that hosts pods is a Solid provider. OdyFeed does not host pods: you bring one.

A **WebID** is your name on the web, written as an address:

```
https://nausicaa.solidcommunity.net/profile/card#me
```

Follow that address and you get a small document about Nausicaa, served from her own pod. When she logs in somewhere, her provider confirms that this WebID is hers.

An app that works with Solid does not keep your data. It asks to use your pod, you say yes or no, and you can change your mind later at your provider.

## Logging in

OdyFeed has no passwords. You prove who you are at your Solid provider, and the provider vouches for you. The protocol is Solid-OIDC, which is OpenID Connect (the thing behind "Log in with Google") with a few additions so that any app can work with any provider without signing up with it first.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as OdyFeed server
    participant I as Solid provider

    B->>S: GET /api/auth/login?issuer=https://solidcommunity.net
    S-->>B: redirect to the provider
    B->>I: "OdyFeed wants to use your pod"
    I->>S: GET /clientid.jsonld
    S-->>I: who OdyFeed is, where to send the user back
    Note over B,I: you log in and say yes
    I-->>B: redirect to /api/auth/callback with a code
    B->>S: GET /api/auth/callback?code=…
    S->>I: swap the code for tokens
    I-->>S: your WebID, an access token, a refresh token
    S-->>B: session cookie, redirect to /setup
```

1. In the login dialog you pick a provider. The list has Inrupt PodSpaces, solidcommunity.net and solidweb.org, and a field for any other address.
2. The server starts the login with Inrupt's `@inrupt/solid-client-authn-node` library and sends your browser to the provider.
3. The provider has never heard of OdyFeed. It finds out by downloading the **client ID document**, a small JSON file that OdyFeed serves about itself:

   ```json
   {
     "@context": "https://www.w3.org/ns/solid/oidc-context.jsonld",
     "client_id": "https://odyfeed.example/clientid.jsonld",
     "client_name": "OdyFeed",
     "redirect_uris": ["https://odyfeed.example/api/auth/callback"],
     "scope": "openid webid offline_access",
     "grant_types": ["authorization_code", "refresh_token"],
     "response_types": ["code"],
     "token_endpoint_auth_method": "none"
   }
   ```

   The app's identity is the address of this file. Both addresses in it are built from `BASE_URL`, which is why that setting has to be the address the provider can reach.
4. You log in and agree. The provider sends your browser back to `/api/auth/callback` with a one-time code.
5. The server swaps the code for tokens. `offline_access` in the scope asks for a **refresh token**: with it, the server can get a fresh access token whenever it needs one, long after you closed the tab.
6. The server stores the session and gives your browser a cookie named `odyfeed_session`. It lasts seven days and JavaScript cannot read it.

The tokens are bound to a key pair that the server generated for this login (the technique is called DPoP). A token copied off the wire is useless without that key.

After this, the server can work in your pod as you. It does that for every request that involves your pod: showing your inbox, saving your like, and writing into your pod when someone else likes your post.

### What the server stores about a login

| File | What is in it |
|---|---|
| `data/sessions/<hash of your WebID>.json` | Your WebID, username, provider and refresh token. |
| `data/sessions/session-id-map.json` | Which cookie belongs to which WebID. |
| `data/sessions/pending-session-map.json` | Logins that are halfway: started, not yet back from the provider. Kept on disk so a server restart in the meantime does not break the login. |
| `data/solid-sessions/` | The Inrupt library's own storage, including the DPoP keys. |

Logging out deletes the session file and the cookie.

## Registering: what OdyFeed makes in your pod

The first time you log in, OdyFeed asks for a username. With that, it sets up your pod. For Poseidon, with a pod at `https://poseidon.solidcommunity.net/`:

| In the pod | What it is | Who may read | Who may write |
|---|---|---|---|
| `profile/activitypub` | Poseidon's ActivityPub profile, as JSON. | Everyone | Poseidon |
| `social/outbox/` | One file per activity Poseidon sent: his posts, likes and replies. | Everyone | Poseidon |
| `social/inbox/` | One file per activity Poseidon received. | Poseidon | Poseidon. Everyone may add a file. |
| `social/followers/` | One file per follower. | Everyone | Poseidon |
| `social/following/` | Reserved for the actors Poseidon follows. | Everyone | Poseidon |
| `social/activities/` | Reserved, private. | Poseidon | Poseidon |
| `settings/keys.json` | Poseidon's private signing key. | Poseidon | Poseidon |
| `settings/publicTypeIndex.ttl` | A table of contents for other Solid apps. | Everyone | Poseidon |
| `settings/privateTypeIndex.ttl` | The same, for things that are not public. | Poseidon | Poseidon |

"Poseidon" in the last two columns means: Poseidon, and the OdyFeed server acting for him.

The **type indexes** are a Solid convention: a list that says which kind of thing sits where. OdyFeed's public one says that the `as:Person` is at `profile/activitypub`, and points to the outbox and followers addresses on OdyFeed.

The whole setup runs in `server/api/auth/register.post.ts`, in this order: record the username in `data/users/webid-mappings.json`, make the folders and their access rules, generate the key pair, save the private key, save the profile, save the type indexes, and for a storyteller, write the posts.

## Who may read what: access control

Solid has two systems for access rules. OdyFeed uses the older and simpler one, Web Access Control (WAC). Every folder can have a companion file named `.acl` that lists who may do what. This is the one OdyFeed writes for Poseidon's inbox, `social/inbox/.acl`:

```turtle
@prefix acl: <http://www.w3.org/ns/auth/acl#>.
@prefix foaf: <http://xmlns.com/foaf/0.1/>.

<#public>
    a acl:Authorization;
    acl:accessTo <https://poseidon.solidcommunity.net/social/inbox/>;
    acl:default <https://poseidon.solidcommunity.net/social/inbox/>;
    acl:agentClass foaf:Agent;
    acl:mode acl:Append.

<#owner>
    a acl:Authorization;
    acl:accessTo <https://poseidon.solidcommunity.net/social/inbox/>;
    acl:default <https://poseidon.solidcommunity.net/social/inbox/>;
    acl:agent <https://poseidon.solidcommunity.net/profile/card#me>;
    acl:mode acl:Read, acl:Write, acl:Control.
```

Read it as two sentences. Anyone (`foaf:Agent`) may append: add something new, and nothing else. Poseidon may read, write, and change these rules (`acl:Control`). `acl:default` makes the files inside the folder follow the same rules.

That is a letterbox: the whole world can drop a letter in, and only the owner can open it. It is the right shape for an inbox.

OdyFeed has three such templates, in `server/utils/aclGenerator.ts`:

| Template | Everyone | Owner | Used for |
|---|---|---|---|
| `PublicReadOwnerWrite` | read | read, write, control | The profile, the outbox, followers, following |
| `PublicAppendPrivateRead` | append | read, write, control | The inbox |
| `PrivateOwnerOnly` | nothing | read, write, control | `settings/`, `social/activities/` |

## How a post is stored

A post is an ActivityPub activity saved as a JSON file. The server writes it with `saveFileInContainer` from `@inrupt/solid-client` and asks the pod to name the file after the post's id:

```
https://poseidon.solidcommunity.net/social/outbox/3f2a….json
```

When a like or a reply comes in for that post, the server reads the file, adds to the `likes` or `replies` list inside it, and writes it back. [ActivityPub](activitypub.md) shows what is in the file.

## What OdyFeed expects from a provider

- **The pod is at the root of the WebID's host.** For `https://poseidon.solidcommunity.net/profile/card#me`, OdyFeed works under `https://poseidon.solidcommunity.net/` (`extractPodUrlFromWebId` in `server/utils/actorHelpers.ts`).
- **Access rules are WAC**, written as `.acl` files next to the folder.
- **The provider can download the client ID document**, so `BASE_URL` is a public address.

solidcommunity.net meets all three.

## Where the code is

| What | Where |
|---|---|
| Login, callback, register, logout | `server/api/auth/` |
| The client ID document | `server/routes/clientid.jsonld.ts` |
| Turning a stored session into a working one | `server/utils/solidSession.ts` |
| Session files and the cookie | `server/utils/sessionStorage.ts`, `server/utils/sessionCookie.ts` |
| Folders, files, keys and likes in the pod | `server/utils/podStorage.ts` |
| The ACL templates | `server/utils/aclGenerator.ts` |
| The type indexes | `server/utils/typeIndexGenerator.ts` |
| The login dialog and its provider list | `app/components/LoginModal.vue`, `app/composables/useAuthProviders.ts` |
