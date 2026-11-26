# Handoff notes

Written so a new chat (Claude or otherwise) can pick this project up without the original conversation. Start with the README for the architecture.

Last updated: November 26, 2026.

## Goal

Record a short thank-you video for each gift-giving household (one video per household, recorded in one day), and mail each household a card with:

- a sticker (Avery 8163, 2" x 4") carrying their name, a QR code to their personal video page, and a QR code to our shared photo album with the text "Link to our photo album, add yours";
- an address label (Avery 8160) on the envelope.

Scans are logged so we can tell who never opened their card (for example, if it got lost in the mail).

## Decisions and why

| Decision | Why |
|---|---|
| QR codes point at our own domain (`thanks.nickandteagan.com/?c=CODE`), never at Drive or Google directly | The printed address can't change after mailing, but anything behind it can. It is also about 40 characters instead of about 110, so the QR codes are less dense, which matters with two codes on one sticker. |
| Page on GitHub Pages under a subdomain, not on the Squarespace site | Our Squarespace plan (Basic) doesn't run JavaScript, and we may not renew the site. The domain itself stays with us, and the subdomain only depends on the domain. |
| Apps Script returns JSON; it does not draw the page | Pages that Apps Script draws carry a "created by another user" banner. We didn't want it. |
| Lookup script bound to the master sheet with `@OnlyCurrentDoc` | Only Nick and Teagan edit the master sheet. The public script can then only touch that one spreadsheet. |
| Drive work (sharing videos) in a separate, never-deployed Linker project | `@OnlyCurrentDoc` and Drive access can't share a project. Keeping Drive access out of the public script limits what it could ever do. |
| Videos on Google Drive, not YouTube | Batch upload is one folder drop; no channel or recommendations; we have plenty of Drive storage. The page hides where videos live, so this can change per video later. |
| Random 6-character codes per household (letters and digits, no look-alike characters) | Sequential IDs would let someone guess other people's pages. |
| Guest List CURRENT is the single source of truth for addresses and mailing names | It also becomes the holiday card list. Thank-You Videos and the label tabs look addresses up by formula; nothing is copied. |

## Master sheet map

Only the parts this project uses. Column letters are as of the date above.

