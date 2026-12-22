<p align="center">
  <img src="logo_readme.png" alt="JotTick Logo" width="100">
</p>

# JotTick Website

The source for [jottick.com](https://jottick.com), the project website for JotTick: a notes, checklists, tasks, calendar and points integration for Home Assistant.

The site is a static page that runs the real JotTick 2.0 sidebar page in your browser, talking to a pretend Home Assistant. Nothing is saved: every change lives only in your browser tab and resets when you reload.

The demo of the classic 1.6 dashboard is still there at `classic.html`.

## JotTick

The integration itself lives at [github.com/gelatinescreams/JotTick](https://github.com/gelatinescreams/JotTick). Installation steps, documentation and the changelog are all there. The current release is 2.0.0.

## Run locally

No build step is needed, but the page uses JavaScript modules, so open it through a small web server instead of straight from the file. Any static file server works, for example:

```
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Files

* `index.html`: the page, with the pretend Home Assistant sidebar
* `panel/`: a copy of `custom_components/jottick/frontend/` from the integration. Copy it over again whenever the integration's frontend changes
* `demo/backend.js`: the pretend Home Assistant. It answers the same service calls the integration does, keeps the sample data in memory and shows phone notifications on screen
* `demo/main.js`: starts the demo and handles the pretend Home Assistant sidebar, Assist and the phone popup
* `demo/ha.js`: the pretend Home Assistant pages that show what JotTick adds outside its own page: To do lists, Calendar, an Overview dashboard and Settings with the JotTick device and actions
* `demo/services.json`: the JotTick actions, made from the integration's `services.yaml`
* `classic.html`: the old demo of the classic dashboard
* `logo.png`, `logo_readme.png`, favicons and touch icons: images used by the page and link previews
* `CNAME`: custom domain for GitHub Pages

## License

MIT License, the same as the [main JotTick repository](https://github.com/gelatinescreams/JotTick/blob/main/LICENSE).
