import {existsSync} from 'node:fs'
import {glob as findFiles, readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {glob, type Loader, type LoaderContext} from 'astro/loaders'
import {parseOEmbed, tweetTag, type OEmbed} from './tweet'

async function fetchTweet(id: string) {
	const url = new URL('https://publish.x.com/oembed')
	url.searchParams.set('url', `https://x.com/i/status/${id}`)
	url.searchParams.set('omit_script', '1')
	url.searchParams.set('dnt', '1')

	const response = await fetch(url, {signal: AbortSignal.timeout(10_000)})
	if (!response.ok) {
		throw new Error(`X answered ${response.status}`)
	}

	return parseOEmbed((await response.json()) as OEmbed)
}

async function saveMissingTweets(
	post: string,
	directory: string,
	logger: LoaderContext['logger'],
) {
	const body = await readFile(post, 'utf-8')
	const ids = body
		.split('\n')
		.flatMap((line) => line.match(tweetTag)?.[1] ?? [])

	for (const id of ids) {
		const file = join(directory, `${id}.json`)
		if (existsSync(file)) {
			continue
		}

		try {
			const tweet = await fetchTweet(id)
			await writeFile(file, `${JSON.stringify(tweet, null, '\t')}\n`)
			logger.info(`Saved tweet ${id}, commit ${file}`)
		} catch (error) {
			logger.error(`Could not save tweet ${id}: ${String(error)}`)
		}
	}
}

/**
 * Loads the saved tweets, first fetching any that a post embeds and nobody has
 * saved yet. A saved tweet is never fetched again, so it outlives the original.
 */
export function tweetLoader(): Loader {
	const base = './src/_content/tweets'
	const saved = glob({pattern: '*.json', base})

	return {
		name: 'tweet-loader',
		load: async (context) => {
			const {config, logger, watcher} = context

			// CI cannot commit what it fetches, so there `Tweet.astro` fails the
			// build instead of letting it depend on X.
			if (!process.env.CI) {
				const root = fileURLToPath(config.root)
				const save = (post: string) =>
					saveMissingTweets(post, join(root, base), logger)

				for await (const post of findFiles('src/_content/**/post.mdx', {
					cwd: root,
				})) {
					await save(join(root, post))
				}

				const onChange = (file: string) => {
					if (file.endsWith('post.mdx')) {
						void save(file)
					}
				}
				watcher?.on('change', onChange)
				watcher?.on('add', onChange)
			}

			await saved.load(context)
		},
	}
}
