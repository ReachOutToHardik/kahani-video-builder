# The brand slot

The library has no brand in it. `web/brand.config.js` in each reel decides:

```js
window.BRAND_CONFIG = {};                                  // moral story: no brand anywhere
```
```js
window.BRAND_CONFIG = {                                    // a story ad
  name: 'Acme', tagline: 'One short line.', url: 'acme.in',
  disclaimer: 'Acme is a consultancy, not a lender. Illustrative story.',
  logo: 'brand/logo_color.png', logoWhite: 'brand/logo_white.png',   // optional PNGs with transparency, put in web/brand/
  colors: { navy: '#27296d', navyDeep: '#14164a', red: '#ed1c24', yellow: '#e8d90f', green: '#72be44' }   // optional
};
```

What changes when a brand is set:
- `drawLogo(ctx, x, y, w, white, align)` draws the logo (or the name as a wordmark if there's no PNG). With no brand it draws nothing.
- `officeWall()` hangs the brand sign; without a brand, a framed print.
- `wallScreen()` and `laptopDashboard()` show the logo in their header; without, a plain "Credit Report"/"Report" title.
- `meetingDesk()` gets a small brand plaque; without, a stack of files.
- `endCard(ctx, t, lt)` shows logo → tagline → URL → disclaimer. Without a brand, or with `{ moral: true }`, it shows
  `o.title` (the moral line) and an optional `o.sub`.
- `THEME` colours (navy, red, yellow, green) follow `colors`, so desks, screens and gauges match the brand.

Logos come only from the user (never recreate a real company's logo or imitate a brand that isn't theirs).

## Ads: keep them honest
- The brand helps inside the story the way it really works; no promised score jumps, approvals or timelines.
- The disclaimer says what the business is (and is not) and that the story is illustrative.
- Numbers on screen (fees, dues) must be realistic.
