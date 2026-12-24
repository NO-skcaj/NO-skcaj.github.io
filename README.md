# NO-skcaj.github.io

Personal portfolio of Jackson Case, a robotics programmer and the programming lead for FRC Team 3824.

The site is plain HTML, CSS, and JavaScript with no build step. It is served directly from the `main` branch by GitHub Pages at <https://no-skcaj.github.io/>.

## Files

- `index.html` — portfolio homepage
- `styles.css` — layout, typography, and responsive rules
- `script.js` — scroll state, project index, and category filters
- `tier-list.html` — existing FRC 3824 programmer tier list, updated daily by `.github/workflows/update-rankings.yml`
- `assets/` — local avatar and favicon

## Local preview

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>.

## Notes

The homepage is static. The top scroll bar and the project index use scroll position to show reading progress. Smooth scrolling is disabled when `prefers-reduced-motion` is enabled. Without JavaScript, all projects stay visible and the filter bar is hidden.
