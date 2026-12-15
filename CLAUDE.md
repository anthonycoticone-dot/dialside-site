# dialside.ca

Static site on GitHub Pages behind Cloudflare. Plain HTML, CSS and JS, no build step.

- Read DESIGN.md before touching any UI.
- After changing css/style.css or js/main.js, raise `?v=N` on their links in index.html, privacy.html and 404.html.
- Cloudflare caches every page for 2 hours (Cache Rule "Cache whole site"). After a pushed change to any HTML page, or a new page, tell Anthony to purge: Cloudflare > Caching > Configuration > Purge Everything. Otherwise visitors can see the old page, or a cached 404 for a new one, for up to 2 hours. CSS/JS only need the `?v=N` bump.
- No inline styles or scripts: the CSP blocks them. A new outside source needs the CSP changed in the Cloudflare "Security headers" rule and the meta tag in all 3 pages.
- Show Anthony the change before pushing. Pushing to main publishes it.
