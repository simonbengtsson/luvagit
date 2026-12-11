import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	accountId: "6dcc47e5934e6a1385d53962b267ae85",
	worker: {
		name: "luvagit",
		compatibilityDate: "2026-12-08",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "@tanstack/react-start/server-entry",
		env: {
			// Provisioned automatically on first deploy; local dev uses a local SQLite file.
			DB: bindings.d1({ name: "luvagit" }),
			// Git-compatible repo storage. Local dev uses the built-in simulator;
			// set `dev: { remote: true }` to talk to deployed repos instead.
			ARTIFACTS: bindings.artifacts({ namespace: "luvagit" }),
		},
		observability: {
			enabled: true,
		},
	},
});
