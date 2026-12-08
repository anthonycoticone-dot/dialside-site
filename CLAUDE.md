# dialside.ca

Static site on GitHub Pages behind Cloudflare. Plain HTML, CSS and JS, no build step.

- Read DESIGN.md before touching any UI.
- After changing css/style.css or js/main.js, raise `?v=N` on their links in index.html, privacy.html and 404.html.
- No inline styles or scripts: the CSP blocks them. A new outside source needs the CSP changed in the Cloudflare "Security headers" rule and the meta tag in all 3 pages.
- Show Anthony the change before pushing. Pushing to main publishes it.
