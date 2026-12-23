import {existsSync, globSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {findTweetIds, parseOEmbed} from '../tweet'

/* Both are real answers from https://publish.x.com/oembed */
const withLinks = {
	url: 'https://x.com/addyosmani/status/520944435270410240',
	author_name: 'Addy Osmani',
	author_url: 'https://x.com/addyosmani',
	html: '<blockquote class="twitter-tweet" data-dnt="true"><p lang="en" dir="ltr">There&#39;s a growing set of tools for using ES6 today <a href="https://t.co/Aj6D4zUPJq">https://t.co/Aj6D4zUPJq</a> &amp; lots of real-world OSS examples: <a href="https://t.co/LEWfH3ktjC">https://t.co/LEWfH3ktjC</a></p>&mdash; Addy Osmani (@addyosmani) <a href="https://x.com/addyosmani/status/520944435270410240?ref_src=twsrc%5Etfw">October 11, 2014</a></blockquote>\n\n',
}
const withParagraphs = {
	url: 'https://x.com/Vvikramai/status/2122362551568843218',
	author_name: 'Vikram M',
	author_url: 'https://x.com/Vvikramai',
	html: '<blockquote class="twitter-tweet" data-dnt="true"><p lang="en" dir="ltr">Satya Nadella was asked if Microsoft&#39;s voluntary retirement offers are a prelude to layoffs because of AI.<br><br>Satya Nadella<br><br>&quot;It&#39;s a very important question. Let&#39;s acknowledge that there is going to be plenty of opportunity going forward. The shape of that opportunity may be… <a href="https://t.co/MuPLGJEUMC">pic.twitter.com/MuPLGJEUMC</a></p>&mdash; Vikram M (@Vvikramai) <a href="https://x.com/Vvikramai/status/2122362551568843218?ref_src=twsrc%5Etfw">November 16, 2026</a></blockquote>\n\n',
}

describe('parseOEmbed', () => {
	it('reads the author, the date and the text with its links', () => {
		expect(parseOEmbed(withLinks)).toEqual({
			url: 'https://x.com/addyosmani/status/520944435270410240',
			name: 'Addy Osmani',
			handle: 'addyosmani',
			date: '2014-10-11',
			lang: 'en',
			dir: 'ltr',
			text: [
				[
					"There's a growing set of tools for using ES6 today ",
					{text: 'https://t.co/Aj6D4zUPJq', url: 'https://t.co/Aj6D4zUPJq'},
					' & lots of real-world OSS examples: ',
					{text: 'https://t.co/LEWfH3ktjC', url: 'https://t.co/LEWfH3ktjC'},
				],
			],
		})
	})

	it('splits paragraphs on blank lines', () => {
		expect(parseOEmbed(withParagraphs).text).toEqual([
			[
				"Satya Nadella was asked if Microsoft's voluntary retirement offers are a prelude to layoffs because of AI.",
			],
			['Satya Nadella'],
			[
				"\"It's a very important question. Let's acknowledge that there is going to be plenty of opportunity going forward. The shape of that opportunity may be… ",
				{
					text: 'pic.twitter.com/MuPLGJEUMC',
					url: 'https://t.co/MuPLGJEUMC',
				},
			],
		])
	})

	it('fails on markup it does not know instead of saving half a tweet', () => {
		expect(() => parseOEmbed({...withLinks, html: '<div></div>'})).toThrow(
			'X changed its oEmbed markup',
		)
	})
})

describe('posts', () => {
	/* Drafts too: the build only reaches the tweets of published posts */
	it('embed only tweets that are saved', () => {
		const posts = globSync('src/_content/**/post.mdx')
		const missing = posts.flatMap((post) =>
			findTweetIds(readFileSync(post, 'utf-8'))
				.map((id) => `src/_content/tweets/${id}.json`)
				.filter((file) => !existsSync(file))
				.map((file) => `${post} needs ${file}`),
		)

		expect(posts).not.toEqual([])
		expect(missing, 'Run `pnpm dev` and commit the saved tweets').toEqual([])
	})
})
