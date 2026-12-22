# sachin-aag.github.io

Sachin Agrawal's personal site. Plain Jekyll, no custom plugins and no build step beyond what GitHub Pages runs.

**The site lives in `docs/`.** GitHub Pages builds the `previous` branch from `/docs`, so moving it breaks deployment.

## Add a post

Create `docs/_posts/YYYY-MM-DD-my-title.md`:

```markdown
---
title: "Notes on LoRA fine-tuning"
date: 2027-01-15
description: "One sentence shown in lists and link previews."
---

Your text in Markdown.
```

It appears at `/writing/my-title/`, on the home page and in the RSS feed. Posts with `archive: true` are listed under "2021 archive" on `/writing/`; leave it out for new ones. Add `homepage: false` to keep a post on `/writing/` but off the home page.

Images take a caption and their real pixel size:

```liquid
{% include figure.html src="/assets/my-post/loss.png" width="1200" height="700" caption="Training loss" %}
```

## Run locally

```bash
cd docs
bundle install
bundle exec jekyll serve
```

Then open <http://localhost:4000>. The `github-pages` gem matches the versions used in production.

## Where things are

| Path | What |
| --- | --- |
| `docs/index.html` | Home page content and diagrams |
| `docs/_includes/desk.html` | The draggable cards in the hero |
| `docs/_includes/demo-loop.html`, `demo-cite.html` | Step-through demos, shared by the home page and the ⌘K playground |
| `docs/_includes/palette.html` | ⌘K commands and playground scenes |
| `docs/_includes/node.html`, `edge.html` | Pipeline diagram building blocks |
| `docs/assets/css/main.css` | Styles; colours for both themes are at the top |
| `docs/assets/css/play.css` | Styles for the hero cards, demos and playground |
| `docs/assets/js/main.js` | Theme, copy email, toast, scroll reveal, active nav, footer clock |
| `docs/assets/js/playground.js` | Demos and the ⌘K palette, on every page |
| `docs/assets/js/home.js` | Home page only: hero cards, pipeline dots, 3,000-dot crowd |

To add a ⌘K command, copy a `role="option"` row in `palette.html`. `data-href` opens a link, `data-scene` opens a `<template id="scene-…">`, and `data-words` adds search terms. The demos are scripted and use made-up data; nothing calls an API.
