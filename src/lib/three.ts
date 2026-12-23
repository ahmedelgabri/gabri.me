/*
 * The part of three.js the layers draw with. `import('three')` hands back the
 * whole namespace, so nothing in it can be shaken out; naming the exports here
 * lets the bundler drop the rest.
 */
export {
	BufferGeometry,
	Color,
	Float32BufferAttribute,
	Group,
	Line,
	LineBasicMaterial,
	LineSegments,
	OrthographicCamera,
	Points,
	Scene,
	ShaderMaterial,
	Vector2,
	WebGLRenderer,
} from 'three'
