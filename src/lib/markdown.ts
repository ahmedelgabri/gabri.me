import {format} from 'date-fns/format'
import siteMeta from '../config/siteMeta'
import {role, summary} from './homepage'
import {tweetTag, type Tweet} from './tweet'
import type {BlogIndexItem, Project, TalkItem} from './content'

interface MarkdownPost {
	title: string
	date: Date
	updated?: Date
	tags: string[]
	body: string
	slug: string
}

interface MarkdownBodyOptions {
	assets?: Record<string, string>
	/** Saved tweets by id */
	tweets?: Record<string, Tweet>
}

const fencePattern = /^\s*(`{3,}|~{3,})/
const contactLabels: Record<string, string> = {
	github: 'GitHub',
	linkedin: 'LinkedIn',
	twitter: 'Twitter',
	resume: 'Resume',
	email: 'Email',
}

function tweetToMarkdown(tweet: Tweet): string {
	const {name, handle, date, url, text, media} = tweet
	const paragraphs = [
		...text.map((runs) =>
			runs
				.map((run) =>
					typeof run === 'string' ? run : `[${run.text}](${run.url})`,
				)
				.join(''),
		),
		...media.map(
			({src, alt}) => `![${alt}](${new URL(src.src, siteMeta.siteUrl).href})`,
		),
		`— [${name} (@${handle}) on X](${url}), ${date.toISOString().slice(0, 10)}`,
	]

	return paragraphs.join('\n\n').replace(/^/gm, '> ').replace(/ +$/gm, '')
}

/** Removes MDX-only imports and converts the components used by posts into Markdown. */
export function mdxBodyToMarkdown(
	body: string,
	{assets = {}, tweets = {}}: MarkdownBodyOptions = {},
): string {
	const output: string[] = []
	let fence: string | null = null

	for (const line of body.split('\n')) {
		const fenceMatch = line.match(fencePattern)
		if (fenceMatch) {
			const marker = fenceMatch[1]
			if (!fence) {
				fence = marker[0]
			} else if (marker[0] === fence) {
				fence = null
			}
			output.push(line)
			continue
		}

		if (fence) {
			output.push(line)
			continue
		}

		if (/^\s*import\s/.test(line) || /^\s*<\/?center>\s*$/.test(line)) {
			continue
		}

		const tweetId = line.match(tweetTag)?.[1]
		if (tweetId) {
			output.push(
				tweets[tweetId]
					? tweetToMarkdown(tweets[tweetId])
					: `[View this post on X](https://x.com/i/status/${tweetId})`,
			)
			continue
		}

		const image = line.match(/^\s*<Image\s+(.+?)\s*\/>\s*$/)
		if (image) {
			const attributes = image[1]
			if (/class=["'][^"']*zj-only-dark/.test(attributes)) {
				continue
			}

			const source = attributes.match(/src=\{([A-Za-z_$][\w$]*)\}/)?.[1]
			const alt = attributes.match(/alt=["']([^"']*)["']/)?.[1] || 'Image'
			if (source && assets[source]) {
				output.push(`![${alt}](${assets[source]})`)
				continue
			}
		}

		output.push(
			line
				.replace(/\bclassName=/g, 'class=')
				.replace(/\s+style=\{\{[^}]*\}\}/g, ''),
		)
	}

	return output.join('\n').trim()
}

function postMetadata(post: MarkdownPost): string[] {
	const lines = [`Published: ${format(post.date, 'yyyy-MM-dd')}`]

	if (post.updated) {
		lines.push(`Updated: ${format(post.updated, 'yyyy-MM-dd')}`)
	}

	lines.push(`Canonical: ${siteMeta.siteUrl}/blog/${post.slug}`)

	if (post.tags.length > 0) {
		lines.push(`Tags: ${post.tags.join(', ')}`)
	}

	return lines
}

export function generateBlogPostMarkdown(
	post: MarkdownPost,
	options?: MarkdownBodyOptions,
): string {
	return [
		`# ${post.title}`,
		'',
		...postMetadata(post),
		'',
		mdxBodyToMarkdown(post.body, options),
		'',
	].join('\n')
}

