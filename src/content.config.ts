import {defineCollection} from 'astro:content'
import {file, glob} from 'astro/loaders'
import {z} from 'astro/zod'
import {tweetLoader} from './lib/tweetLoader'

const postSchema = z.object({
	title: z.string(),
	date: z.coerce.date(),
	/* Set by hand, or by .nvim.lua on save, when a post is actually revised */
	updated: z.coerce.date().optional(),
	published: z.boolean().default(true),
	tags: z.array(z.string()).default([]),
	excerpt: z.string().optional(),
})

const blog = defineCollection({
	loader: glob({pattern: '**/post.mdx', base: './src/_content/blog'}),
	schema: postSchema,
})

const weeklyLinks = defineCollection({
	loader: glob({pattern: '**/post.mdx', base: './src/_content/weekly-links'}),
	schema: postSchema,
})

/* Articles written for other publications, listed with the blog's own posts */
const externalPosts = defineCollection({
	loader: file('src/_content/external-posts.yaml'),
	schema: z.object({
		title: z.string(),
		date: z.coerce.date(),
		url: z.url(),
		source: z.string(),
		excerpt: z.string(),
	}),
})

const talks = defineCollection({
	loader: file('src/_content/talks.yaml'),
	schema: z.object({
		title: z.string(),
		date: z.coerce.date(),
		url: z.url(),
		slides: z.url().optional(),
	}),
})

const projects = defineCollection({
	loader: file('src/_content/projects.yaml'),
	schema: z.object({
		order: z.number().int(),
		url: z.url(),
		description: z.string(),
	}),
})

const tweets = defineCollection({
	loader: tweetLoader(),
	schema: ({image}) =>
		z.object({
			url: z.url(),
			name: z.string(),
			handle: z.string(),
			date: z.coerce.date(),
			lang: z.string(),
			dir: z.enum(['ltr', 'rtl']),
			text: z.array(
				z.array(
					z.union([z.string(), z.object({text: z.string(), url: z.url()})]),
				),
			),
			/* Added by hand: X's oEmbed answer carries no photos or videos. A video
			 * is saved as a still that links to the tweet. */
			media: z
				.array(
					z.object({
						src: image(),
						alt: z.string(),
						video: z.boolean().default(false),
					}),
				)
				.max(4)
				.default([]),
		}),
})

export const collections = {
	blog,
	weeklyLinks,
	externalPosts,
	talks,
	projects,
	tweets,
}
