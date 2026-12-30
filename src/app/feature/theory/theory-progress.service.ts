import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, DestroyRef, inject, PLATFORM_ID, Service, signal } from '@angular/core';

const STORAGE_KEY = 'music_theory';

/** Which theories the reader marked as studied, by slug, kept in the browser. */
@Service()
export class TheoryProgressService {
	private readonly _isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
	/** Empty until the first render, like on the prerendered page: otherwise hydration would not match. */
	readonly studied = signal<Record<string, boolean>>({});

	/** The last save failed, so what is stored is older than what is on screen. */
	private _unsaved = false;

	constructor() {
		const destroyRef = inject(DestroyRef);
		afterNextRender(() => {
			this.studied.set(this._load() ?? {});
			// a mark made in another tab
			const onStorage = (event: StorageEvent) => {
				if (event.key === STORAGE_KEY || event.key === null) this.studied.set(this._load() ?? {});
			};
			window.addEventListener('storage', onStorage);
			destroyRef.onDestroy(() => window.removeEventListener('storage', onStorage));
		});
	}

	isStudied(slug: string): boolean {
		return !!this.studied()[slug];
	}

	toggle(slug: string) {
		const mark = !this.studied()[slug];
		// from what is saved now, so that marks of another tab stay
		const saved = this._unsaved ? null : this._load();
		const next = { ...(saved ?? this.studied()) };
		if (mark) next[slug] = true;
		else delete next[slug];
		this.studied.set(next);
		if (!this._isBrowser) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
			this._unsaved = false;
		} catch {
			this._unsaved = true;
			// storage full or blocked: the mark lasts for this visit only
		}
	}

	/** `null` when nothing can be read. */
	private _load(): Record<string, boolean> | null {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			const saved: unknown = raw ? JSON.parse(raw) : null;
			if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
			return Object.fromEntries(Object.entries(saved).filter(([, value]) => value === true));
		} catch {
			return null;
		}
	}
}
