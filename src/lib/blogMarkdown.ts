import {getCollection, type CollectionEntry} from 'astro:content'
import logoLight from '../assets/logo-light.svg'
import siteMeta from '../config/siteMeta'
import type {LlmsPost} from './markdown'

/* Posts import their images by name; these are the names the Markdown export
 * can resolve to a public URL */
const assets = {
	light: new URL(
		typeof logoLight === 'string' ? logoLight : logoLight.src,
		siteMeta.siteUrl,
	).href,
}

/** Everything the Markdown exports need from a blog entry. */
export async function blogEntryToMarkdownPost(
	entry: CollectionEntry<'blog'>,
): Promise<LlmsPost> {
	const tweets = await getCollection('tweets')

	return {
		title: entry.data.title,
		date: entry.data.date,
		updated: entry.data.updated,
		tags: entry.data.tags,
		body: entry.body ?? '',
		slug: entry.id.replace(/\/post$/, ''),
		assets,
		tweets: Object.fromEntries(
			tweets.map(({id, data}: CollectionEntry<'tweets'>) => [id, data]),
		),
	}
}
