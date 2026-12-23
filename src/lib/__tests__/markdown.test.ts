import {describe, expect, it} from 'vitest'
import {
	generateBlogPostMarkdown,
	generateHomepageMarkdown,
	generateLlmsTxt,
	mdxBodyToMarkdown,
	rebaseHeadings,
} from '../markdown'

describe('mdxBodyToMarkdown', () => {
	it('removes MDX imports without changing imports inside code fences', () => {
		const body = `import Chart from './Chart.astro'

Text.

\`\`\`js
import thing from 'package'
\`\`\``

		expect(mdxBodyToMarkdown(body)).toBe(
			`

Text.

\`\`\`js
import thing from 'package'
\`\`\``.trim(),
		)
	})

	it('turns a Tweet that is not saved into a link', () => {
		expect(mdxBodyToMarkdown('<Tweet id="123456" />')).toBe(
			'[View this post on X](https://x.com/i/status/123456)',
		)
	})

	it('quotes a saved Tweet in full', () => {
		const tweet = {
			url: 'https://x.com/someone/status/123456',
			name: 'Some One',
			handle: 'someone',
			date: new Date('2018-02-17'),
			lang: 'en',
			dir: 'ltr' as const,
			text: [
				['See ', {text: 'this', url: 'https://example.com'}],
				['Second paragraph.'],
			],
			media: [
				{
					src: {
						src: '/_astro/photo.jpg',
						width: 2,
						height: 1,
						format: 'jpg' as const,
					},
					alt: 'A photo',
					video: false,
				},
			],
		}

		expect(
			mdxBodyToMarkdown('<Tweet id="123456" />', {tweets: {123456: tweet}}),
		).toBe(`> See [this](https://example.com)
>
> Second paragraph.
>
> ![A photo](https://gabri.me/_astro/photo.jpg)
>
> — [Some One (@someone) on X](https://x.com/someone/status/123456), 2018-02-17`)
	})

	it('normalizes React-only HTML attributes', () => {
		expect(
			mdxBodyToMarkdown(
				'<div className="example" style={{background: \'white\'}}>Text</div>',
			),
		).toBe('<div class="example">Text</div>')
	})

	it('uses the light-theme image and removes its MDX wrapper', () => {
		const body = `<center>
	<Image class="zj-only-light" src={light} alt="Logo" />
	<Image class="zj-only-dark" src={dark} alt="Logo" />
</center>`

		expect(
			mdxBodyToMarkdown(body, {
				assets: {light: 'https://gabri.me/logo-light.svg'},
			}),
		).toBe('![Logo](https://gabri.me/logo-light.svg)')
	})
})

describe('generateBlogPostMarkdown', () => {
	it('adds post metadata and a canonical URL', () => {
		const markdown = generateBlogPostMarkdown({
			title: 'A post',
			date: new Date('2026-08-24T12:00:00Z'),
			tags: ['astro', 'markdown'],
			body: 'Post body.',
			slug: 'a-post',
		})

		expect(markdown).toContain('# A post\n\nPublished: 2026-08-24')
		expect(markdown).toContain('Canonical: https://gabri.me/blog/a-post')
		expect(markdown).toContain('Tags: astro, markdown')
		expect(markdown).toContain('\n\nPost body.\n')
	})

	it('lists the revision date only when the post has one', () => {
		const post = {
			title: 'A post',
			date: new Date('2026-08-24T12:00:00Z'),
			tags: [],
			body: 'Post body.',
			slug: 'a-post',
		}

		expect(generateBlogPostMarkdown(post)).not.toContain('Updated:')
		expect(
			generateBlogPostMarkdown({
				...post,
				updated: new Date('2026-12-02T12:00:00Z'),
			}),
		).toContain('Published: 2026-08-24\nUpdated: 2026-12-02\nCanonical:')
	})
})

describe('generateHomepageMarkdown', () => {
	it('links own posts on the site and external posts to their source', () => {
		const markdown = generateHomepageMarkdown(
			[
				{
					title: 'Own post',
					date: '2026-11-09T00:00:00.000Z',
					formattedDate: '2026-11-09',
					url: '/blog/own-post',
					excerpt: '',
				},
				{
					title: 'External post',
					date: '2026-11-08T00:00:00.000Z',
					formattedDate: '2026-11-08',
					url: 'https://example.com/external-post',
					excerpt: '',
					source: 'Example',
				},
			],
			[],
			[],
		)

		expect(markdown).toContain(
			[
				'- 2026-11-09: [Own post](https://gabri.me/blog/own-post)',
				'- 2026-11-08: [External post](https://example.com/external-post) (Example)',
			].join('\n'),
		)
	})
})

describe('rebaseHeadings', () => {
	it('moves the shallowest heading to the level and keeps relative depth', () => {
		expect(rebaseHeadings('# One\n\n## Two\n\nText', 3)).toBe(
			'### One\n\n#### Two\n\nText',
		)
		expect(rebaseHeadings('## One\n\n### Two', 3)).toBe('### One\n\n#### Two')
	})

	it('leaves comments inside code fences alone', () => {
		const markdown = '## Setup\n\n```sh\n# install\nmake\n```'

		expect(rebaseHeadings(markdown, 3)).toBe(
			'### Setup\n\n```sh\n# install\nmake\n```',
		)
	})

	it('ignores hashes that are not headings and caps the depth at six', () => {
		expect(rebaseHeadings('#hashtag\n\n# One\n\n###### Six', 3)).toBe(
			'#hashtag\n\n### One\n\n###### Six',
		)
	})
})

describe('generateLlmsTxt', () => {
	const llms = generateLlmsTxt('# Ahmed El Gabri\n\n> Summary\n', [
		{
			title: 'Newer',
			date: new Date('2026-11-23T00:00:00Z'),
			updated: new Date('2026-12-02T00:00:00Z'),
			tags: [],
			body: "import X from 'x'\n\n## Intro\n\nBody.",
			slug: 'newer',
		},
		{
			title: 'Older',
			date: new Date('2026-02-04T00:00:00Z'),
			tags: ['git'],
			body: '# Heading\n\nOlder body.',
			slug: 'older',
		},
	])

	it('starts with the homepage so the spec header stays first', () => {
		expect(
			llms.startsWith('# Ahmed El Gabri\n\n> Summary\n\n## Full posts'),
		).toBe(true)
		expect(llms).toContain('https://gabri.me/index.md')
	})

	it('gives each post one section with its metadata and full body', () => {
		expect(llms).toContain(
			'## Newer\n\nPublished: 2026-11-23\nUpdated: 2026-12-02\nCanonical: https://gabri.me/blog/newer\n\n### Intro\n\nBody.',
		)
		expect(llms).toContain(
			'## Older\n\nPublished: 2026-02-04\nCanonical: https://gabri.me/blog/older\nTags: git\n\n### Heading\n\nOlder body.',
		)
		expect(llms).not.toContain('import X')
		expect(llms.indexOf('## Newer')).toBeLessThan(llms.indexOf('## Older'))
	})
})