const atxHeading = /^(#{1,6})(?=\s)/

/**
 * Moves every ATX heading outside code fences so the shallowest one lands on
 * `level`, keeping their relative depth; nothing goes deeper than `######`.
 */
export function rebaseHeadings(markdown: string, level: number): string {
	const lines = markdown.split('\n')
	const inFence: boolean[] = []
	let fence: string | null = null

	for (const line of lines) {
		const marker = line.match(fencePattern)?.[1]
		if (marker && !fence) {
			fence = marker[0]
			inFence.push(true)
		} else if (marker && marker[0] === fence) {
			fence = null
			inFence.push(true)
		} else {
			inFence.push(fence !== null)
		}
	}

	const depths = lines
		.filter((line, index) => !inFence[index])
		.map((line) => line.match(atxHeading)?.[1].length)
		.filter((depth): depth is number => depth !== undefined)

	if (depths.length === 0) {
		return markdown
	}

	const shift = level - Math.min(...depths)

	return lines
		.map((line, index) =>
			inFence[index]
				? line
				: line.replace(atxHeading, (hashes) =>
						'#'.repeat(Math.min(6, Math.max(1, hashes.length + shift))),
					),
		)
		.join('\n')
}

export interface LlmsPost extends MarkdownPost, MarkdownBodyOptions {}

/**
 * The homepage, then every post in full: each post is one `##` section and
 * its own headings start at `###`, so the file keeps a single outline.
 */
export function generateLlmsTxt(homepage: string, posts: LlmsPost[]): string {
	const {siteUrl} = siteMeta
	const sections = posts.map((post) =>
		[
			`## ${post.title}`,
			'',
			...postMetadata(post),
			'',
			rebaseHeadings(mdxBodyToMarkdown(post.body, post), 3),
		].join('\n'),
	)

	return [
		homepage.trimEnd(),
		'',
		'## Full posts',
		'',
		`Every post on this site in full, newest first. Each is also at ${siteUrl}/blog/{slug}.md, and the index alone is at ${siteUrl}/index.md.`,
		'',
		sections.join('\n\n'),
		'',
	].join('\n')
}

export function generateHomepageMarkdown(
	posts: BlogIndexItem[],
	talks: TalkItem[],
	projects: Project[],
): string {
	const {author, siteUrl, social} = siteMeta
	const lines = [
		`# ${author}`,
		'',
		`> ${siteMeta.description}`,
		'',
		'## About',
		'',
		summary,
		'',
		`${role.title} at [${role.company}](${role.companyUrl}), ${role.location}.`,
		'',
		'## Contact',
		'',
		...Object.entries(social).map(
			([name, entry]) =>
				`- ${contactLabels[name] || name}: [${entry.display}](${entry.url})`,
		),
		'',
		'## Projects',
		'',
		...projects.map(
			(project) =>
				`- [${project.name}](${project.url}): ${project.description}`,
		),
		'',
		'## Blog',
		'',
		...posts.map(
			(post) =>
				`- ${post.formattedDate}: [${post.title}](${new URL(post.url, siteUrl).href})${post.source ? ` (${post.source})` : ''}`,
		),
		'',
		'## Talks & Interviews',
		'',
		...talks.map(
			(item) =>
				`- ${item.formattedDate}: [${item.title}](${item.url})${item.slides ? ` ([slides](${item.slides}))` : ''}`,
		),
		'',
	]

	return lines.join('\n')
}

export function markdownResponse(
	markdown: string,
	canonicalUrl: string,
	markdownPath: string,
): Response {
	return new Response(markdown, {
		headers: {
			'Cache-Control': 'public, s-maxage=1200, stale-while-revalidate=600',
			'Content-Location': markdownPath,
			'Content-Type': 'text/markdown; charset=utf-8',
			Link: `<${canonicalUrl}>; rel="canonical"; type="text/html"`,
			Vary: 'Accept',
		},
	})
}
