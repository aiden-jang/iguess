# Deploying iguess → iguess.aidenjang.com

Pushes to `main` deploy
automatically after CI verifies the revision and tests its client build. The steps below cover
initial setup, self-hosting and manual recovery. Configure `CLOUDFLARE_API_TOKEN` as a GitHub Actions
secret with deployment access to both Workers.

- **`iguess-ai`** is the vision worker (`/guess`). Its `*.workers.dev` URL is public, so real
  vision providers require a shared Bearer secret; it also serves public share-card images at
  `/og`. It prefers configured OpenAI or Anthropic keys, then Cloudflare Workers AI, and uses mock
  only as a last resort.
- **`iguess-game`** is the game server: the `GameRoom` Durable Object (one per room) + serves
  the client SPA (`[assets]`) + the `/rooms/:id/ws` WebSocket. Custom domain and bound assets.

The room DO is SQLite-backed and created automatically by the `new_sqlite_classes` migration on
first deploy. Versioned recovery checkpoints use that storage. Inactive checkpoints expire after a day. A recovered game resumes its
clock from the last completed checkpoint.

The development toolchain uses Wrangler 4. Keep the production and mock AI compatibility
dates aligned. Before advancing the game Worker's date, check that the installed workerd
supports it and exercise room entry, socket closure, reconnects and recovery locally.
The native rate limiter uses the supported
[`ratelimits` binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
with the existing namespace and connection budget.

`wrangler deploy` also registers the game-server's cron (`[triggers]` in its `wrangler.toml`),
which checks the AI Worker's configuration every half hour. Failures, degraded responses
and known retiring model overrides go to Workers Logs as errors.

### Vision readiness

The defaults are OpenAI `gpt-6-luna` and Cloudflare `@cf/moondream/moondream3.1-9B-A2B`.
Check for existing `OPENAI_MODEL` and `WORKERS_AI_MODEL` overrides before deploying.
OpenAI uses image-enabled Chat Completions. Moondream uses image data URIs and the
query response's answer field. Other Workers AI overrides must accept the legacy
byte-array input and return description or response. Review the
[OpenAI schedule](https://developers.openai.com/api/docs/deprecations) and
[Workers AI changelog](https://developers.cloudflare.com/changelog/product/workers-ai/)
when updating the known retirement list in `visionHealth.ts`.

AI `/health` is free of inference. `guessReady` reports configuration only.
`status` is `unavailable` without real vision and a shared secret, or `configured`
until this isolate observes a guess. For five minutes after a guess, it reports
`operational` for primary success or `degraded` for fallback or failure. Other isolates
can have different observations. No drawing or hint is retained for this check.
It cannot verify matching secrets, account access, or recognition quality.
Validate those only in an explicitly authorized provider test.

Run the following commands from the repository root.

## 1. Configure secrets before deploying

Set provider keys as Cloudflare Worker secrets. Do not put keys in source or command history.
Without paid provider keys, the configured Workers AI binding is used; mock is the final fallback.

### Protect the vision endpoint

The worker rejects real vision requests until `AI_SHARED_SECRET` is configured. Mock-only
local development remains available. Set the **same** long random secret on both Workers,
entering it only at the Wrangler prompt. Never commit it. GitHub deploys code but does not
create Worker secrets.

For an existing deployment, set the game server first, then the AI worker. If the AI worker
already enforces a secret, use its existing value when configuring the game server.

```bash
pnpm --filter @iguess/game-server exec wrangler secret put AI_SHARED_SECRET
pnpm --filter @iguess/ai-worker exec wrangler secret put AI_SHARED_SECRET
```

For a first deployment, create both Workers in mock mode before adding provider keys and
secrets. After secrets are configured, deploy the AI worker:

```bash
pnpm --filter @iguess/ai-worker run deploy
```

## 2. Point the game server at it

The URL goes on the deploy command, not in `wrangler.toml`. A `[vars]` entry there also
reaches `wrangler dev`, which would point local play and the e2e suite at the paid worker. If
your AI worker has a different URL, edit the `deploy:assets` script in
`packages/game-server/package.json`:

```bash
pnpm --filter @iguess/game-server exec wrangler deploy --var AI_WORKER_URL:https://iguess-ai.aidenjang.workers.dev
```

(Drop the flag to ship without AI: classic mode is unaffected; AI modes tell the room the AI
is unavailable.)

## 3. Deploy the game server

Since the custom domain is already attached, a redeploy is one command:

```bash
pnpm --filter @iguess/game-server run deploy
```

First-time-only (before the domain exists) it's a two-step: comment out the `[[routes]]` block,
`pnpm --filter @iguess/game-server run deploy`, then uncomment it and repeat that command
to attach the domain.
`workers_dev = false` keeps it custom-domain-only. The account already has a workers.dev subdomain.

## Smoke test + two-player playthrough

```bash
curl https://iguess.aidenjang.com/health   # {"status":"ok","service":"iguess"}
```

Check `/play-status` for vision availability without submitting a drawing.
For a multiplayer check, open [the local client](README.md#run-locally) in two browsers.

1. Window A: enter a name, create/join a room (copy the room’s invite link), pick a mode.
2. Window B: open the same invite link → both should appear in the roster (presence).
3. Start the game. The drawer picks a word and draws; strokes stream live to the other window.
4. The guesser types the word → it's consumed as a correct guess (scored, not shown as chat).
5. Watch the turn timer, hint reveals, round rotation, and the scoreboard.
6. Use the local mock for AI guessing. The curated AI drawer works independently of vision.
7. Reconnect check: refresh one window mid-game → it rejoins as the same player with state intact.
