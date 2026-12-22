# N3twork device access

The main server assigns a role to each paired browser. The same phone can have separate credentials in Safari, a Home Screen app or a different browser. Device names are labels. The server identifies a pairing by its credential.

| Operation | Viewer | Editor | Admin | Server console |
| --- | :---: | :---: | :---: | :---: |
| List boards and download revisions | Yes | Yes | Yes | Yes |
| Upload revisions and sync changes | — | Yes | Yes | Yes |
| List devices, invite or revoke viewers and editors | — | — | Yes | Yes |
| Switch a viewer to editor or an editor to viewer | — | — | Yes | Yes |
| Pause and resume remote board access | — | — | Yes | Yes |
| Grant, demote or revoke admins | — | — | — | Yes |
| Choose an adapter, enable Pages, start or stop the listener | — | — | — | Yes |

## Pair and manage

1. On the main server start sharing on a trusted network. Pick **Viewer** or **Editor** for a new invitation. Viewer is the default. Each invitation is private, expires in five minutes and works once.
2. Pair the device. Confirm its label and time on the server under **Device access**. To delegate management, change the role to **admin** and confirm. Use separate pairings and recognisable labels.
3. On the phone, use **Devices → Manage** on N3twork Web, or **Connect N3twork → Device administration** in the bundled Tabl3 editor. Refresh the list before changing a role. An admin can manage lower roles. Admins cannot promote themselves or others to admin, or remove other admins.
4. **Pause board access** blocks remote reads and writes and cancels any current invitation. Admins can still manage devices and resume board access. **Stop sharing** on the host closes the listener. Restart it on the host to accept connections again.
5. If a device is lost, revoke its pairing from another authorised device or use the main server for an admin. Cancel any outstanding invitation. Revocation blocks subsequent server access. It cannot remove downloaded files or browser copies.

## How the apps behave

- Not3 uses local notes and independent `.not3` files. Sending creates an editable card in a Tabl3 board. The current role governs whether that board can be written to the server.
- Viewer clients can download revisions. Editing a local copy is allowed and does not upload it while access is read-only. Editors and admins automatically sync the full browser board library. Review local copies before upgrading a device to Editor or Admin.
- Changes apply at the next request. The server checks authorisation again immediately before saving an upload. Demotion or revocation invalidates any pending invitation from that device.
- The existing pre-role database migrates previously paired devices to Editor to preserve board access. No device gains admin rights automatically. Back up the stopped data directory before updating. An older host has no device-role enforcement. Update the server before relying on restrictions.
- The browser dashboard shows local notes, boards and paired board revisions. The future file service will need its own folder and operation grants. Board access conveys no general filesystem rights.

## Trust boundaries

The LAN listener still enforces the selected subnet, HTTPS, allowed origins and a paired credential. Keep the optional Pages origin disabled unless you trust **every** project hosted on that origin. Any script executing on that origin can access its browser storage. Prefer the locally served editor for admin access. A Pages pairing and a local editor pairing are separate identities. Never put invitations, tokens, private keys or real library files into the public web repo.

## API for paired clients

- `GET /me` reports the paired ID, role and pause state. `GET /boards` and `GET /boards/{id}/{revision}` allow all three roles when access is active. Board writes keep revision preconditions.
- Admins can use `GET /devices`, `POST /invite` with `X-Role` set to viewer or editor, `DELETE /invite`, `PUT /devices/{id}` with `X-Role`, `DELETE /devices/{id}`, `POST /pause` and `POST /resume`.
- A missing or revoked credential returns 401. Insufficient permission returns 403. Paused board access returns 423. A competing revision returns 409. Never silently retry a write with a newer revision.
