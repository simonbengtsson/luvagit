# Luvagit

Git hosting you run on your own Cloudflare account: create repos, clone and push over HTTPS, and see their commits. A simplified GitHub, of sorts. It runs on Cloudflare Workers, with [Artifacts](https://developers.cloudflare.com/artifacts/) for Git storage and D1 for app data.

## Install

Install it from the Luvaflare hub at https://luvaflare.flown.io. Sign in with Cloudflare, pick a name, and the hub sets up everything on your account:

- a Worker, `luvagit-<name>`, on your workers.dev subdomain
- a D1 database and an Artifacts namespace with the same name
- a Cloudflare Access application, so only members of your Cloudflare account can sign in

Updates go through the hub too: it shows "Update available" when there's a new version. The database schema is updated by the Worker itself on the first request after an update.

## Signing in

**In the browser**, Cloudflare Access handles sign-in. Luvagit creates a user the first time someone signs in and shows everyone who has on the Team page. To let more people in, change the Access application's policy in Zero Trust → Access → Applications.

**With Git**, Access is bypassed (Git can't follow a login page) and Luvagit asks for an access token instead:

1. Create a token under Settings → Access tokens. It can be "Clone and push" or "Clone only", with an expiry.
2. Clone with the URL shown on the repo page, e.g. `git clone https://luvagit-acme.example.workers.dev/hello.git`.
3. When Git asks, enter any username and the token as the password. Your system's credential helper usually remembers it.

The Access application leaves these paths public for that, and the Worker checks the token on every request:

```
/*/info/refs
/*/git-upload-pack
/*/git-receive-pack
```

## How it works

- **`src/server.ts`** is the Worker's entry. Git requests go to the Git proxy; everything else needs an Access sign-in and is then handled by TanStack Start.
- **`src/lib/git-proxy.ts`** checks the access token and forwards Git's smart HTTP requests to the repo in Artifacts, with a short-lived Artifacts token it mints for that.
- **`src/lib/auth.ts`** verifies the Access JWT, using `CF_ACCESS_AUD` and `CF_ACCESS_JWKS_URL`, which the hub sets on the Worker.
- **`src/db/`** has the Drizzle schema. Migrations in `migrations/` are applied by the Worker on its first database query (`src/db/migrate.ts`), so there's no separate migrate step.
- Repos are at `/{name}` and app pages under `/-/`, so no repo name can clash with an app page.

## Development

```sh
bun install
bun run dev        # http://localhost:5173
```

Local dev uses a local D1 database and the Artifacts simulator, and signs you in as a dev user (`dev@localhost`) without Access.

After changing `src/db/schema.ts`, generate a migration:

```sh
bun run db:generate --name <what-changed>
```

`bun run build` builds the Worker. Releases are installed through the Luvaflare hub, which builds this repo into its bundle.
