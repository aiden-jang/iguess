# iguess

[Draw badly. Guess wildly.](https://iguess.aidenjang.com) Play a drawing game with friends or an AI.
Share a room link, take turns drawing and guessing, then replay or save the best sketches.
No account required.

Choose Classic, AI Guesser, AI Drawer, Drawing Relay, Team Battle or You vs AI.
The AI draws from a library of doodles. When it guesses, the vision provider can see
your drawing and a masked hint. The secret word stays out of the request.

## Run locally

Use Node.js 22.22.2 or a compatible version listed in `package.json`, with pnpm 9.15.0.
Build the client once for the game Worker’s asset binding.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run dev:server
```

Run `pnpm run dev:ai` and `pnpm run dev:client` in separate terminals, then open
[the local game](http://127.0.0.1:33100). Local AI guesses are simulated and need no keys.

## Verify

Stop the development servers before running the [browser tests](docs/quality.md).

```sh
pnpm exec playwright install chromium webkit
pnpm run verify
pnpm run test:e2e --workers=1
```

CI deploys the tested client and both Cloudflare Workers after checks pass on `main`.

[Architecture](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Design](DESIGN.md) ·
[Deployment](DEPLOY.md) · [Analytics](docs/ANALYTICS.md) · [Security](SECURITY.md) ·
[Issues](https://github.com/aiden-jang/iguess/issues) · [MIT](LICENSE) · [Font licenses](packages/client/public/licenses)
