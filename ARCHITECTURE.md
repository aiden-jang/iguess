# Architecture

iguess has three runtime boundaries: a browser client, a room-owning game server,
and a vision worker. Shared types and pure rules live in `shared/`.

## Client

`useJoinDraft` owns names, room codes, invitations, rejoining and avatar selection.
`useRoomEntry` handles entry, leaving, and browser Back. `App` composes them.
`JoinForm` offers two quick starts through `PlayOptions` and a separate room-code
form. `shared/modeInfo.ts` supplies the game descriptions for the picker, help,
lobby and invitation previews. `DoodlePoster` animates local SVG strokes without
making AI requests. `roomLinks` parses current and legacy invitations.
`playerStats` owns browser-local statistics.
After entry, the join draft prepares a fresh room so Leave and browser Back cannot
silently reuse a running game. Rejoin explicitly selects the previous room. Entry writes
the current room and requested mode into the URL so refresh preserves the destination.

`RoomGate` loads the game chunk only after entry, with a loading screen and error boundary.
`Room` connects the socket and selects `ClassicRoom` or `RelayRoom` using the server mode.
The join screen preloads the requested room module. The other mode loads on demand.
`roomView` derives roles and permissions from the server snapshot. Component
state does not grant authority to start games, score guesses or choose drawers.

`RoomQr` loads the QR encoder when the invitation opens and encodes the same URL
as the share button in the browser. `lobbyPresets` produces partial updates through
the existing host settings channel. The summary reflects the server’s settings,
including edits made through the detailed controls. Presets preserve custom words.

Room effects have separate owners:

- `useGameFeedback`: event-specific audio, vibration and result celebrations; only observed participation updates lifetime stats.
- `usePreference` and `FeedbackSettings`: synchronized browser-local sound, haptics and motion choices.
- `useRoomViewport`: keeps composition inside a reduced visual viewport when a mobile keyboard opens.
- `useRoundGallery`: render finished drawings and stroke replays from the room archive. The live AI bubble uses explicitly marked guesses.
- `useRoomSharing` handles invitations, copied results and preparing a gallery print. The default includes the final scores and awards. A custom collage preserves pick order and omits the standings and awards.
- `SavePrint` ties the prepared file to the gallery, selection or revealed chain. A fresh click shares it. Changing the selection or leaving prevents a late download.
- `Replay` and `replayPlayer` pace strokes by distance. Partial strokes stay on a preview canvas. Long recordings use at most three checkpoints of pixels and pen state for backward seeks. Hidden tabs pause playback.
- `canvasExport` renders individual drawings at board resolution. `evidenceCard` composes a gallery print from thumbnails. `relayPrint` renders the original passes to a vertical strip. All three run locally.
- `useChatDraft`: session-scoped unsent chat, preserved across refresh and cleared after sending.
- `useDrawingShortcuts`: drawing-area shortcuts that leave text fields and dialogs alone.
- `useGameSocket`: composes transport, state and outgoing actions. `roomTransport` owns retries and listeners; `roomMessages` reduces checked server messages. Drawing subscriptions bypass React state.

Transport construction failures enter the retry loop. Sending returns false if the owner is
disposed or the socket fails during submission, so the composer keeps its draft. Clipboard
fallback removes its temporary field and restores focus. Invitations coalesce pending requests;
unmounted sharing work cannot update the next room or start a fallback download.

`useCanvasPointer` tracks a single pointer and coalesced pen samples. The active
artist sees local ink immediately. `InkStroke` batches normalized points and
pressure widths separately, slowing transmission when the socket backs up. The
shared warm-up board uses server echoes to preserve simultaneous stroke order.
The eraser removes pixels so fill remains consistent with transparency.

`RoomCanvas` keeps one bounded timeline for visible and undone ink. Only the
checkpoint contains hidden strokes. Undo hides the artist’s latest stroke and
redo restores its original position, including any interleaved strokes. Starting
a new stroke retires that artist’s redo history. Clearing or changing boards
retires all history. Relay keeps each drawing private to its current artist.

`useBoardActions` flushes the current stroke before editing history or passing
a drawing. The room sends the visible canvas after redo and confirms redo
availability to the artist. After a disconnect, input waits for a welcome and
replacement canvas or Relay assignment. A reset discards unsent preview ink.

`index.css` owns the palette, typography and shared motion;
`join.css` owns the public join screen, `game.css` the studio workspace, and
`resources.css` the shared help/legal and confirmation dialogs. `styles.ts` contains typed component
styles. `useDismissibleDetails` gives room disclosures consistent outside-click and Escape behavior. Token-based light and dark palettes follow system preferences. Reduced
motion and the personal motion preference suppress decorative animation. Phase changes animate the banner locally; the canvas stays stable.

## One room, one owner

The game Worker routes each room socket to a named `GameRoom` Durable Object.
That object owns its connections, roster, settings, stroke log and engine. It
broadcasts locally within the room; no external pub/sub layer is needed.

The server is authoritative. Only the active drawer can submit drawing
operations during play. Guess scoring, turn order and game phases are calculated
by the engine, and server validation applies even if a modified client sends
invalid actions. The secret word is sent only to the drawer.

Sockets are pinned rather than hibernating because the engine’s timers need the
object to stay resident. This trades idle-room efficiency for a straightforward
live timeline. `RoomPersistence` coalesces changes into versioned checkpoints through
`CheckpointStore`, using the existing durable storage. Checkpoints expire after a day of
inactivity. Atomic bounded chunks retain the engine, mode progress, roster, settings, ink,
word memory, AI budget and hashed reconnect credentials. Chat stays out of checkpoints. Finished galleries are stored in separate chunks. After a restart the clock resumes from the last completed checkpoint;
previous seats have a short reconnect window.

