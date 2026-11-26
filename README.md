# Wedstival thank-you videos

Each household that gave us a wedding gift gets a thank-you card with a sticker on it. The sticker has two QR codes: one opens that household's personal thank-you video, and one opens our shared photo album. Scans are logged, so we can see who never opened their card.

The live page is **https://thanks.nickandteagan.com/**. A household's link looks like `https://thanks.nickandteagan.com/?c=ab12cd`.

This repository holds the page, the two Apps Script files, and the notes needed to pick the project up again. It is public (GitHub Pages requires that on a free account), so it contains no guest data. All guest data lives in our private Google Sheet.

## How it works

```
QR code on the card
  -> thanks.nickandteagan.com/?c=CODE        (index.html, this repo, GitHub Pages)
       -> Apps Script web app ?code=CODE     (apps-script/Code.gs, bound to the master sheet)
            reads "Thank-You Videos" and "Config", logs the scan to "Scans"
            returns {state, greeting, signed, fileId, shape, albumUrl}
       <- page shows "Hi <greeting>!" and the Drive video in a frame
```

- **index.html** is the page guests see. It reads `?c=` from its own address, asks the Apps Script for that household's greeting and video, and shows them. `?to=album` sends the visitor to the photo album (and logs it). Add `&test=1` to any link to look at it without logging a scan.
- **apps-script/Code.gs** is the lookup. It is bound to the master sheet and marked `@OnlyCurrentDoc`, so it can read and write that one spreadsheet and nothing else. It is deployed as a web app (Execute as: Me, Who has access: Anyone). It only ever returns the six fields above.
- **apps-script/Linker.gs** is a separate, standalone Apps Script project that is never deployed. We run it by hand after uploading videos: it shares each video "anyone with the link can view" and writes its link into the sheet. It needs Drive access, which is why it is kept apart from the public lookup.
- The videos live in a private Google Drive folder. Each video file is shared individually; the folder is not.

## Where things live

| Thing | Where |
|---|---|
| Page | this repo, `index.html`, served by GitHub Pages from `main` / root |
| Custom domain | `CNAME` file in this repo + a CNAME record `thanks` -> `nicksmarto.github.io` in Squarespace Domains |
| Lookup script | Apps Script project bound to the "Wedstival Master Sheet" (Extensions > Apps Script). Copy of the code: `apps-script/Code.gs` |
| Web app URL | Config tab, cell B2, and the `API` constant near the top of `index.html` |
| Linker script | Standalone Apps Script project at script.google.com. Copy of the code: `apps-script/Linker.gs` |
| Guest data, codes, scan log | The private master sheet (tabs: Guest List CURRENT, Gifts, Thank-You Videos, Config, Scans, Labels 8160, Stickers 8163, Print List) |

The `.gs` files here are copies. Apps Script does not sync with GitHub, so when the code changes, change it in both places.

## Changing things

- **The page:** edit `index.html`, commit, push to `main`. GitHub Pages republishes in a minute or two.
- **The lookup script:** paste the new code into the bound Apps Script project, save, then Deploy > Manage deployments > pencil on the existing deployment > Version: New version > Deploy. Never use "New deployment": that makes a new URL, and the page would stop reaching the script. Update `apps-script/Code.gs` here too.
- **The linker:** paste into the standalone project and save. It is never deployed. Update `apps-script/Linker.gs` here too.

More detail, decisions and the recording-day and printing steps are in [docs/HANDOFF.md](docs/HANDOFF.md).
