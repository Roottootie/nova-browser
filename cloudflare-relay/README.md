# Neon Battlegrounds — Cloudflare relay

The online game server for Neon Battlegrounds, on Cloudflare Workers + Durable Objects
(one Durable Object per game room). It doesn't sleep, and it fits Cloudflare's free plan for normal play.

## Put it online (about 5 minutes)

You need Node.js and a free Cloudflare account (https://dash.cloudflare.com/sign-up).

```
cd cloudflare-relay
npm install
npx wrangler login      # opens a browser to sign in to Cloudflare
npx wrangler deploy
```

Deployed at `https://neon-bg-relay.neonbattlegrounds.workers.dev` (already set in `public/games/bg/net.js`).

To redeploy after changes: `npx wrangler deploy`. `deploy` prints an address like `https://neon-bg-relay.<your-name>.workers.dev`.
Put it in `public/games/bg/net.js` as `CF_DEPLOYED = "wss://neon-bg-relay.<your-name>.workers.dev"`
(note `wss://`). After that, the game's Auto setting uses Cloudflare first, then the Nova server, then Supabase.

Check it's running: open `https://neon-bg-relay.<your-name>.workers.dev/healthz`, which should say `ok`.

## Test locally

```
npx wrangler dev --port 8787
```
then open the game with `?cf=ws://127.0.0.1:8787`.
