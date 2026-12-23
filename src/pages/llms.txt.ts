import type {APIRoute} from 'astro'
import {blogEntryToMarkdownPost} from '../lib/blogMarkdown'
import {
	getAllBlogEntries,
	getBlogIndex,
	getProjects,
	getTalks,
} from '../lib/content'
import {generateHomepageMarkdown, generateLlmsTxt} from '../lib/markdown'

export const GET: APIRoute = async () => {
	const homepage = generateHomepageMarkdown(
		await getBlogIndex(),
		await getTalks(),
		await getProjects(),
	)
	const entries = await getAllBlogEntries()
	const posts = (await Promise.all(entries.map(blogEntryToMarkdownPost))).sort(
		(a, b) => b.date.getTime() - a.date.getTime(),
	)

	return new Response(generateLlmsTxt(homepage, posts), {
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'public, s-maxage=1200, stale-while-revalidate=600',
		},
	})
}
