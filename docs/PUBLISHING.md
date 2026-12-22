# Publishing and maintenance

## Publish with GitHub Pages

In [Settings → Pages](https://github.com/amarasades/n3twork-web/settings/pages), choose **Deploy from a branch**, select **main** and **/ (root)**, then save. Use the HTTPS URL shown by GitHub after the first deployment. GitHub documents [Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) and [publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). There is no custom build workflow or paid service.

For local review, serve the repository root over HTTP on loopback with a static server such as `python -m http.server 8080 --bind 127.0.0.1` and open [the home page](http://127.0.0.1:8080/). Use HTTPS for a phone. Local tests of separate app links use stubbed data. Production links go to each product’s own Pages site. Opening the HTML files individually cannot test the same-origin handoff or offline worker.

## Release checklist

- Run `node --test tests/dashboard.test.js`. No package install is needed.
- Smoke-test the home page and both app links under the real Pages subpath. Check the Safari keyboard, portrait layout, menu, new-note button, search, trash, restore and reload.
- Save the sample to Files. Reopen it twice as independent copies. Try an invalid file and verify that the existing library survives.
- Send a short and a long note to Tabl3, try Cancel, add to both a new and an existing board, and undo. Confirm the selected board is the only one changed. Test file import and clipboard fallback separately.
- Check browser file search, import and download with the laptop off. Confirm the dashboard sends no requests to a host without a pairing. Verify paired board counts, revision download, conflict handling and disconnect using a test laptop. Use a disposable board and a trusted invitation for optional sync checks. Back up browser boards before pairing. Verify an actual host revision separately. On a role-aware server, check viewer downloads, editor writes, admin controls, pause and resume, demotion and revocation. Test from another device and confirm that no saved admin session grants access after demotion.
- Keep the shell list in `sw.js` current and bump `cacheName` whenever an app asset changes. The worker is scoped to this site. It caches the listed static assets only. After one successful online visit, close all tabs for this site and test an offline reopen. Each product manages its own separate offline files. Do not clear website data to force an update.
- Verify that no personal notes, boards, databases, tokens, private keys, signed links or pairing codes are present in the release or its Git history. Public examples must be fictional.

## Product release rule

| Site | Source | Pages path |
| --- | --- | --- |
| N3twork dashboard | [n3twork-web](https://github.com/amarasades/n3twork-web) | `/n3twork-web/` |
| Not3 | [Not3](https://github.com/amarasades/Not3) | `/Not3/` |
| Tabl3 | [tabl3](https://github.com/amarasades/tabl3) | `/tabl3/` |

Keep product development, browser builds and desktop packaging in their own repositories. This dashboard contains no editor builds. The release rule in each product’s AGENTS.md requires a dashboard compatibility check. When paths, deep links, storage, permissions, file schemas or share flows change, update this dashboard’s links, client, tests and docs in the same release. UI-only changes need a check without a duplicate deployment.

Add a new app by linking its own HTTPS Pages URL in the top navigation. Check the return path, empty state, mobile layout and offline availability separately. Add a file adapter only when a file contract exists. Keep all service workers scoped to their respective project paths. Record desktop file round trips independently of browser tests.
