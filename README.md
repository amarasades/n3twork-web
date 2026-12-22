# N3twork Web

[Open the Safari home page](https://amarasades.github.io/n3twork-web/) · [Not3](https://amarasades.github.io/Not3/) · [Tabl3](https://amarasades.github.io/tabl3/)

N3twork Web is the free, public N3twork dashboard for Safari and desktop browsers. **Open Tabl3** and **Open Not3** stay at the top. It runs without a login, a local server installation, a paid API or a build step.

Not3 and Tabl3 have desktop applications and their own browser sites. This repository contains the dashboard only. App development, Pages deployments and desktop releases stay in the individual product repositories.

## Dashboard

- **This browser** lists your local notes and boards. Search by name, filter by type, tap to open or download a copy. Use **Import file** to read a standalone `.not3` note or a `.tabl3.json` board. Duplicate board IDs are refused to preserve existing work.
- **Connect laptop** pairs the browser using an invitation from your trusted N3twork host. Viewer access allows downloads. Editor and Admin access sync all browser boards. Choose **Sync now** for a manual check or **Manage connection** to disconnect. Authorised admins can revoke lower roles from the dashboard.
- **Laptop** lists boards, revision numbers, item counts, missing portal targets and external pictures. Choose a revision to download or use **Upload board**. Uploading over an existing board requires confirmation and the revision you saw. If that revision changed, refresh before retrying.
- With **Devices → Manage**, an admin can refresh the paired-device list. The current service handles boards. General filesystem access is planned. An admin phone can manage viewers and editors, issue invitations, and pause or resume board access. [Device roles](docs/DEVICE_ACCESS.md) explains the server’s permissions.

## On iPhone

1. Open the home page in Safari. To keep it on your phone, use **Share → Add to Home Screen**. Choose one place to work. A Home Screen app can have a separate library from a Safari tab.
2. Tap **Open Not3**, tap **+**, and write a note. **Save .not3** downloads an independent file. **Share file** appears on devices that support sharing that file type. You can also send the file from Files.
3. Tap **Share → Send to tabl3**. Select a board or choose **New board**, then tap **Add note**. Cancel leaves the board unchanged. Edits to the new card never change the original note.
4. For a received file, use **Menu → Open .not3** in Not3 or **Boards → Add .not3 notes** on an open Tabl3 canvas. On desktop you can also drop files on the canvas.

If the system share sheet or clipboard is unavailable, download a `.not3` file and open it in the other app. [Try the example](tests/example.not3) and see [the format](https://github.com/amarasades/Not3/blob/main/FORMAT.md).

## Your data

- **Not3** saves edits in this browser. Opening a file creates a local copy. Save a new file to keep edits outside the browser. Pin and trash state stay local.
- **Tabl3** stores boards locally by default. Export with **Boards → Download board file**. A `.tabl3.json` board can include many cards. A `.not3` file always carries one note.
- The same-tab handoff uses a single-use session entry. Note text stays out of URLs. The reader rejects a transfer older than five minutes. Use the file route between devices or browser profiles.
- **Optional sync** starts from the dashboard or the Tabl3 menu with a trusted N3twork laptop invitation. Editors and admins sync the entire browser board library with the paired host. A note joins that library only when you add a card. Independent Not3 notes have no background sync. The original Tabl3 Pages site and this edition share an origin and storage keys in the same browser profile. An existing pairing can carry over.
- Keep backups before changing devices, origins or browser storage. Clearing website data may remove local work. Apps hosted on the same origin can access its browser storage. Only publish trusted code.
- **Optional webhook** sends an individual note’s ID, title, body, tag and edit time to the HTTPS address you choose. It is separate from the file and board flows. Avoid storing secrets in the URL.

## Source and releases

The dashboard links to [Not3](https://github.com/amarasades/Not3) and [Tabl3](https://github.com/amarasades/tabl3) on their own Pages sites. The dashboard client implements only the file and server contracts it needs. Keep host credentials, pairing material, databases, user content and desktop binaries out of this repo. The server remains optional.

For deployment, offline updates, future apps and checks, see [Publishing and maintenance](docs/PUBLISHING.md). [Integration details](docs/INTEGRATION.md) cover the note flow and the separation between Pages and a local laptop.

## Licences

N3twork Web source is available under the [MIT licence](LICENSE). The bundled [Geist font](Geist-LICENSE.txt) retains its own licence.
