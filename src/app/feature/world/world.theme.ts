import type { WorldOptions } from '@wawjs/edu-world';

type Theme = NonNullable<WorldOptions['theme']>;

/** A concert hall: burgundy, brass and warm wood, with a musical object above every table. */
export const MUSIC_WORLD: Theme = {
	primary: 0x8a3b5c,
	primaryDark: 0x4d1c33,
	primaryLight: 0xe3b9a0,
	stone: 0xe9d9c6,
	stoneDark: 0x8f6240,
	marble: 0xf3e9dc,
	rugs: [0x8a3b5c, 0x9c4a3a, 0x6b3a6e, 0xa8653a, 0x7a2f45, 0x5c3f72],
	rugInner: 0xf1dcc9,
	sky: 0xf4e8e0,
	ceiling: 0xf7eee6,
	lamp: 0xffe2a8,
	paper: 0xfaf4ea,
	ink: 0x3a1a28,
	glow: 0x5a2038,
	light: { sky: 0xfffaf5, ground: 0xe0c8b8, sun: 0xffe8c4, fill: 0xf6dfe6 },
	floor: { hall: '#ecdcc8', room: '#e2cdb4' },
	endGlyph: '♫',
	endGlyphFont: '"Segoe UI Symbol", "Noto Sans Symbols 2", "Apple Symbols", sans-serif',
	solids: (THREE) => {
		const head = (x: number) => {
			const shape = new THREE.Shape();
			shape.absellipse(x, -0.15, 0.085, 0.06, 0, Math.PI * 2, false, 0.35);
			return shape;
		};
		const polygon = (points: [number, number][]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
		const flat = (shapes: InstanceType<typeof THREE.Shape>[]) =>
			new THREE.ExtrudeGeometry(shapes, { depth: 0.06, bevelEnabled: false, curveSegments: 16 }).center();
		const note = flat([
			head(-0.05),
			polygon([[0.01, -0.14], [0.035, -0.14], [0.035, 0.2], [0.01, 0.2]]),
			polygon([[0.035, 0.2], [0.15, 0.06], [0.14, -0.02], [0.035, 0.1]]),
		]);
		const beamed = flat([
			head(-0.14),
			head(0.1),
			polygon([[-0.08, -0.14], [-0.055, -0.14], [-0.055, 0.17], [-0.08, 0.17]]),
			polygon([[0.16, -0.14], [0.185, -0.14], [0.185, 0.17], [0.16, 0.17]]),
			polygon([[-0.08, 0.12], [0.185, 0.12], [0.185, 0.2], [-0.08, 0.2]]),
		]);
		const drum = new THREE.CylinderGeometry(0.17, 0.17, 0.2, 28);
		const bell = new THREE.LatheGeometry(
			[[0.001, 0.18], [0.05, 0.17], [0.08, 0.1], [0.1, -0.04], [0.17, -0.15], [0.15, -0.15], [0.001, -0.1]].map(([x, y]) => new THREE.Vector2(x, y)),
			28,
		);
		const fork = flat([
			polygon([[-0.09, 0.2], [-0.05, 0.2], [-0.05, -0.02], [0.05, -0.02], [0.05, 0.2], [0.09, 0.2], [0.09, -0.06], [0.018, -0.06], [0.018, -0.22], [-0.018, -0.22], [-0.018, -0.06], [-0.09, -0.06]]),
		]);
		const record = new THREE.TorusGeometry(0.13, 0.055, 12, 32);
		return [note, drum, beamed, bell, fork, record];
	},
};
