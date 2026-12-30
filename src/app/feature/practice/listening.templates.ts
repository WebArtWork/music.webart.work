import { Bilingual, createBank, Rng, Template } from '@wawjs/edu-practice';
import { click, silence, sound, tone } from './sound';

/** The scope of the listening tasks on the practice page. They need sound, so no other round asks them. */
export const LISTENING = 'listening';

const bi = (en: string, ua: string): Bilingual => ({ en, ua });
const RATING = { 1: 1200, 2: 1500, 3: 1800 };

/** A choice between named sounds. `make` says what is played, the options and which of them is right. */
const listen = (
	id: string,
	theory: number,
	level: 1 | 2 | 3,
	text: Bilingual,
	make: (rng: Rng) => { passage: string; options: Bilingual[]; right: Bilingual; why: Bilingual },
): Template => ({
	id: `listen-${id}`,
	theory,
	group: LISTENING,
	level,
	rating: RATING[level],
	kind: 'choice',
	make: (rng) => {
		const { passage, options, right, why } = make(rng);
		return { text, passage, options, answer: options.indexOf(right), solution: why };
	},
});

const semitonesUa = (n: number) => {
	const word = n % 10 === 1 && n !== 11 ? 'півтон' : n % 10 >= 2 && n % 10 <= 4 && (n < 12 || n > 14) ? 'півтони' : 'півтонів';
	return `${n} ${word}`;
};

interface Sounding {
	name: Bilingual;
	/** Semitones above the lowest note. */
	notes: number[];
	why: Bilingual;
}

const interval = (semitones: number, en: string, ua: string): Sounding => ({
	name: bi(en, ua),
	notes: [0, semitones],
	why: bi(`The two notes are ${semitones} semitone${semitones === 1 ? '' : 's'} apart: ${en.toLowerCase()}.`, `Між звуками ${semitonesUa(semitones)}: ${ua.toLowerCase()}.`),
});
const INTERVALS = [
	interval(1, 'Minor second', 'Мала секунда'),
	interval(2, 'Major second', 'Велика секунда'),
	interval(3, 'Minor third', 'Мала терція'),
	interval(4, 'Major third', 'Велика терція'),
	interval(5, 'Perfect fourth', 'Чиста кварта'),
	interval(7, 'Perfect fifth', 'Чиста квінта'),
	interval(8, 'Minor sixth', 'Мала секста'),
	interval(9, 'Major sixth', 'Велика секста'),
	interval(10, 'Minor seventh', 'Мала септима'),
	interval(11, 'Major seventh', 'Велика септима'),
	interval(12, 'Perfect octave', 'Чиста октава'),
];
/** Intervals that are easy to tell apart. */
const WIDE = INTERVALS.filter(({ notes }) => [2, 4, 7, 12].includes(notes[1]));

const TRIADS: Sounding[] = [
	{ name: bi('Major triad', 'Мажорний тризвук'), notes: [0, 4, 7], why: bi('A major third is at the bottom and a minor third is on top: a major triad.', 'Унизу велика терція, угорі мала: це мажорний тризвук.') },
	{ name: bi('Minor triad', 'Мінорний тризвук'), notes: [0, 3, 7], why: bi('A minor third is at the bottom and a major third is on top: a minor triad.', 'Унизу мала терція, угорі велика: це мінорний тризвук.') },
	{ name: bi('Diminished triad', 'Зменшений тризвук'), notes: [0, 3, 6], why: bi('There are two minor thirds: a diminished triad.', 'Обидві терції малі: це зменшений тризвук.') },
	{ name: bi('Augmented triad', 'Збільшений тризвук'), notes: [0, 4, 8], why: bi('There are two major thirds: an augmented triad.', 'Обидві терції великі: це збільшений тризвук.') },
];
const SEVENTH: Sounding = {
	name: bi('Dominant seventh chord', 'Домінантсептакорд'),
	notes: [0, 4, 7, 10],
	why: bi('There are four notes: a major triad with a minor seventh above its root.', 'Звучать чотири звуки: мажорний тризвук і мала септима від основного тону.'),
};

const SCALES: Sounding[] = [
	{ name: bi('Major scale', 'Мажорна гама'), notes: [0, 2, 4, 5, 7, 9, 11, 12], why: bi('The third is major, and the sixth and the seventh are major too: a major scale.', 'Третій ступінь утворює з тонікою велику терцію, шостий і сьомий теж високі: це мажорна гама.') },
	{ name: bi('Natural minor scale', 'Натуральна мінорна гама'), notes: [0, 2, 3, 5, 7, 8, 10, 12], why: bi('The third is minor, and the sixth and the seventh are not raised: natural minor.', 'Третій ступінь утворює з тонікою малу терцію, шостий і сьомий не підвищено: це натуральний мінор.') },
	{ name: bi('Harmonic minor scale', 'Гармонічна мінорна гама'), notes: [0, 2, 3, 5, 7, 8, 11, 12], why: bi('Only the seventh is raised, so there is a wide step of three semitones before it: harmonic minor.', 'Підвищено лише сьомий ступінь, тому перед ним широкий крок на три півтони: це гармонічний мінор.') },
	{ name: bi('Melodic minor scale', 'Мелодична мінорна гама'), notes: [0, 2, 3, 5, 7, 9, 11, 12], why: bi('The third is minor, but the sixth and the seventh are raised: melodic minor.', 'Терція від тоніки мала, а шостий і сьомий ступені підвищено: це мелодичний мінор.') },
];

