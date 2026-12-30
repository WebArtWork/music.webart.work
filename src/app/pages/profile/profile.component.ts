import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PreferencesComponent } from '../../components/preferences/preferences.component';
import { AuthService } from '../../feature/auth/auth.service';
import { I18nService } from '../../feature/i18n/i18n.service';
import { TPipe } from '../../feature/i18n/t.pipe';
import { THEORY_INDEX as THEORIES } from '../../feature/theory/theory.catalog';
import { TheoryProgressService } from '../../feature/theory/theory-progress.service';

@Component({
	imports: [PreferencesComponent, RouterLink, TPipe],
	templateUrl: './profile.component.html',
})
export class ProfileComponent {
	private readonly _auth = inject(AuthService);
	private readonly _router = inject(Router);
	private readonly _i18n = inject(I18nService);
	private readonly _injector = inject(Injector);
	private readonly _cancelButton = viewChild<ElementRef<HTMLElement>>('cancelButton');
	private readonly _deleteButton = viewChild<ElementRef<HTMLElement>>('deleteButton');

	protected readonly user = this._auth.user;
	private readonly _progress = inject(TheoryProgressService);
	protected readonly total = THEORIES.length;
	protected readonly studiedCount = computed(
		() => THEORIES.filter((theory) => this._progress.isStudied(theory.slug)).length,
	);
	protected readonly signingOut = signal(false);
	protected readonly confirmingDelete = signal(false);
	protected readonly deleting = signal(false);
	protected readonly deleteError = signal<string | null>(null);
	protected readonly name = computed(
		() => this.user()?.displayName || this.user()?.email || this._i18n.t('Reader'),
	);
	protected readonly initial = computed(() => this.name().trim().charAt(0).toUpperCase());

	protected async signOut() {
		this.signingOut.set(true);
		try {
			await this._auth.signOut();
			await this._router.navigateByUrl('/');
		} finally {
			this.signingOut.set(false);
		}
	}

	/** Opens or closes the question; the button that was pressed disappears, so the focus moves to the next one. */
	protected confirmDelete(open: boolean) {
		this.confirmingDelete.set(open);
		afterNextRender(() => (open ? this._cancelButton() : this._deleteButton())?.nativeElement.focus(), {
			injector: this._injector,
		});
	}

	protected async deleteAccount() {
		this.deleting.set(true);
		this.deleteError.set(null);
		try {
			await this._auth.deleteAccount();
			// a full reload, so no progress from the deleted account stays in memory
			window.location.assign('/');
		} catch (error) {
			console.error('Could not delete the account.', error);
			const closed = (error as { code?: string }).code === 'auth/popup-closed-by-user';
			this.deleteError.set(
				closed
					? 'Sign-in was cancelled, so nothing was deleted.'
					: 'Could not delete your account. Check your connection and try again.',
			);
			this.deleting.set(false);
		}
	}
}
