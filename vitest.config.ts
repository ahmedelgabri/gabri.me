import {defineConfig} from 'vitest/config'
import path from 'node:path'

export default defineConfig({
	test: {
		globals: true,
		pool: 'threads',
		// A DOM costs more to start than most of these files take to run, so
		// the ones that need it ask with `@vitest-environment happy-dom`.
		environment: 'node',
		environmentOptions: {
			happyDOM: {
				settings: {
					navigation: {
						disableChildFrameNavigation: true,
					},
				},
			},
		},
		exclude: [
			'**/node_modules/**',
			'**/dist/**',
			'**/.{idea,git,cache,output,temp}/**',
		],
	},
	resolve: {
		alias: {
			'@': path.resolve(import.meta.dirname, '.'),
		},
	},
})
