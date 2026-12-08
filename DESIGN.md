# DESIGN.md: UI rules for dialside.ca. Read before touching any UI.

Reference: a quiet watchmaker's bench at night. Dark, warm, one gold accent, real watches.
Tone in three words: calm, honest, premium.
Audience: people around Bolton and the GTA with a watch that stopped or doesn't fit, usually on a phone, deciding whether to text.

## Tokens (css/style.css :root)

- Background `--bg` #0E1116, panels `--panel` #161B22 and `--panel-2` #12161C, deepest `--deep` #0A0D11.
- Ink `--text` #F2F0EA, softer `--text-2` #C8C3B8 and `--text-3` #A8A39A.
- Accent `--gold` #C9A45C (hover `--gold-hi` #E2C27F). Gold is for the main button, prices and small labels. Not for big areas.
- Hairlines `--line` #262C35 and `--line-2` #1C2129.
- Fonts: two only. Instrument Serif for headings and prices (`--serif`), Inter for everything else (`--sans`; `--small` is the same face).
- Spacing: every padding, margin and gap comes from 4, 8, 12, 16, 24, 32, 48, 64, 80, 96. Tight inside a group, wide between groups.
- Corners: 4 for tags, 8 for buttons, fields and photos, 12 for small cards and option tiles, 16 for panels. A corner inside another is the outer one minus the padding between them. Chips are the only pills.

## Process

1. Before changing UI, say in a few lines what will change and which tokens it uses. Wait for Anthony's OK.
2. After a CSS or JS change, raise `?v=N` on the style.css and main.js links in index.html, privacy.html and 404.html.
3. Check the page at 390 px wide and on desktop before showing it.
4. A new outside source (font, script, image host) needs the CSP changed in two places: the Cloudflare "Security headers" rule and the meta tag in all 3 pages.

## Banned. Never, unless Anthony asks for it by name.

- Purple, hue-to-hue gradients, gradient text, glowing blobs or orbs.
- Emoji anywhere in the UI. Pills above a headline ("New", "Now with AI").
- Fake anything: reviews, star ratings, customer counts, logos, charts, dashboards. Every number and quote is real (the Google rating and reviews come from rating.json).
- Stock photos of people. Photos are Anthony's own watches and bench.
- Tilted or 3D screenshots. Shadows with a blur over 24 px on anything new.
- Icon tiles on cards, three identical feature cards, bento grids.
- Hype words: supercharge, seamless, effortless, unlock, elevate, empower, revolutionize, next-generation, AI-powered, all-in-one, game-changing, unleash. Exclamation marks.
- A third font, a second accent color, a new radius or spacing value outside the lists above.
- Inline styles or inline scripts (the CSP blocks them).

## Required

- The headline says what the business does and a real price, in words a customer would use.
- One main button (gold, "Text") and at most one quiet second (outline, "Call") per group.
- Text is solid ink. Body is 17 px or more, line height 1.5 to 1.7.
- Motion only answers the visitor or new content, and respects prefers-reduced-motion.
- Phone layout is designed, not squeezed: the call bar, pinned header and menu jumps must still line up.

## Kept on purpose (Anthony's call, 2026-12-07)

These break the strict rules above but stay until he says otherwise. Don't "fix" them unasked:
- The scrolling row of brand names, the pulsing open dot, and the lift and glow on hover.
- Small uppercase labels and section numbers ("01 · Price Check").
- Title Case on headings and buttons, the gold second line in headings, and Instrument Serif as the heading face.

## Self-review before showing a change

List every element that:
1. Is on the banned list.
2. Could be deleted with no loss of information.
3. Would look at home on a generic template.
4. Makes a claim that can't be proved.
5. Uses a color, radius, spacing or shadow not listed here.
Fix it, then show the page and the list of what changed.