## Engine and modes

`GameEngine` owns phase changes, word selection timing, hints, scoring and turn
transitions. `EngineState` owns serializable game data; `GameClock` owns cancellable
deadlines. Disposing an engine cancels all deadlines and mode loops. Modes snapshot their
rotation, bets and AI progress and resume without starting a fresh turn. A `GameMode` supplies drawing order, word choices and chat rules.
`engineContext.ts` owns the room-I/O port used by the engine and context adapter. Neither the
context adapter nor a mode needs to import the concrete engine to name its dependencies.
The engine does not contain separate branches for human and AI players.

Classic is the base human mode. AI Guesser adds a virtual player; AI Drawer emits
curated doodle strokes through the engine’s draw operation. Team Battle scores
turn wins between humans and AI. The team tally decides the winner and any first-to
target. Duel alternates drawing roles and accumulates
points. Mode-specific behavior stays in these strategies.

Shared functions define word matching, difficulty, undo operations and awards.
Rules consumed by both client and server should stay in `shared/` rather than
being reimplemented on each side.

## Drawing Relay

Relay uses the same room socket, reconnect credentials and roster with a separate
`RelayGame` phase controller. The initial seat order stays fixed through the reveal.
All seats choose a word, then work in parallel on alternating draw and guess legs.
The server checks the relay ID, leg and sender before accepting each action.

`RelayRoom` sends each assignment privately. Shared progress contains counts and deadlines,
and completed chains can be requested individually only after the relay ends.
The incremental reveal is a local viewing preference. It hides future passes
and withholds the replay and export controls until the whole chain is shown. Late joiners
wait for the reveal. The room checkpoint includes submitted entries, private ink, and the
remaining deadline. Ink limits cap both recovery storage and reveal message sizes. The
existing AI engine and its single public canvas are separate from relay play.

## AI guessing

The game server submits a drawing snapshot to the separate AI worker. That worker
renders stroke operations to an image and asks a configured vision provider.
The request includes a masked hint, never the secret answer. Providers share an
interface; mock behavior keeps tests independent of credentials.

The public `/play-status` route checks cached worker health, never a vision request; entry can offer the curated drawer when live vision is unavailable.

AI requests happen outside socket message handling. A slow or failed call does
not pause the room. Guess cadence responds to new ink, and attempt and room
budgets limit paid requests. Provider attempts have deadlines; late responses cannot
speak, draw or score after loop disposal. The AI Worker validates bounded input and
shares one WASM initializer with explicit renderer resource disposal for vision and invite cards. Vision exports preserve fills, transparent erasing, pressure widths, stroke order and undo through shared drawing rules. Provider failures and mock fallback are disclosed
rather than presented as normal vision guesses. Per-room commentary avoids recent punchlines and acknowledges unavailable vision.

The AI drawer is not an image generator. It reveals curated vector strokes over
time with procedural variation.

## Reconnects and limits

A reconnecting player has a grace window that preserves their role and score.
The server issues an opaque room-local reconnect credential; a public player ID cannot
reclaim a seat. Only the credential digest is checkpointed. WebSocket negotiation carries the credential
without putting it in request URLs or invitation links. The browser keeps the credential
in session storage with an in-memory fallback when storage is blocked. Opening the same
credential again replaces the former socket, and a host kick revokes it. Legacy claimed IDs
are ignored. This proves possession of a room credential, not account authentication.

`RoomRoster` owns seats, ready states, host transfer and reconnect reservations. `RoomCanvas`
bounds retained operations. `roomActions` checks host/player permissions. Shared wire
decoders validate message shapes, point ranges, batch sizes and reactions before dispatch.
Cross-origin browser socket requests are rejected. Room capacity, spectators, connection
rate limits, message limits and AI request
budgets bound the app’s abuse surface. Watchers can be promoted into available
seats. The edge rate limiter can be absent in local development; production
bindings are configured in the game Worker’s Wrangler file.

Finished rooms preserve scores and galleries through a rejoin until the host starts
another game or the room expires. Each completed drawing is saved in its own bounded
chunks in the same transaction as the room checkpoint. The server streams those turns
individually at results, with the artist and AI verdict needed for replay and export.

## Data and privacy

Players see each other’s names. Preferences and lifetime stats stay in the browser.
`analytics/` validates anonymous page views and writes fixed categories to Cloudflare.
Only the game server records starts, endings and vision failures. See [Analytics](docs/ANALYTICS.md).

## Validation and deployment

The service worker caches the public shell and same-origin static assets. Successful public homepage HTML
refreshes the offline shell; invitation HTML, query-bearing pages and server failures cannot
replace it. Cache writes extend the fetch event lifetime, and activation removes only older
iguess caches. The installed-shell journey checks real cache behavior and offline reopening.

The game Worker serves the client’s production assets and room sockets on one
origin. GitHub Actions deploys both Workers after checks pass on `main`.
See [DEPLOY.md](DEPLOY.md) for configuration.
The [quality guide](docs/quality.md) records browser setup, local HTTP policy and coverage limits.

## Known limits

- Recovery resumes the last completed checkpoint, not every in-flight pointer event.
- Room-local possession credentials are not accounts or private-room authorization.
- Vision and browser rendering share stroke geometry and scanline fill rules; antialiasing can differ between renderers.
- Raster fill replay at different sizes is visually close rather than bit-identical.
- Mock-based tests do not establish paid-provider quality or real-device performance.
