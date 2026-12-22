# How Not3, Tabl3 and N3twork fit together

| Component | Responsibility |
| --- | --- |
| N3twork Web | The mobile dashboard, device controls and a file library with links to the product sites. |
| Not3 | Local notes, single-note files and user-initiated sharing. |
| Tabl3 | A canvas of editable cards with board import, export and optional sync. |
| N3twork laptop | Private host for paired board revisions. The server assigns [device roles](DEVICE_ACCESS.md) and checks each request. |

## File and browser handoff

The dashboard’s [Not3 v1 reader](../files.js) follows the [Not3 format](https://github.com/amarasades/Not3/blob/main/FORMAT.md). Each app ships its own compatible reader. It reads a portable title, body, tag and edit time and excludes local IDs and settings. Tabl3 maps tag to colour, creates a sticky for short text or a scrollable document for longer text, and uses the board’s existing paste and undo logic. Repeated imports make independent cards.

**Send to tabl3** writes a temporary serialized note to `n3twork:pending-note` in session storage. The same tab opens the Tabl3 Pages site at `/tabl3/?from=not3`. The receiver consumes the entry, checks the time and format, and asks for a destination. The URL contains no title, body, board identity or pairing token. Cancel makes no board edit. If interrupted, send again from the original note.

## Desktop, Safari and local storage

Desktop applications remain independent products with their own installers and storage. The dashboard buttons open Pages in the current browser. No desktop data is scanned. Use portable files for transfers across devices and browser profiles. Only claim a native app understands a new version after testing the installed build.

The Safari integrations depend on a common origin, matching case-sensitive paths and the same browsing context. Not3 keeps `not3` and accepts `/Not3/#note=<local-id>`. Tabl3 keeps `tabl3:v1` and accepts `/tabl3/#<board-id>`. The pairing key is `tabl3:n3twork`. Never log or publish its value. A different domain, app container or browser profile needs a file transfer or explicit pairing.

## Current host interface

The dashboard uses the same paired browser client as Tabl3. A browser without an existing pairing makes no host requests before deliberate pairing. A successful board check supplies the connection state. A saved pairing alone cannot prove the laptop is online. The client checks GET `/me` for the current role before each sync. A legacy host returning 404 supports the original editor workflow and no delegated administration.

| Action | Host operation |
| --- | --- |
| Redeem a trusted invitation | POST `/pair` |
| Refresh the board library | GET `/boards` |
| Download a prior snapshot | GET `/boards/{id}/{revision}` |
| Create or append a revision | PUT `/boards/{id}` with a quoted If-Match revision, zero for a new ID |

The server caps a board at 16 MiB. Browser limits can be lower. A conflict requires a refresh. Recovery downloads preserve the original board ID so a user can intentionally import a version as a new revision. Local browser files and host revisions are separate views. After disconnecting, browser copies stay available.

## Future file service

Add folder browsing only after the laptop can grant and revoke file access independently of board pairing. The UI should show the selected device and shared root, distinguish read-only from writable locations, and confirm replacement. A board token grants no operating-system or general file access. Keep the existing file export path usable without a host.

## Pairing boundaries

For simple phone use, open N3twork Web in Safari without pairing. To network browser boards, start sharing on a trusted laptop. The local editor and Pages have separate origins. A laptop must allow the Pages origin explicitly for Pages pairing. That trust covers all code on the same origin, including other GitHub Pages projects owned by the account. Use the local editor if you prefer to keep the host inaccessible to the Pages origin.

Use **Boards → Connect N3twork** only with an invitation from your own laptop. Confirm the address and the scope before proceeding. Existing paired sessions may resume automatically. Editors and admins sync browser boards, including any imported cards. A paired admin can manage lower roles over the private connection. Only the server console can grant admin access. Never commit an invitation, private key, local database or a library export.

Before switching between Pages, the laptop editor, a different browser or an installed web app, back up important notes and boards. Import them deliberately. Keep board IDs intact when transferring linked boards.
