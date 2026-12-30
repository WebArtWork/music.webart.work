// Checks every question with its options in several orders, and thousands of problems made by code. Run: npm run check:practice
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkQuestions, checkRounds, checkTemplates } from '@wawjs/edu-practice/testing';
import { build } from 'esbuild';

/** How many questions every theory needs. */
const PER_THEORY = 8;
/** How many sounds are made from every listening task. */
const SOUNDS = 400;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const dir = await mkdtemp(path.join(root, 'node_modules/.check-practice-'));
const outfile = path.join(dir, 'templates.mjs');
try {
	await build({
		entryPoints: [path.join(root, 'src/app/feature/practice/practice.templates.ts')],
		outfile,
		bundle: true,
		format: 'esm',
		platform: 'node',
		logLevel: 'error',
	});
	const { GENERATED, TEMPLATES } = await import(pathToFileURL(outfile).href);
	const { questions } = checkQuestions(await json('src/data/practice/questions.json'), {
		theories: (await json('src/data/theory/theories-index.json')).map(({ n }) => n),
		perTheory: PER_THEORY,
	});
	const sounds = await checkListening();
	const { problems } = GENERATED.length ? checkTemplates(GENERATED) : { problems: 0 };
	const { rounds } = checkRounds(TEMPLATES);
	console.log(`Checked ${questions} questions, ${problems} generated problems, ${sounds} sounds and ${rounds} races.`);
} finally {
	await rm(dir, { recursive: true, force: true });
}

/** Works the right option out again from the notes that are played, without looking at how the task made them. */
async function checkListening() {
	const file = path.join(dir, 'listening.mjs');
	await build({
		stdin: {
			contents: "export * from './listening.templates'; export { parseSound } from './sound';",
			resolveDir: path.join(root, 'src/app/feature/practice'),
			loader: 'ts',
		},
		outfile: file,
		bundle: true,
		format: 'esm',
		platform: 'node',
		logLevel: 'error',
	});
	const { LISTENING_BANK, LISTENING_TEMPLATES, parseSound } = await import(pathToFileURL(file).href);
	const theories = new Set((await json('src/data/theory/theories-index.json')).map(({ n }) => n));
	const intervals = ['', 'Minor second', 'Major second', 'Minor third', 'Major third', 'Perfect fourth', '', 'Perfect fifth', 'Minor sixth', 'Major sixth', 'Minor seventh', 'Major seventh', 'Perfect octave'];
	const chords = { '0,4,7': 'Major triad', '0,3,7': 'Minor triad', '0,3,6': 'Diminished triad', '0,4,8': 'Augmented triad', '0,4,7,10': 'Dominant seventh chord' };
	const scales = { '2,2,1,2,2,2,1': 'Major scale', '2,1,2,2,1,2,2': 'Natural minor scale', '2,1,2,2,1,3,1': 'Harmonic minor scale', '2,1,2,2,2,2,1': 'Melodic minor scale' };
	const lengths = { 4: 'whole', 3: 'dotted half', 2: 'half', 1.5: 'dotted quarter', 1: 'quarter', 0.5: 'eighth' };
	const above = (notes) => notes.map((note) => note - notes[0]);
	const steps = (notes) => notes.slice(1).map((note, i) => note - notes[i]).join();
	const chord = (events) => chords[above(events.at(-1).notes).join()];
	const intervalOf = (events) => intervals[events.at(-1).notes[1] - events.at(-1).notes[0]];
	const heard = {
		pitch: ([a, b]) => ['Lower', 'At the same pitch', 'Higher'][Math.sign(b.notes[0] - a.notes[0]) + 1],
		rhythm: (events) => events.filter(({ click }) => !click).map(({ length }) => lengths[Math.round((length / 0.6) * 100) / 100]).join(', '),
		metre: (events) => `${events.findIndex(({ click }, i) => i > 0 && click === 1)} beats`,
		mode: (events) => (events[2].notes[0] - events[0].notes[0] === 4 ? 'Major' : 'Minor'),
		scale: (events) => scales[steps(events.map(({ notes }) => notes[0]))],
		'interval-wide': intervalOf,
		interval: intervalOf,
		consonance: ([{ notes }]) => (/third|sixth|fifth|octave/.test(intervals[notes[1] - notes[0]]) ? 'Consonance' : 'Dissonance'),
		triad: chord,
		seventh: chord,
		turn: (events) => events.map(({ notes }) => ({ 0: 'T', 5: 'S', 7: 'D' })[notes[0] - events[0].notes[0]]).join(', '),
	};
	for (const { id, theory } of LISTENING_TEMPLATES) {
		if (!theories.has(theory)) throw new Error(`${id}: no theory ${theory}`);
		for (let seed = 1; seed <= SOUNDS; seed++) {
			const problem = LISTENING_BANK.build(`${id}:${seed * 7919}`);
			const options = problem.options.map(({ en }) => en);
			const expected = heard[id.replace('listen-', '')](parseSound(problem.passage));
			if (options[problem.answer] !== expected) throw new Error(`${problem.id}: plays "${expected}", answer "${options[problem.answer]}"`);
			for (const lang of ['en', 'ua'])
				if (new Set(problem.options.map((option) => option[lang])).size !== options.length) throw new Error(`${problem.id}: two equal options`);
			if (/undefined|NaN|\u2014/.test(JSON.stringify(problem))) throw new Error(`${problem.id}: broken text`);
		}
	}
	return LISTENING_TEMPLATES.length * SOUNDS;
}
