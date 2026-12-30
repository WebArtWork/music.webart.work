import { Rank } from '@wawjs/edu-practice';

/** A learner starts at 1000; questions are rated 1200, 1500 and 1800 by level. */
export const RANKS: Rank[] = [
	{ name: 'Beginner', nameUa: 'Новачок', from: 0 },
	{ name: 'Learner', nameUa: 'Учень', from: 1100 },
	{ name: 'Musician', nameUa: 'Музикант', from: 1250 },
	{ name: 'Soloist', nameUa: 'Соліст', from: 1450 },
	{ name: 'Virtuoso', nameUa: 'Віртуоз', from: 1650 },
	{ name: 'Maestro', nameUa: 'Маестро', from: 1850 },
];
