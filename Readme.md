<p align="center">
  <img src="logo_readme.png" alt="JotTick Logo" width="100">
</p>

# JotTick Website

The source for [jottick.com](https://jottick.com), the project website for JotTick: a notes, checklists, tasks, calendar and points integration for Home Assistant.

The site is a single static page with an interactive, in browser demo of the JotTick dashboard. Nothing is saved: every change lives only in your browser tab and resets when you reload.

## JotTick

The integration itself lives at [github.com/gelatinescreams/JotTick](https://github.com/gelatinescreams/JotTick). Installation steps, documentation and the changelog are all there. The current release is 1.6.1.

## Run locally

No build step or server is needed. Clone the repo and open `index.html` in any modern browser.

If you prefer to serve it, any static file server works, for example:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Files

* `index.html`: the whole site, including styles and the demo script
* `logo.png`, `logo_readme.png`, favicons and touch icons: images used by the page and link previews
* `CNAME`: custom domain for GitHub Pages

## License

MIT License, the same as the [main JotTick repository](https://github.com/gelatinescreams/JotTick/blob/main/LICENSE).
