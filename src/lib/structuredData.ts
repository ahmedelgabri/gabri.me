import siteMeta from '../config/siteMeta'
import {role} from './homepage'

/* Every node is addressed by a fragment on the site's URL, so pages can point
 * at the same person and publication instead of repeating them */
const {author, siteUrl, social} = siteMeta
export const personId = `${siteUrl}/#person`
export const organizationId = `${siteUrl}/#organization`
export const websiteId = `${siteUrl}/#website`

type JsonLdValue =
	| string
	| number
	| boolean
	| null
	| JsonLdValue[]
	| {[key: string]: JsonLdValue}

export type JsonLd = {[key: string]: JsonLdValue}

/* Profiles that identify the person; mail and the résumé are not identities */
const sameAs = [social.github.url, social.linkedin.url, social.twitter.url]

interface HomepageGraphOptions {
	/** Absolute URL of a photo of the author */
	avatarUrl: string
	/** Absolute URL of a square raster logo, at least 112px */
	logoUrl: string
}

export function homepageGraph({
	avatarUrl,
	logoUrl,
}: HomepageGraphOptions): JsonLd {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Person',
				'@id': personId,
				name: author,
				url: siteUrl,
				image: avatarUrl,
				description: siteMeta.description,
				jobTitle: role.title,
				worksFor: {
					'@type': 'Organization',
					name: role.company,
					url: role.companyUrl,
				},
				address: {
					'@type': 'PostalAddress',
					addressLocality: role.location,
				},
				sameAs: [...sameAs, social.resume.url],
			},
			{
				'@type': 'Organization',
				'@id': organizationId,
				name: 'Gabri.me',
				url: siteUrl,
				description: siteMeta.description,
				logo: {
					'@type': 'ImageObject',
					url: logoUrl,
					width: 512,
					height: 512,
				},
				founder: {'@id': personId},
				sameAs,
			},
			{
				'@type': 'WebSite',
				'@id': websiteId,
				url: siteUrl,
				name: author,
				description: siteMeta.description,
				inLanguage: 'en-US',
				publisher: {'@id': organizationId},
				author: {'@id': personId},
			},
		],
	}
}

interface BlogPostingOptions {
	title: string
	description: string
	slug: string
	date: Date
	updated?: Date
	tags: string[]
}

export function blogPosting({
	title,
	description,
	slug,
	date,
	updated,
	tags,
}: BlogPostingOptions): JsonLd {
	const url = `${siteUrl}/blog/${slug}`

	return {
		'@context': 'https://schema.org',
		/* BlogPosting is the precise type; Article is listed too so checks that
		 * match the parent type by name still find it */
		'@type': ['BlogPosting', 'Article'],
		'@id': `${url}#article`,
		headline: title,
		description,
		url,
		mainEntityOfPage: url,
		image: `${siteUrl}/og/${slug}.png`,
		datePublished: date.toISOString(),
		dateModified: (updated ?? date).toISOString(),
		keywords: tags,
		inLanguage: 'en-US',
		author: {'@type': 'Person', '@id': personId, name: author, url: siteUrl},
		publisher: {
			'@type': 'Organization',
			'@id': organizationId,
			name: 'Gabri.me',
			url: siteUrl,
		},
		isPartOf: {'@id': websiteId},
	}
}

/* JSON.stringify leaves `<` alone, so a title holding `</script>` would end the
 * tag early; the escaped form parses back to the same string */
export function serializeJsonLd(data: JsonLd): string {
	return JSON.stringify(data).replace(/</g, '\\u003c')
}