/** The notes one after another. */
const broken = (root: number, notes: number[], seconds: number) => notes.map((note) => tone(root + note, seconds));
/** One after another, then together. */
const brokenAndTogether = (root: number, notes: number[]) =>
	sound([...broken(root, notes, 0.6), silence(0.2), tone(notes.map((note) => root + note), 1.8)]);

/** The right sounding with three others, in random order. */
const among = (rng: Rng, all: Sounding[], play: (root: number, notes: number[]) => string) => {
	const [right, ...others] = rng.shuffle(all);
	return {
		passage: play(rng.int(55, 64), right.notes),
		options: rng.shuffle([right, ...others.slice(0, 3)]).map(({ name }) => name),
		right: right.name,
		why: right.why,
	};
};

const BEAT = 0.6;
const LENGTHS: Record<number, Bilingual> = {
	4: bi('whole', 'ціла'),
	3: bi('dotted half', 'половинна з крапкою'),
	2: bi('half', 'половинна'),
	1.5: bi('dotted quarter', 'чвертка з крапкою'),
	1: bi('quarter', 'чвертка'),
	0.5: bi('eighth', 'восьма'),
};
/** Rhythms of one bar of 4/4, in beats. */
const RHYTHMS = [
	[1, 1, 1, 1],
	[2, 1, 1],
	[1, 1, 2],
	[1, 2, 1],
	[2, 2],
	[3, 1],
	[1, 0.5, 0.5, 2],
	[0.5, 0.5, 1, 2],
	[1.5, 0.5, 2],
	[2, 1.5, 0.5],
	[1, 1, 0.5, 0.5, 1],
];
const rhythmName = (rhythm: number[]) =>
	bi(rhythm.map((beats) => LENGTHS[beats].en).join(', '), rhythm.map((beats) => LENGTHS[beats].ua).join(', '));

/** The main triads of a major key, close to each other, over the root in the bass. */
const T = [-12, 0, 4, 7];
const S = [-7, 0, 5, 9];
const D = [-5, -1, 2, 7];
const TURNS = [
	{ name: bi('T, S, T', 'T, S, T'), chords: [T, S, T], why: bi('The bass goes from the tonic to the fourth degree and back: the middle chord is the subdominant.', 'Бас іде від тоніки до IV ступеня й назад: посередині субдомінанта.') },
	{ name: bi('T, D, T', 'T, D, T'), chords: [T, D, T], why: bi('The bass goes from the tonic to the fifth degree and back: the middle chord is the dominant.', 'Бас іде від тоніки до V ступеня й назад: посередині домінанта.') },
	{ name: bi('T, S, D, T', 'T, S, D, T'), chords: [T, S, D, T], why: bi('The bass goes through the fourth and the fifth degree and returns to the tonic.', 'Бас проходить IV і V ступені та повертається до тоніки.') },
	{ name: bi('T, D, S, T', 'T, D, S, T'), chords: [T, D, S, T], why: bi('The bass goes to the fifth degree, then to the fourth, and returns to the tonic.', 'Бас іде до V ступеня, потім до IV і повертається до тоніки.') },
];

const PITCH = [bi('Higher', 'Вище'), bi('Lower', 'Нижче'), bi('At the same pitch', 'На тій самій висоті')];
const BEATS = [2, 3, 4].map((n) => bi(`${n} beats`, `${n} долі`));
const CONSONANCE = [bi('Consonance', 'Консонанс'), bi('Dissonance', 'Дисонанс')];
const MODES = [bi('Major', 'Мажор'), bi('Minor', 'Мінор')];

