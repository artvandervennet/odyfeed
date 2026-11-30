# Changelog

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
