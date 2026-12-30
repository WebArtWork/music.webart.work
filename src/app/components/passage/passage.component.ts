import { Component, computed, input } from '@angular/core';
import { isSound } from '../../feature/practice/sound';
import { SoundPlayerComponent } from '../sound-player/sound-player.component';

/** What a question asks about: a text, paragraph by paragraph, or a sound. Shows nothing when the question has none. */
@Component({
	selector: 'app-passage',
	imports: [SoundPlayerComponent],
	template: `
		@if (sound(); as value) {
			<app-sound-player [sound]="value" />
		} @else if (paragraphs().length) {
			<div class="flex flex-col gap-3 rounded-lg bg-soft p-4">
				@for (paragraph of paragraphs(); track $index) {
					<p class="m-0 text-base leading-relaxed">{{ paragraph }}</p>
				}
			</div>
		}
	`,
})
export class PassageComponent {
	readonly text = input<string>();
	protected readonly sound = computed(() => {
		const text = this.text();
		return isSound(text) ? text : null;
	});
	protected readonly paragraphs = computed(() => this.text()?.split('\n') ?? []);
}
