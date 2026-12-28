# Changelog

## 1.3.2

### Patch Changes

- 92f20ca: Use Gesso 2.1.1. What changed: https://github.com/artvandervennet/gesso/blob/v2.1.1/CHANGELOG.md

## 1.3.1

### Patch Changes

- d8b5991: Use Gesso 2.1.0. What changed: https://github.com/artvandervennet/gesso/blob/v2.1.0/CHANGELOG.md

## 1.3.0

### Minor Changes

- f2a9645: OdyFeed's header menu, buttons and scheme switch are now [artui](https://github.com/artvandervennet/artui) components painted by Gesso 2, which no longer has elements of its own. The pages look and work as before; the drips, tape and brushstrokes are new drawings.

### Patch Changes

- a740059: Use Gesso 2.0.0. What changed: https://github.com/artvandervennet/gesso/blob/v2.0.0/CHANGELOG.md

## 1.2.3

### Patch Changes

- 58060a3: Use Gesso 1.10.4. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.4/CHANGELOG.md

## 1.2.2

### Patch Changes

- eab2153: Use Gesso 1.10.2. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.2/CHANGELOG.md
- f9c795f: Use Gesso 1.10.3. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.3/CHANGELOG.md

## 1.2.1

### Patch Changes

- 286f2b8: Use Gesso 1.10.1. What changed: https://github.com/artvandervennet/gesso/blob/v1.10.1/CHANGELOG.md

## 1.2.0

### Minor Changes

- ba28f92: The footer says what OdyFeed is and where to go from there: the timeline and the About page, the three storytellers, and how it is made. That fills the half that stood empty beside the webmentions.
- eb62097: The sea along the bottom of the home page is repainted. The palms are green with terracotta trunks, where they were black silhouettes. The water has three bands with light on the waves, and the islands, the boat and the sharks sit in it. The boat is a galley with a square sail. After dark the water goes deep blue and the boat carries a lantern. A shark, one for every webmention, has a swept fin, a tail that beats, a shadow under the water and a wake. Islands the boat has not reached yet are faint, as before. The boat also follows every event now: on a long event it used to stay behind. The sea no longer needs p5, a megabyte of script the home page waited for.

### Patch Changes

- 351dc0d: The home page shows its posts much sooner. The server read the storytellers' pods one post after the other for every visitor, which took three to four seconds. It now reads them side by side, keeps the timeline in memory, and builds it when it starts; a new post, a like or a reply still shows up at once. The page asks for the timeline before the app has loaded, the icons are built into the app, and the two main fonts are fetched early. An actor's page reads its posts side by side too.
- 2d6cb37: The webmention form in the footer mentions the site, whichever page you are on. It used to take the page you were reading as the target, so a page that links to OdyFeed was refused from About or an actor's page. A post's page has a form of its own for mentioning that post.

## 1.1.3

### Patch Changes

- 0d44bea: A page that mentions the site as `https://site` and again as `https://site/` is listed once. It used to be listed twice.
- 2b5b1d0: The private signing key in a Pod is readable by its owner only. Registration gave `settings/` a public-read ACL, and `settings/keys.json` inherited it.
- a7ac37b: Webmentions arrive again. The form in the footer sent them to an address that does not exist and said it had worked; it now sends them, with the page you are on as the target. A mention of a single post is kept and listed under that post, where it used to be dropped. A link to the site counts with or without a slash at the end.

## 1.1.2

### Patch Changes

- 99caa30: Rebuild the theme with Gesso 1.10.0, which writes the dark scheme with `light-dark()`. Every colour is the same; a browser without `light-dark()` now stays light. The scroll bar along the bottom of the timeline keeps the theme's colours, and the pages say in a meta tag that they have both colour schemes, so the canvas, the scrollbars and the form controls are in the visitor's scheme before any CSS has arrived.

## 1.1.1 — 2026-11-30

- chore: use Gesso 1.10.0
- fix: say that OdyFeed needs JavaScript when a browser has it off
- chore: write a changelog with every release

## 1.1.0 — 2026-11-27

- Update README.md
- feat: redesign every screen with the Gesso design system
- ci: deploy from the Raspberry Pi and drop the Plesk workflow
- fix: bring main in line with the site that runs on odyfeed.vandervennet.art
- chore: ignore the deploy lock file
- chore: use Gesso 1.4.0
- feat: give OdyFeed a logo and use it as the favicon
- chore: use Gesso 1.5.0
- feat: let the home page's title fly up into the header as the wordmark
- chore: use Gesso 1.6.0
- feat: put the logo in the header, before the name
- chore: use Gesso 1.6.1
- chore: use Gesso 1.6.2
- chore: use Gesso 1.7.0
- chore: use Gesso 1.7.1
- chore: use Gesso 1.7.2
- chore: use Gesso 1.7.3
- chore: use Gesso 1.8.0
- chore: use Gesso 1.9.0
- feat: say in the footer where to open an issue
- feat: deploy releases only, not every commit on main

## 1.0.0 — 2026-01-20

The first release.