**Guest List CURRENT** (one row per household, about 270 rows; includes people who aren't getting thank-yous)
- Y `Combined Name` (formula from First + Last). This is the household key that other tabs match on.
- F `Address`: a formula that rebuilds the full address from AA:AF. Don't type in F; edit AA:AF.
- AA `Street`, AB `City`, AC `State`, AD `ZIP` (text, keeps leading zeros), AE `Country` (blank for US), AF `Address Note` (e.g. "Deliver in person", "International - Emailed").
- AG `Mailing Name Override`: type only when the default reads wrong on an envelope.
- AH `Mailing Name`: formula; the override if present, otherwise Combined Name with "/" turned into "&".

**Gifts**: one row per gift. Column A `Gift Giver (Mapped)` must match a Combined Name. Some gifts at the bottom were still unmapped at handoff.

**Thank-You Videos** (one row per gift-giving household)
- A `Gift Giver`: typed; must match Combined Name.
- B to E: formulas pulling gifts, sources, messages and address.
- F `Video Notes / Script`, G `Recorded?` (checkbox), H `Drive Video Link`, J `Printed & Mailed?`: typed.
- I `QR Code`: link to a QR image of the video page URL.
- K `Code`: typed, random, permanent. Never change a code after printing. New households need a new code (6 characters from `abcdefghjkmnpqrstuvwxyz23456789`, with at least one letter).
- L `Greeting`: typed. Shown on the sticker and on the video page ("Hi <greeting>!").
- M `Delivery`: formula; Mail, Mail (international), In person, Email, Need address, or Not in guest list.
- N `Video Page URL`, O `Scans`, P `First Scanned`: formulas.
- The progress scorecard sits to the right.

**Config** (the scripts read these by the label in column A)
- `Web app URL`: the Apps Script `/exec` URL (also hard-coded in index.html).
- `Photo album URL`: the shared album link.
- `Video folder ID`: the Drive folder of videos (the part after `/folders/`). Used by the Linker.
- `Signed`: "Teagan & Nick".
- `Video shape`: `portrait` or `landscape`.
- `Album QR URL`: formula, `<Page URL>?to=album`. This is what the album QR code on the sticker should encode.
- `Page URL`: `https://thanks.nickandteagan.com/`. Never change after mailing.

**Scans**: Timestamp, Code, Recipient, Type (`video` or `album`). Written by the lookup script.

**Labels 8160**: formula output for envelope labels (households with Delivery = Mail or Mail (international)): Code, Name, Line 1, Line 2, Line 3.

**Stickers 8163**: formula output for stickers (everyone except Email): Code, Greeting, Video QR URL.

**Print List**: an older view (name, address, QR image). Superseded by the two label tabs.

## Gotchas we hit

- **Apps Script reserves the URL parameter names `c` and `sid`.** Using them returns a Drive "Sorry, unable to open the file at this time" page. The page reads `?c=` from its own address (fine), but calls the script with `?code=`.
- **Redeploying:** always edit the existing deployment (new version). A new deployment means a new URL.
- **Pages + DNS order:** the DNS record must exist before Pages is turned on, because the `CNAME` file makes GitHub redirect to the custom domain right away.
- **IMAGE() and qrserver.com formulas** in the sheet need "Allow access" the first time someone opens the sheet.
- **LET in Sheets:** don't name a variable after a function (e.g. `code` clashes with `CODE()`), and array conditions inside LET need to sit inside FILTER or ARRAYFORMULA.

## Status at handoff

Done:
- Codes, greetings, address split, mailing names, label and sticker tabs.
- Lookup script deployed and tested (JSON answers from an incognito window).
- Page live at thanks.nickandteagan.com, tested with a pending code and with a real Drive video; album redirect tested.

Open:
- Tick "Enforce HTTPS" in GitHub Settings > Pages once the certificate allows it.
- Map the remaining unmapped gifts in Gifts; give any new household a code and greeting.
- Review greetings and the notes on Mailing Name Override cells (open questions about names and spellings).
- Sticker design in Avery Design & Print and a plain-paper test print; scan a few codes and check each page's greeting matches the name on the sticker.
- Recording day, linking, printing, mailing (runbook below).

## Runbook

### Sticker and label files

1. On the Stickers 8163 tab: File > Download > Comma-separated values (current sheet). Same for Labels 8160.
2. In Avery Design & Print, design the 8163 once. The album QR code is static: create it from Config `Album QR URL`. Merge the Greeting text and the Video QR URL as a QR code from the spreadsheet.
3. Print one sheet on plain paper first. Scan three stickers; each page should greet the name printed on that sticker. Scans without `&test=1` are logged, so delete those rows from Scans afterward.

### Recording day

1. Make a private Drive folder for the videos and put its ID in Config `Video folder ID`.
2. Film households in sheet order. Tick Recorded? after each one. Delete bad takes on the phone right away.
3. Upload the videos into the folder.
4. Open the Linker project, choose `previewLinks`, Run. (First run asks for Drive permission; "unverified app" is expected for your own script: Advanced > Go to project > Allow.) Read the Execution log. Open the first and last videos listed and check they're the right people.
5. If it says "Not paired by order", the number of unlinked videos and ticked rows differ: fix the stray retake or checkbox and preview again.
6. Choose `applyLinks`, Run. Links fill into Drive Video Link; files get renamed `<code> - <giver> [original name]`.
7. Out-of-order or re-recorded videos: rename the file to start with the household's code (e.g. `ab12cd.mov`) and it is matched by name.

### After mailing

Thank-You Videos `Scans` and `First Scanned` show who has opened their card. Blank after a few weeks means follow up.
