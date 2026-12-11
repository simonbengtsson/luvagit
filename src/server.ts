// Custom server entry, picked up by TanStack Start in place of its default.
// It adds one thing: if rendering a page fails on the server, the browser gets
// a plain error page instead of TanStack's raw JSON error body.
import {
  createServerEntry,
  createStartHandler,
  defaultStreamHandler,
} from '@tanstack/react-start/server'

const handler = createStartHandler(defaultStreamHandler)

export default createServerEntry({
  async fetch(request, opts) {
    const response = await handler(request, opts)

    const wantsPage = request.headers.get('accept')?.includes('text/html')
    const isJson = response.headers.get('content-type')?.includes('application/json')
    if (response.status >= 500 && wantsPage && isJson) {
      console.error('Page render failed', {
        url: request.url,
        status: response.status,
        body: await response.text(),
      })
      return new Response(ERROR_PAGE, {
        status: response.status,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })
    }

    return response
  },
})

// Self-contained on purpose: if the app failed to render, nothing else can be trusted.
const ERROR_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Something went wrong · Luvagit</title>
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
  button {
    min-height: 44px; padding: 0 20px; border: 0; border-radius: 8px; cursor: pointer;
    background: var(--btn-bg); color: var(--btn-fg); font: inherit; font-weight: 500;
  }
</style>
</head>
<body>
  <main>
    <h1>Something went wrong</h1>
    <p>We couldn’t load this page. Try again, or come back in a moment.</p>
    <button type="button" onclick="location.reload()">Try again</button>
  </main>
</body>
</html>`
