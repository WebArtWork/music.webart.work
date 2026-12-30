/**
 * A sound that a listening task plays, written as text so that it fits into `Problem.passage`:
 * `sound:<voice>|<voice>`. Voices start together. A voice is a list of `<what>:<seconds>`, where `what` is one MIDI
 * number (60 is middle C), several joined with `+` (a chord), `x` (a click), `X` (a loud click) or `-` (silence).
 */
const PREFIX = 'sound:';

export interface SoundEvent {
	/** Seconds from the start. */
	at: number;
	length: number;
	notes: number[];
	/** A click instead of notes: its loudness, 0 to 1. */
	click?: number;
}

export const tone = (notes: number | number[], seconds: number) => `${[notes].flat().join('+')}:${seconds}`;
export const click = (loud: boolean, seconds: number) => `${loud ? 'X' : 'x'}:${seconds}`;
export const silence = (seconds: number) => `-:${seconds}`;
export const sound = (...voices: string[][]) => PREFIX + voices.map((voice) => voice.join(' ')).join('|');

export const isSound = (text: string | undefined): text is string => !!text?.startsWith(PREFIX);

export function parseSound(text: string): SoundEvent[] {
	const events: SoundEvent[] = [];
	for (const voice of text.slice(PREFIX.length).split('|')) {
		let at = 0;
		for (const item of voice.split(' ')) {
			const [what, seconds] = item.split(':');
			const length = Number(seconds);
			if (what === 'x' || what === 'X') events.push({ at, length, notes: [], click: what === 'X' ? 1 : 0.35 });
			else if (what !== '-') events.push({ at, length, notes: what.split('+').map(Number) });
			at += length;
		}
	}
	return events;
}
