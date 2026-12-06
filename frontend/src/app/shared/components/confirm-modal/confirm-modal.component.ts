import { Component, inject } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-modal',
  standalone: true,
  template: `
    @if (confirmService.state(); as s) {
      <div class="at-modal-backdrop" (click)="confirmService.respond(false)">
        <div class="at-modal" style="max-width: 440px" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">{{ s.title }}</h3>
            <button type="button" class="at-modal-close" (click)="confirmService.respond(false)" aria-label="Fechar">&times;</button>
          </div>
          <div class="at-modal-body" style="display:flex;align-items:flex-start;gap:14px">
            <span class="at-confirm-icon" [class.at-confirm-icon--danger]="s.danger" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </span>
            <p style="margin:0;color:var(--ink-700);line-height:1.5;font-size:0.93rem">{{ s.message }}</p>
          </div>
          <div class="at-modal-footer">
            <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="confirmService.respond(false)">Cancelar</button>
            <button type="button" class="at-btn at-btn--sm" [class]="s.danger ? 'at-btn at-btn--danger at-btn--sm' : 'at-btn at-btn--primary at-btn--sm'" (click)="confirmService.respond(true)">
              {{ s.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmModalComponent {
  readonly confirmService = inject(ConfirmService);
}
