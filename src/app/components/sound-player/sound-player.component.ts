import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { TPipe } from '../../feature/i18n/t.pipe';
import { parseSound } from '../../feature/practice/sound';

/** One for the whole app: a browser allows only a few. Made on the first press, when sound is allowed. */
let context: AudioContext | undefined;

/** Plays the sound of a listening task (see `sound.ts`). Everything is made in the browser, there are no recordings. */
@Component({
	selector: 'app-sound-player',
	imports: [IconComponent, TPipe],
	template: `
		<div class="flex flex-wrap items-center gap-3 rounded-lg bg-soft p-4">
			<button class="ds-btn ds-btn-outline min-h-11" type="button" (click)="playing() ? stop() : play()">
				<app-icon [name]="playing() ? 'stop' : 'sound'" />
				{{ (playing() ? 'Stop' : heard() ? 'Listen again' : 'Listen') | t }}
			</button>
			@if (failed()) {
				<p class="m-0 text-sm" role="alert">{{ 'This browser cannot play the sound.' | t }}</p>
			} @else {
				<p class="m-0 text-sm text-mute">{{ 'Turn the sound on. You can listen as many times as you like.' | t }}</p>
			}
		</div>
	`,
})
export class SoundPlayerComponent {
	readonly sound = input.required<string>();
	protected readonly playing = signal(false);
	protected readonly heard = signal(false);
	protected readonly failed = signal(false);
	private _output?: GainNode;
	private _timer?: ReturnType<typeof setTimeout>;
	/** Goes up with every start and stop, so that an older start knows it is over. */
	private _attempt = 0;

	constructor() {
		// another problem: its sound has not been heard yet
		effect(() => {
			this.sound();
			this.stop();
			this.heard.set(false);
		});
		inject(DestroyRef).onDestroy(() => this.stop());
	}

	protected async play() {
		const text = this.sound();
		this.stop();
		const attempt = this._attempt;
		this.playing.set(true);
		try {
			context ??= new AudioContext();
			await context.resume();
		} catch {
			if (attempt !== this._attempt) return;
			this.playing.set(false);
			this.failed.set(true);
			return;
		}
		// stopped, or another problem, while the browser was starting the sound
		if (attempt !== this._attempt) return;
		this.failed.set(false);
		const output = context.createGain();
		output.gain.value = 0.5;
		output.connect(context.destination);
		this._output = output;
		const start = context.currentTime + 0.05;
		const events = parseSound(text);
		for (const { at, length, notes, click } of events) {
			if (click) this._click(context, output, start + at, click);
			for (const note of notes) this._note(context, output, note, start + at, length, 1 / Math.sqrt(notes.length));
		}
		this.heard.set(true);
		const end = Math.max(...events.map(({ at, length }) => at + length));
		this._timer = setTimeout(() => this.stop(), (end + 0.3) * 1000);
	}

	protected stop() {
		this._attempt++;
		clearTimeout(this._timer);
		this._output?.disconnect();
		this._output = undefined;
		this.playing.set(false);
	}

	/** A soft, piano-like tone: a few harmonics that fade away. */
	private _note(audio: AudioContext, output: AudioNode, midi: number, at: number, length: number, loudness: number) {
		const envelope = audio.createGain();
		envelope.gain.setValueAtTime(0, at);
		envelope.gain.linearRampToValueAtTime(0.45 * loudness, at + 0.012);
		envelope.gain.exponentialRampToValueAtTime(0.12 * loudness, at + length * 0.9);
		envelope.gain.linearRampToValueAtTime(0, at + length);
		envelope.connect(output);
		[1, 0.4, 0.18, 0.08].forEach((share, index) => {
			const oscillator = audio.createOscillator();
			const gain = audio.createGain();
			oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12) * (index + 1);
			gain.gain.value = share;
			oscillator.connect(gain).connect(envelope);
			oscillator.start(at);
			oscillator.stop(at + length);
		});
	}

	private _click(audio: AudioContext, output: AudioNode, at: number, loudness: number) {
		const oscillator = audio.createOscillator();
		const envelope = audio.createGain();
		oscillator.frequency.value = loudness === 1 ? 1500 : 1000;
		envelope.gain.setValueAtTime(0.5 * loudness, at);
		envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.05);
		oscillator.connect(envelope).connect(output);
		oscillator.start(at);
		oscillator.stop(at + 0.06);
	}
}
