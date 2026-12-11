import { defineConfig } from "cf/config";

export default defineConfig({
	accountId: "6dcc47e5934e6a1385d53962b267ae85",
	worker: {
		name: "luvagit",
		compatibilityDate: "2026-12-08",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "@tanstack/react-start/server-entry",
		observability: {
			enabled: true,
		},
	},
});
