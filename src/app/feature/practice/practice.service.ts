import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, computed, DestroyRef, inject, PLATFORM_ID, Service, signal } from '@angular/core';
import { currentStreak, dueMistakes, emptyProgress, Problem, Progress, rankOf, recordAnswer, Verdict } from '@wawjs/edu-practice';
import { LISTENING, LISTENING_BANK } from './listening.templates';
import { BANK } from './practice.bank';
import { RANKS } from './practice.const';

const STORAGE_KEY = 'music_progress';

/** Saved progress over the defaults. A field of another shape (a damaged save) keeps its default. */
function restore(saved: unknown): Progress {
	const defaults = emptyProgress();
	if (!saved || typeof saved !== 'object') return defaults;
	const shape = (value: unknown) => (Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value);
	const kept = Object.entries(saved).filter(([key, value]) => {
		const fallback = (defaults as unknown as Record<string, unknown>)[key];
		// a default of null or a missing one says nothing about the shape
		return fallback === null || fallback === undefined || shape(value) === shape(fallback);
	});
	const progress: Progress = { ...defaults, ...Object.fromEntries(kept) };
	const isCount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
	return {
		...progress,
		mistakes: progress.mistakes.filter(
			(item) => typeof item?.id === 'string' && isCount(item.step) && isCount(item.due),
		),
		topics: Object.fromEntries(
			Object.entries(progress.topics).filter(([, stat]) => isCount(stat?.answered) && isCount(stat?.correct)),
		),
	};
}

/** The learner's rating, xp, streak and missed problems, kept in the browser. */
@Service()
export class PracticeService {
	private readonly _isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
	/** Empty until the first render, like on the prerendered page: otherwise hydration would not match. */
	private readonly _state = signal<Progress>(emptyProgress());

	readonly rating = computed(() => this._state().rating);
	readonly answered = computed(() => this._state().answered);
	readonly xp = computed(() => this._state().xp);
	/** Follows the rating: it goes up with solved problems and down with missed ones. */
	readonly rank = computed(() => rankOf(RANKS, this._state().rating));
	readonly topics = computed(() => this._state().topics);
	readonly mistakes = computed(() => this._state().mistakes);
	/** The last save failed, so what is stored is older than what is on screen. */
	private _unsaved = false;

	constructor() {
		const destroyRef = inject(DestroyRef);
		afterNextRender(() => {
			this._state.set(this._load() ?? emptyProgress());
			// an answer given in another tab
			const onStorage = (event: StorageEvent) => {
				if (event.key === STORAGE_KEY || event.key === null) this._state.set(this._load() ?? emptyProgress());
			};
			window.addEventListener('storage', onStorage);
			destroyRef.onDestroy(() => window.removeEventListener('storage', onStorage));
		});
	}

	// the streak and the due mistakes also change with time, so they are not computed signals
	streak(): number {
		return currentStreak(this._state());
	}

	/** How many missed problems are due to be asked again now. */
	dueCount(): number {
		return this._due().length;
	}

	/** Rebuilds a problem from its id (`template:seed`); null for an id of a template that no longer exists. */
	build(id: string): Problem | null {
		return BANK.build(id) ?? LISTENING_BANK.build(id);
	}

	/**
	 * The next problem: from one topic (a group id), from the whole programme ('mixed'), by ear ('listening') or from the
	 * missed ones that are due ('review'). New problems are picked near the learner's rating.
	 */
	next(scope: string, avoid: string[] = []): Problem | null {
		if (scope === LISTENING) return LISTENING_BANK.pick(scope, this._state().rating, avoid);
		if (scope !== 'review') return BANK.pick(scope, this._state().rating, avoid);
		const due = this._due().find((item) => !avoid.includes(item.id));
		return due ? this.build(due.id) : null;
	}

	/** Records an answer: rating, xp, streak, topic totals and the missed-problem queue. */
	record(problem: Problem, verdict: Verdict, fromReview = false): void {
		if (verdict.unreadable) return;
		// from what is saved now, so that answers of another tab stay
		const saved = this._unsaved ? null : this._load();
		const state = recordAnswer(saved ?? this._state(), problem, verdict, { review: fromReview });
		this._state.set(state);
		this._save(state);
	}

	/** Leaves out mistakes whose question is gone from the app. */
	private _due() {
		return dueMistakes(this._state()).filter((item) => this.build(item.id));
	}

	/** `null` when nothing is saved or it cannot be read. */
	private _load(): Progress | null {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			return raw ? restore(JSON.parse(raw)) : null;
		} catch {
			return null;
		}
	}

	private _save(state: Progress): void {
		if (!this._isBrowser) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
			this._unsaved = false;
		} catch {
			this._unsaved = true;
			// storage full or blocked: progress lasts for this visit only
		}
	}
}
