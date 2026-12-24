# NO-skcaj.github.io

Personal portfolio of Jackson Case — robotics programmer and Programming Lead for FRC Team 3824.

The site is plain HTML, CSS, and JavaScript with no build step. It is served directly from the `main` branch by GitHub Pages at <https://no-skcaj.github.io/>.

## Files

- `index.html` — portfolio homepage
- `styles.css` — layout, visual design, and responsive rules
- `script.js` — scroll-driven robot loop, filters, and small interactions
- `tier-list.html` — existing FRC 3824 programmer tier list, updated daily by `.github/workflows/update-rankings.yml`
- `assets/` — local avatar and favicon

## Local preview

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## Notes

The scroll animation in the "Four steps. One loop." section is driven by scroll position with a sticky stage. It does not hijack the mouse wheel. The layout falls back to a static stacked view when JavaScript is unavailable or `prefers-reduced-motion` is enabled.
