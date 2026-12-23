import type {APIRoute, GetStaticPaths} from 'astro'
import siteMeta from '../../config/siteMeta'
import {blogEntryToMarkdownPost} from '../../lib/blogMarkdown'
import {getBlogEntry, getBlogStaticPaths} from '../../lib/content'
import {generateBlogPostMarkdown, markdownResponse} from '../../lib/markdown'

export const getStaticPaths: GetStaticPaths = getBlogStaticPaths

export const GET: APIRoute = async ({params}) => {
	const {slug} = params
	const entry = await getBlogEntry(slug!)

	if (!entry || !entry.data.published) {
		return new Response('Not found', {status: 404})
	}

	const post = await blogEntryToMarkdownPost(entry)
	const markdown = generateBlogPostMarkdown(post, post)

	return markdownResponse(
		markdown,
		`${siteMeta.siteUrl}/blog/${slug}`,
		`/blog/${slug}.md`,
	)
}
