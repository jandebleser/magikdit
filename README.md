# Mag ik dit? (FODMAP-scan)

Scan a product barcode and see whether it fits a low-FODMAP diet, and roughly how much of it.

A static web app (installable on a phone as a PWA). No build step, no backend, no account.
Product data comes from [Open Food Facts](https://world.openfoodfacts.org) (Open Database License).

## How the verdict is made

Open Food Facts has no FODMAP data, only ingredient lists. The app:

1. reads every ingredient list the product has (Open Food Facts' parsed list plus the Dutch, French, English and German text) and uses the most complete one;
2. matches each ingredient against the table in `fodmap-data.js`;
3. estimates each ingredient's share of the product from the percentages on the label and the order of the list;
4. adds up the load per FODMAP group and derives the largest portion that stays under the limit.

**The limits in `fodmap-data.js` are approximations, not Monash University data.** Review them with the dietitian. Each
entry has a `limit` (grams of the pure ingredient per sitting) that can simply be edited.

Verdicts: **Mag / Fine**, **Beperkt / Limited** (with a maximum portion), **Liever niet / Better not**, **Onbekend / Unknown**
(no ingredient list). Onion, garlic, inulin and polyol sweeteners are treated as potent: a product listing them is never
rated plain "fine", and the worst-case share is assumed when the label gives no percentage.

Settings let her switch off FODMAP groups she turns out to tolerate after the reintroduction phase.

## Run locally

```sh
npm start          # serves on http://localhost:8377
npm test           # analysis tests (Node 18+)
```

The camera works on `localhost` and on any **https** address. Plain `http://` on another host will not get camera access.

## Live site

https://magikdit.be, served by GitHub Pages from the `main` branch of this repository. To publish a change: commit and
`git push`; the site updates within a minute or two. On the phone, open the address and choose "Add to Home screen".
A product can be opened directly with `https://magikdit.be/#<barcode>`.

DNS is at Gandi: four A and four AAAA records on the bare domain pointing at GitHub Pages, and `www` as a CNAME to
`jandebleser.github.io`. The `CNAME` file in this repository holds the custom domain; do not remove it.

If the scanner misbehaves on a phone, open `https://magikdit.be/?debug` and start scanning: a readout on the camera
picture shows which barcode reader is in use and how it gets its frames, the camera resolution, how smoothly the preview runs
with and without reading, and how long each read takes.

After changing a file, bump `CACHE` in `sw.js` so installed phones pick up the new version at once (otherwise they
update on the second launch).

## Files

- `index.html`, `app.js`: interface, scanner, Open Food Facts lookup
- `analyze.js`: ingredient parsing, share estimation, verdict (pure, tested)
- `fodmap-data.js`: the ingredient table and the look-alike exclusions
- `sw.js`, `manifest.webmanifest`, `icons/`: offline shell and install metadata
- `scan-worker.js`: reads barcodes on a background thread (the browser's own reader on Android Chrome, else ZXing);
  in Chrome the camera hands its frames straight to this thread
- `vendor/`: barcode reader for browsers without a built-in one (barcode-detector 3.2.3 + zxing-wasm 3.1.6, MIT)
