import type {ImageMetadata} from 'astro'

/** The tag posts embed a tweet with, alone on its line. */
export const tweetTag = /^\s*<Tweet\s+id=["'](\d+)["']\s*\/>\s*$/

export function findTweetIds(body: string): string[] {
	return body.split('\n').flatMap((line) => line.match(tweetTag)?.[1] ?? [])
}

export type TweetRun = string | {text: string; url: string}

/** What `src/_content/tweets/<id>.json` holds, before `media` is added by hand. */
export interface SavedTweet {
	url: string
	name: string
	handle: string
	date: string
	lang: string
	dir: string
	/** One array of runs per paragraph */
	text: TweetRun[][]
}

/** A saved tweet as the `tweets` collection returns it. */
export interface Tweet extends Omit<SavedTweet, 'date'> {
	date: Date
	media: {src: ImageMetadata; alt: string; video: boolean}[]
}

export interface OEmbed {
	url: string
	author_name: string
	author_url: string
	html: string
}

const entities: Record<string, string> = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: '\u00a0',
}

function decode(html: string): string {
	return html.replace(/&(?:#(\d+)|(\w+));/g, (entity, code, name) =>
		code ? String.fromCodePoint(Number(code)) : (entities[name] ?? entity),
	)
}

function parseRuns(html: string): TweetRun[] {
	// The capture groups make every match add its URL and label to the split
	const parts = html
		.replace(/<br\s*\/?>/g, '\n')
		.split(/<a href="([^"]*)"[^>]*>(.*?)<\/a>/s)
	const runs: TweetRun[] = []

	for (let i = 0; i < parts.length; i += 3) {
		if (parts[i]) {
			runs.push(decode(parts[i]))
		}
		if (i + 2 < parts.length) {
			const url = decode(parts[i + 1]).replace(/[?&]ref_src=[^&]*/, '')
			runs.push({text: decode(parts[i + 2]), url})
		}
	}

	return runs
}

/** Reads the tweet out of the blockquote X's oEmbed endpoint answers with. */
export function parseOEmbed(oembed: OEmbed): SavedTweet {
	const match = oembed.html.match(
		/<p lang="([^"]*)" dir="([^"]*)">(.*?)<\/p>.*<a [^>]*>([^<]+)<\/a><\/blockquote>/s,
	)
	if (!match) {
		throw new Error(`X changed its oEmbed markup: ${oembed.html}`)
	}

	const [, lang, dir, body, date] = match

	return {
		url: oembed.url,
		name: oembed.author_name,
		handle: new URL(oembed.author_url).pathname.slice(1),
		date: new Date(`${date} UTC`).toISOString().slice(0, 10),
		lang,
		dir,
		text: body.split(/(?:<br\s*\/?>\s*){2,}/).map(parseRuns),
	}
}