export const LISTENING_TEMPLATES: Template[] = [
	listen('pitch', 1, 1, bi('Two sounds are played. How does the second one sound?', 'Прозвучать два звуки. Як звучить другий?'), (rng) => {
		const first = rng.int(58, 70);
		const step = rng.pick([0, 1, -1]) * rng.int(1, 7);
		const right = PITCH[step > 0 ? 0 : step < 0 ? 1 : 2];
		const n = Math.abs(step);
		return {
			passage: sound([tone(first, 1), silence(0.2), tone(first + step, 1)]),
			options: PITCH,
			right,
			why: n
				? bi(`The second sound is ${n} semitone${n === 1 ? '' : 's'} ${step > 0 ? 'higher' : 'lower'}.`, `Другий звук ${step > 0 ? 'вищий' : 'нижчий'}, різниця: ${semitonesUa(n)}.`)
				: bi('Both sounds have the same pitch.', 'Обидва звуки мають однакову висоту.'),
		};
	}),
	listen('rhythm', 17, 2, bi('Four clicks count the beats, then the rhythm begins. A click is a quarter note. Which rhythm is played?', 'Чотири клацання відлічують долі, далі починається ритм. Одне клацання дорівнює чвертці. Який ритм прозвучав?'), (rng) => {
		const [right, ...others] = rng.shuffle(RHYTHMS);
		const names = [right, ...others.slice(0, 3)].map(rhythmName);
		return {
			passage: sound(
				[...Array(8)].map((_, i) => click(i % 4 === 0, BEAT)),
				[silence(4 * BEAT), ...right.map((beats) => tone(67, beats * BEAT))],
			),
			options: rng.shuffle(names),
			right: names[0],
			why: bi(`The bar has these notes: ${names[0].en}.`, `У такті прозвучали: ${names[0].ua}.`),
		};
	}),
	listen('metre', 20, 1, bi('Only the first beat of every bar is loud. How many beats does a bar have?', 'Голосно звучить лише перша доля кожного такту. Скільки долей у такті?'), (rng) => {
		const beats = rng.int(2, 4);
		return {
			passage: sound([...Array(beats * 4)].map((_, i) => click(i % beats === 0, BEAT))),
			options: BEATS,
			right: BEATS[beats - 2],
			why: bi(`From one loud beat to the next there are ${beats} beats.`, `Від однієї сильної долі до наступної ${beats} долі.`),
		};
	}),
	listen('mode', 33, 1, bi('A scale and its main triad are played. Is it major or minor?', 'Прозвучать гама та її головний тризвук. Це мажор чи мінор?'), (rng) => {
		const minor = rng.int(0, 1);
		const root = rng.int(55, 64);
		return {
			passage: sound([...broken(root, SCALES[minor].notes, 0.35), silence(0.2), tone(TRIADS[minor].notes.map((note) => root + note), 1.6)]),
			options: MODES,
			right: MODES[minor],
			why: minor
				? bi('The third degree is a minor third above the tonic: minor.', 'Від тоніки до III ступеня мала терція: це мінор.')
				: bi('The third degree is a major third above the tonic: major.', 'Від тоніки до III ступеня велика терція: це мажор.'),
		};
	}),
	listen('scale', 37, 3, bi('A scale goes up. Which scale is it?', 'Гама звучить угору. Яка це гама?'), (rng) =>
		among(rng, SCALES, (root, notes) => sound(broken(root, notes, 0.45))),
	),
	listen('interval-wide', 49, 1, bi('Two notes are played one after the other, then together. Which interval is it?', 'Два звуки прозвучать по черзі, а потім разом. Який це інтервал?'), (rng) =>
		among(rng, WIDE, brokenAndTogether),
	),
	listen('interval', 49, 3, bi('An interval is played. Name it.', 'Прозвучить інтервал. Назвіть його.'), (rng) =>
		among(rng, INTERVALS, brokenAndTogether),
	),
	listen('consonance', 53, 2, bi('Two notes sound together. Is it a consonance or a dissonance?', 'Два звуки прозвучать разом. Це консонанс чи дисонанс?'), (rng) => {
		// no fourth: textbooks place it differently
		const { name, notes } = rng.pick(INTERVALS.filter((item) => item.notes[1] !== 5));
		const consonant = [3, 4, 7, 8, 9, 12].includes(notes[1]);
		const root = rng.int(55, 64);
		return {
			passage: sound([tone(notes.map((note) => root + note), 2.2)]),
			options: CONSONANCE,
			right: CONSONANCE[consonant ? 0 : 1],
			why: consonant
				? bi(`It is a ${name.en.toLowerCase()}. Thirds, sixths, perfect fifths and octaves are consonances.`, `Це ${name.ua.toLowerCase()}. Терції, сексти, чиста квінта й октава є консонансами.`)
				: bi(`It is a ${name.en.toLowerCase()}. Seconds and sevenths are dissonances.`, `Це ${name.ua.toLowerCase()}. Секунди й септими є дисонансами.`),
		};
	}),
	listen('triad', 63, 2, bi('A triad is played note by note, then together. Which triad is it?', 'Тризвук прозвучить по звуках, а потім разом. Який це тризвук?'), (rng) =>
		among(rng, TRIADS, brokenAndTogether),
	),
	listen('turn', 68, 3, bi('The first chord is the tonic. Which progression is played?', 'Перший акорд: тоніка. Яка послідовність акордів прозвучала?'), (rng) => {
		const root = rng.int(57, 63);
		const { name, chords, why } = rng.pick(TURNS);
		return {
			passage: sound(chords.map((notes) => tone(notes.map((note) => root + note), 1.1))),
			options: TURNS.map((turn) => turn.name),
			right: name,
			why,
		};
	}),
	listen('seventh', 72, 2, bi('A chord is played note by note, then together. Which chord is it?', 'Акорд прозвучить по звуках, а потім разом. Який це акорд?'), (rng) =>
		among(rng, [...TRIADS.slice(0, 3), SEVENTH], brokenAndTogether),
	),
];

export const LISTENING_BANK = createBank(LISTENING_TEMPLATES);
