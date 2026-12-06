import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (totalElements() > 0) {
      <div class="at-table-footer">
        <div class="at-table-info at-tabular">
          <span>
            Mostrando <strong>{{ startItem() }}</strong> a <strong>{{ endItem() }}</strong> de
            <strong>{{ totalElements() }}</strong> registros
          </span>
          <select class="at-size-select" [value]="size()" (change)="onSizeSelect($event)" aria-label="Registros por página">
            <option [value]="5">5 / pág.</option>
            <option [value]="10">10 / pág.</option>
            <option [value]="20">20 / pág.</option>
            <option [value]="50">50 / pág.</option>
          </select>
        </div>

        @if (totalPages() > 0) {
          <nav class="at-pagination" aria-label="Paginação">
            <button type="button" class="at-page-btn" [disabled]="page() <= 0" (click)="pageChange.emit(page() - 1)" aria-label="Página anterior">&lsaquo;</button>
            @for (p of pages(); track p) {
              <button type="button" class="at-page-btn" [class.is-active]="p === page()" (click)="pageChange.emit(p)">
                {{ p + 1 }}
              </button>
            }
            <button type="button" class="at-page-btn" [disabled]="page() >= totalPages() - 1" (click)="pageChange.emit(page() + 1)" aria-label="Próxima página">&rsaquo;</button>
          </nav>
        }
      </div>
    }
  `
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly totalElements = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly currentCount = input.required<number>();

  readonly pageChange = output<number>();
  readonly sizeChange = output<number>();

  readonly startItem = computed(() => this.totalElements() === 0 ? 0 : this.page() * this.size() + 1);
  readonly endItem = computed(() => this.page() * this.size() + this.currentCount());
  readonly pages = computed(() => Array.from({ length: this.totalPages() }, (_, i) => i));

  onSizeSelect(event: Event): void {
    const val = Number((event.target as HTMLSelectElement).value);
    if (!Number.isNaN(val) && val > 0) {
      this.sizeChange.emit(val);
    }
  }
}
