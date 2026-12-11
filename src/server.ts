// Custom server entry, picked up by TanStack Start in place of its default.
// It adds three things around the app:
// - Git over HTTPS at /<repo>.git, with access tokens (see src/lib/git-proxy.ts);
// - every other request must come from a signed-in user (see src/lib/auth.ts);
// - if rendering a page fails on the server, the browser gets a plain error
//   page instead of TanStack's raw JSON error body.
import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server'

import { authenticate, type AuthFailure } from '@/lib/auth'
import { handleGitRequest, isGitRequest } from '@/lib/git-proxy'

const handler = createStartHandler(defaultStreamHandler)

export default createServerEntry({
  async fetch(request, opts) {
    // Git authenticates with access tokens instead of Cloudflare Access.
    if (isGitRequest(new URL(request.url))) return handleGitRequest(request)

    const wantsPage = request.headers.get('accept')?.includes('text/html') ?? false

    const auth = await authenticate(request)
    if (!auth.ok) {
      const page = authPage(auth.reason, new URL(request.url).host)
      if (auth.reason === 'not-configured') console.error(page.body)
      return wantsPage ? htmlPage(401, page) : new Response(page.body, { status: 401 })
    }

    const response = await handler(request, opts)

    const isJson = response.headers.get('content-type')?.includes('application/json')
    if (response.status >= 500 && wantsPage && isJson) {
      console.error('Page render failed', {
        url: request.url,
        status: response.status,
        body: await response.text(),
      })
      return htmlPage(response.status, {
        title: 'Something went wrong',
        body: 'We couldn’t load this page. Try again, or come back in a moment.',
        action: { label: 'Try again' },
      })
    }

    return response
  },
})

type Page = {
  title: string
  body: string
  // Smaller print under the main message, for whoever runs the instance.
  detail?: string
  action: { label: string; href?: string } // no href: reload the page
}

function authPage(reason: AuthFailure, host: string): Page {
  switch (reason) {
    case 'not-configured':
      return {
        title: 'Sign-in isn’t set up',
        body: 'This Luvagit needs Cloudflare Access before anyone can sign in.',
        detail:
          'Install or update it from the Luvagit hub, which sets up Access for it. Deployed some other way? Set CF_ACCESS_AUD and CF_ACCESS_JWKS_URL on the Worker.',
        action: { label: 'Try again' },
      }
    case 'no-token':
      return {
        title: 'You’re not signed in',
        body: `Luvagit signs you in with Cloudflare Access, but ${host} isn’t behind it. Open Luvagit from the address you were given.`,
        detail: `If you run this instance, add an Access application for ${host}, or turn off its workers.dev address.`,
        action: { label: 'Try again' },
      }
    case 'invalid-token':
      return {
        title: 'Your sign-in didn’t work',
        body: 'Cloudflare Access signed you in, but Luvagit couldn’t confirm it. Sign out and sign in again.',
        detail:
          'If this keeps happening, update this instance from the Luvagit hub so its Access settings match again.',
        action: { label: 'Sign out', href: '/cdn-cgi/access/logout' },
      }
  }
}

// Self-contained on purpose: if the app failed to render, nothing else can be trusted.
function htmlPage(status: number, page: Page) {
  return new Response(renderPage(page), {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  })
}

const renderPage = (page: Page) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(page.title)} · Luvagit</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
  :root { --bg: #fff; --fg: #0a0a0a; --muted: #737373; --btn-bg: #171717; --btn-fg: #fafafa; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0a0a0a; --fg: #fafafa; --muted: #a3a3a3; --btn-bg: #fafafa; --btn-fg: #171717; }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100svh; display: grid; place-items: center; padding: 16px;
    background: var(--bg); color: var(--fg);
    font: 16px/1.5 system-ui, -apple-system, sans-serif; text-align: center;
  }
  h1 { margin: 0 0 8px; font-size: 18px; font-weight: 600; }
  p { margin: 0 0 24px; color: var(--muted); }
  main { max-width: 440px; }
  .button {
    display: inline-flex; align-items: center; min-height: 44px; padding: 0 20px;
    border: 0; border-radius: 8px; cursor: pointer; text-decoration: none;
    background: var(--btn-bg); color: var(--btn-fg); font: inherit; font-weight: 500;
  }
  .detail { margin: 32px 0 0; font-size: 14px; }
</style>
</head>
<body>
  <main>
    <h1>${escapeHtml(page.title)}</h1>
    <p>${escapeHtml(page.body)}</p>
    ${
      page.action.href
        ? `<a class="button" href="${escapeHtml(page.action.href)}">${escapeHtml(page.action.label)}</a>`
        : `<button type="button" class="button" onclick="location.reload()">${escapeHtml(page.action.label)}</button>`
    }
    ${page.detail ? `<p class="detail">${escapeHtml(page.detail)}</p>` : ''}
  </main>
</body>
</html>`

// The host comes from the request, so everything is escaped.
function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
}
