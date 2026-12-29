// @vitest-environment happy-dom
import {describe, it, expect} from 'vitest'
import {render} from '@testing-library/react'
import YouTube, {type Props} from '../YouTube'

function renderVideo(props: Props) {
	// A detached container keeps happy-dom from trying to load YouTube.
	return render(<YouTube {...props} />, {
		container: document.createElement('div'),
	})
}

describe('YouTube', () => {
	it('renders iframe with correct src using video id', () => {
		const {getByTitle} = renderVideo({id: 'abc123'})
		expect(getByTitle('abc123').getAttribute('src')).toBe(
			'https://www.youtube.com/embed/abc123?rel=0',
		)
	})

	it('uses id as title when title prop is not provided', () => {
		const {getByTitle} = renderVideo({id: 'xyz789'})
		expect(getByTitle('xyz789')).toBeInstanceOf(HTMLIFrameElement)
	})

	it('uses title prop when provided', () => {
		const {getByTitle} = renderVideo({id: 'abc123', title: 'My Video Title'})
		expect(getByTitle('My Video Title')).toBeInstanceOf(HTMLIFrameElement)
	})

	it('renders with 16:9 aspect ratio container', () => {
		const {container} = renderVideo({id: 'test'})
		const wrapper = container.firstChild as HTMLElement
		expect(wrapper.style.paddingBottom).toBe('56.25%')
	})

	it('renders iframe with allowFullScreen attribute', () => {
		const {getByTitle} = renderVideo({id: 'test'})
		expect(getByTitle('test').hasAttribute('allowFullScreen')).toBe(true)
	})

	it('renders iframe with correct dimensions', () => {
		const {getByTitle} = renderVideo({id: 'test'})
		const iframe = getByTitle('test')
		expect(iframe.getAttribute('width')).toBe('560')
		expect(iframe.getAttribute('height')).toBe('315')
	})
})
