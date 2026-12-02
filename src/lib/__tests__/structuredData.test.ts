import {describe, expect, it} from 'vitest'
import {
	blogPosting,
	homepageGraph,
	organizationId,
	personId,
	serializeJsonLd,
} from '../structuredData'

const post = {
	title: 'Introducing git-wt',
	description: 'Worktrees, simplified.',
	slug: 'git-wt',
	date: new Date('2026-02-04T00:00:00.000Z'),
	tags: ['git'],
}

describe('blogPosting', () => {
	it('describes the post as a BlogPosting and an Article', () => {
		const data = blogPosting(post)

		expect(data['@type']).toEqual(['BlogPosting', 'Article'])
		expect(data).toMatchObject({
			headline: 'Introducing git-wt',
			description: 'Worktrees, simplified.',
			url: 'https://gabri.me/blog/git-wt',
			mainEntityOfPage: 'https://gabri.me/blog/git-wt',
			image: 'https://gabri.me/og/git-wt.png',
			datePublished: '2026-02-04T00:00:00.000Z',
			keywords: ['git'],
			author: {'@id': personId},
			publisher: {'@id': organizationId},
		})
	})

	it('falls back to the publish date when the post was never revised', () => {
		expect(blogPosting(post).dateModified).toBe('2026-02-04T00:00:00.000Z')
	})

	it('uses the revision date when there is one', () => {
		const updated = new Date('2026-12-02T00:00:00.000Z')

		expect(blogPosting({...post, updated}).dateModified).toBe(
			'2026-12-02T00:00:00.000Z',
		)
	})
})

describe('homepageGraph', () => {
	const graph = homepageGraph({
		avatarUrl: 'https://gabri.me/avatar.jpg',
		logoUrl: 'https://gabri.me/img/logo.png',
	})['@graph'] as Array<Record<string, unknown>>

	const byType = (type: string) => graph.find((node) => node['@type'] === type)

	it('links the person, the publication and the website', () => {
		expect(byType('Person')).toMatchObject({
			'@id': personId,
			name: 'Ahmed El Gabri',
			image: 'https://gabri.me/avatar.jpg',
		})
		expect(byType('Organization')).toMatchObject({
			'@id': organizationId,
			url: 'https://gabri.me',
			logo: {url: 'https://gabri.me/img/logo.png'},
			founder: {'@id': personId},
		})
		expect(byType('WebSite')).toMatchObject({
			publisher: {'@id': organizationId},
		})
	})

	it('lists identity profiles but not the mail link', () => {
		const sameAs = byType('Person')?.sameAs as string[]

		expect(sameAs).toContain('https://github.com/ahmedelgabri')
		expect(sameAs.some((url) => url.startsWith('mailto:'))).toBe(false)
	})
})

describe('serializeJsonLd', () => {
	it('cannot close the script tag it is written into', () => {
		const json = serializeJsonLd({headline: '</script><b>'})

		expect(json).not.toContain('</script>')
		expect(JSON.parse(json)).toEqual({headline: '</script><b>'})
	})
})
