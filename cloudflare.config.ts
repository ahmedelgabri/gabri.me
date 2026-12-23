import {bindings, defineConfig} from 'cf/config'

export default defineConfig({
	// The account comes from CLOUDFLARE_ACCOUNT_ID in CI, so it is not committed
	// here.
	worker: {
		name: 'gabri-me',
		entrypoint: '@astrojs/cloudflare/entrypoints/server',
		// Keep at or below the newest date the installed workerd supports, or the
		// local Worker refuses to start even though the edge is fine.
		compatibilityDate: '2026-08-18',
		// `global_fetch_strictly_public` sends fetch() calls to our own hostname
		// back out through the edge instead of looping straight into this Worker.
		compatibilityFlags: ['nodejs_compat', 'global_fetch_strictly_public'],
		env: {
			ASSETS: bindings.assets(),
		},
		assets: {
			// Mirrors `trailingSlash: 'never'`: /blog/slug serves
			// blog/slug/index.html and /blog/slug/ redirects to /blog/slug.
			htmlHandling: 'drop-trailing-slash',
			// Markdown negotiation has to run before the prerendered HTML assets.
			runWorkerFirst: ['/', '/index.md', '/blog/*'],
		},
		// Per-branch previews are uploaded with `cf workers versions create`.
		previewUrls: true,
		observability: {
			enabled: true,
		},
		// Listing domains here makes this file the source of truth: a deploy
		// assigns exactly these and detaches anything else the dashboard holds.
		// www is deliberately absent — a redirect rule sends it to the apex, so it
		// needs a proxied DNS record of its own rather than a binding to this
		// Worker.
		domains: ['gabri.me'],
	},
})
