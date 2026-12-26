# Quality checks

Follow the [setup and verification commands](../README.md#verify) from the repository root.
The first browser installation on Linux may need `--with-deps`.

The repository gate audits runtime and development dependencies, checks types and lint,
enforces source/comment budgets and test floors, runs package suites, builds the client
and checks compressed asset sizes. Windows CI also runs the repository checks and package suites.
No source ceiling or test floor may be raised or lowered to hide a regression.

## Client size budgets

Run `pnpm run build` followed by `pnpm run check-bundle` to reproduce the size gate.
The entry budget includes JavaScript and styles referenced by the built homepage, including
module preloads. The total includes lazy room chunks and the 404 page's assets. Each file
is gzipped independently and counted once. Fonts and images are separate from these budgets.

| Asset | Entry | Total |
| --- | ---: | ---: |
| JavaScript | 90 KiB | 145 KiB |
| CSS | 10 KiB | 36 KiB |

If entry size grows unexpectedly, inspect shared imports and check that the room modules
still load on demand. Use browser measurements to evaluate loading and interaction latency.

## Browser stack

On Windows, use the repository's pinned pnpm via `pnpm run` for the verification scripts.
If Wrangler exits with `write EOF`, check that `workerd.exe --version` runs.
Exit code `0xC0000135` indicates a missing DLL. Check the Microsoft Visual C++ x64 runtime.

CI runs Chromium and WebKit serially on Ubuntu 24.04 against the same local room stack.

The browser suite refuses to reuse running servers. Keep its ports free:

| Service        | Origin                   | Purpose                                                          |
| -------------- | ------------------------ | ---------------------------------------------------------------- |
| Game Worker    | `http://127.0.0.1:33300` | Production client assets, room sockets and real Durable Objects  |
| Mock AI Worker | `http://127.0.0.1:33400` | Binding-free mock vision and renderer probes                     |
| Vite           | `http://127.0.0.1:33100` | Source imports for the isolated export and pixel-renderer probes |

The Workers use separate local databases and inspector ports. The game server has an empty
AI destination and preserves its real loopback origin with Wrangler's route inference disabled.
The mock AI config has no paid binding or adjacent provider credentials;
AI request tests check its health before sending drawings. Never substitute a production vision URL.

Chromium and WebKit exercise the shipped client, including drawing, guessing, secret-word
masking, permissions, reconnects, invalid drafts, results, replay, downloads, accessibility,
keyboard focus, enlarged text and narrow layouts. The installed-app check uses the real
service worker and public offline shell. Native share sheets are mocked; the share-image
journey checks actual browser user activation with a prepared file.

WebKit upgrades HTTP loopback assets when the CSP contains an HTTPS-upgrade directive.
The Worker omits that directive only for exact HTTP loopback origins. Secure and public
origins retain it, along with the rest of the policy. Unit tests check both boundaries.
This permits local production-build testing without accepting a certificate warning.

Failure artifacts include browser screenshots/traces and local Worker logs under
`.wrangler/e2e-logs/`. CI retains them briefly. Delivery downloads the same verified client
artifact rather than building a different client after tests.

## Visual review and limits

Inspect actual screenshots as well as assertions. Review phone, tablet and desktop widths,
both palettes, long content, focus, reduced motion and interrupted tasks. Use disposable
room names and drawings, and summarize relevant findings in the change description.

For fresh captures without replacing install images, set `CAPTURE_UI_OUTPUT`
to a temporary folder and run the relevant `polish` and `game` journeys with Chromium.
Keep the output local. Leave `CAPTURE_UI` unset; that older refresh mode also updates
installation screenshots. Generated review captures use ignored test output.

Browser automation does not establish physical phone keyboards, native share-sheet delivery,
haptic hardware, constrained-device performance, manual screen-reader usability or paid-model
recognition. Automated WebKit is useful coverage, and still requires real Safari/device review.

For an observed session, have two people invite, join, change rules, ready up and play a
Classic round. Check that the guesser sees only the hint. Interrupt a connection mid-draft,
then verify the seat and draft survive. Try replay, download, cancelled sharing and manual
invitation copying. Record the browser, device, task and any recovery steps using sample data.

## Review artifacts

For repeatable entry and drawing samples, set `CAPTURE_UI_OUTPUT` to an ignored directory
and run `pnpm run test:e2e baseline.spec.ts --project=chromium --workers=1 --reporter=list`.
The local production build measures time from navigation to the visible name input,
entry click to visible connection, and pointer down to confirmed ink after a scripted stroke.
These include automation overhead. Compare repeated samples on the same hardware.
Run the `polish` and `game` journeys for paired entry, lobby and results captures.

Keep screenshots, traces, videos and run reports in ignored `test-results/` output
or a temporary folder. CI retains failure evidence for seven days.
The installation screenshots in `packages/client/public/screenshots/` are referenced
by the manifest. Regenerate the public share card and icons from their SVGs with
`pnpm --filter @iguess/client run gen:og` and `pnpm --filter @iguess/client run gen:icons`.
