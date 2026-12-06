import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { CursoService } from '../../core/services/curso.service';
import { ToastService } from '../../core/services/toast.service';
import { notifyApiError } from '../../core/utils/error-helper';
import { Curso, CursoResumo, FormatoCurso, PageResponse } from '../../core/models/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-cursos',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, DatePipe, RouterLink, PaginationComponent],
  template: `
    <div class="at-page-header">
      <div class="at-page-title-group">
        <span class="at-page-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
        </span>
        <div>
          <h1 class="at-page-title">Cursos</h1>
          <p class="at-page-subtitle">Gerencie os cursos cadastrados no sistema</p>
        </div>
      </div>

      @if (auth.isAdmin()) {
        <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">+ Novo Curso</button>
      }
    </div>

    <!-- Summary Cards (matching AvaliaTech mockup) -->
    <section class="at-summary-grid">
      <div class="at-summary-card at-summary-card--blue">
        <span class="at-summary-icon at-summary-icon--blue">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().total }}</div>
          <div class="at-summary-label">Total de Cursos</div>
        </div>
      </div>

      <div class="at-summary-card at-summary-card--green">
        <span class="at-summary-icon at-summary-icon--green">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().ativos }}</div>
          <div class="at-summary-label">Cursos Ativos</div>
        </div>
      </div>

      <div class="at-summary-card at-summary-card--red">
        <span class="at-summary-icon at-summary-icon--red">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().inativos }}</div>
          <div class="at-summary-label">Cursos Inativos</div>
        </div>
      </div>
    </section>

    <!-- Filters -->
    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label">Buscar curso</label>
          <div class="at-input-wrap">
            <svg class="at-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="search" [(ngModel)]="filtroQ" name="q" class="at-input at-input--with-icon" placeholder="Digite o nome do curso...">
          </div>
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label">Status</label>
          <select [(ngModel)]="filtroAtivo" name="ativo" class="at-select">
            <option value="">Todos os status</option>
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label">Formato</label>
          <select [(ngModel)]="filtroFormato" name="formato" class="at-select">
            <option value="">Todos os formatos</option>
            <option value="PRESENCIAL">Presencial</option>
            <option value="EAD">EAD</option>
            <option value="SEMI_PRESENCIAL">Semi-presencial</option>
          </select>
        </div>

        <div class="at-filter-actions">
          <button type="submit" class="at-btn at-btn--primary">Buscar</button>
          <button type="button" class="at-btn at-btn--outline" (click)="limpar()">Limpar</button>
        </div>
      </form>
    </section>

    <!-- Table -->
    <section class="at-card at-table-card">
      <div class="at-table-wrap">
        <table class="at-table">
          <thead>
            <tr>
              <th style="width:70px">ID</th>
              <th>Nome do Curso</th>
              <th>Descrição</th>
              <th style="width:145px">Formato</th>
              <th style="width:120px">Status</th>
              <th class="text-end" style="width:140px">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="6" class="at-empty-state">Carregando cursos...</td></tr>
            } @else {
              @for (curso of pagina().content; track curso.id) {
                <tr>
                  <td class="at-tabular">{{ curso.id }}</td>
                  <td class="at-cell-primary">{{ curso.nome }}</td>
                  <td>{{ curso.descricao || 'Sem descrição' }}</td>
                  <td><span class="at-badge at-badge--blue">{{ formatLabel(curso.formato) }}</span></td>
                  <td>
                    <span class="at-badge" [class]="curso.ativo ? 'at-badge at-badge--green' : 'at-badge at-badge--slate'">
                      {{ curso.ativo ? 'Ativo' : 'Inativo' }}
                    </span>
                  </td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <button type="button" class="at-action-btn at-action-btn--view" title="Ver detalhes" (click)="detalhe.set(curso)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      @if (auth.isAdmin()) {
                        <button type="button" class="at-action-btn at-action-btn--edit" title="Editar" (click)="abrirEditar(curso)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button type="button" class="at-action-btn at-action-btn--delete" title="Excluir" (click)="excluir(curso)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6">
                    <div class="at-empty-state">
                      <div class="at-empty-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
                      </div>
                      <h3 class="at-empty-title">Nenhum curso encontrado</h3>
                      <p class="at-empty-desc">Cadastre o primeiro curso para organizar disciplinas, questões e avaliações.</p>
                      @if (auth.isAdmin()) {
                        <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="abrirNovo()">+ Novo Curso</button>
                      }
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <app-pagination
        [page]="pagina().page"
        [size]="pagina().size"
        [totalElements]="pagina().totalElements"
        [totalPages]="pagina().totalPages"
        [currentCount]="pagina().content.length"
        (pageChange)="mudarPagina($event)"
        (sizeChange)="mudarTamanho($event)"
      />
    </section>

    <!-- Create/Edit Modal -->
    @if (modalAberto()) {
      <div class="at-modal-backdrop" (click)="modalAberto.set(false)">
        <div class="at-modal" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">{{ editId() ? 'Editar Curso' : 'Novo Curso' }}</h3>
            <button type="button" class="at-modal-close" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-group">
                <label class="at-form-label">Nome do Curso *</label>
                <input type="text" formControlName="nome" class="at-input" placeholder="Ex.: Engenharia de Software">
                @if (form.controls.nome.touched && form.controls.nome.invalid) {
                  <span class="at-field-error">Informe um nome com 2 a 120 caracteres.</span>
                }
              </div>

              <div class="at-form-group">
                <label class="at-form-label">Descrição</label>
                <textarea formControlName="descricao" rows="3" class="at-textarea" placeholder="Descrição do curso..."></textarea>
              </div>

              <div class="at-form-grid">
                <div>
                  <label class="at-form-label">Formato *</label>
                  <select formControlName="formato" class="at-select">
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="EAD">EAD</option>
                    <option value="SEMI_PRESENCIAL">Semi-presencial</option>
                  </select>
                </div>
                <div>
                  <label class="at-form-label">Status *</label>
                  <select formControlName="ativo" class="at-select">
                    <option [ngValue]="true">Ativo</option>
                    <option [ngValue]="false">Inativo</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="modalAberto.set(false)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando()">
                {{ salvando() ? 'Salvando...' : 'Salvar Curso' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Details Modal -->
    @if (detalhe(); as c) {
      <div class="at-modal-backdrop" (click)="detalhe.set(null)">
        <div class="at-modal" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">Detalhes do Curso</h3>
            <button type="button" class="at-modal-close" (click)="detalhe.set(null)">&times;</button>
          </div>
          <div class="at-modal-body">
            <dl class="at-detail-list">
              <div class="at-detail-item"><dt>ID</dt><dd class="at-tabular">#{{ c.id }}</dd></div>
              <div class="at-detail-item"><dt>Nome</dt><dd>{{ c.nome }}</dd></div>
              <div class="at-detail-item"><dt>Descrição</dt><dd>{{ c.descricao || 'Sem descrição cadastrada.' }}</dd></div>
              <div class="at-detail-item"><dt>Formato</dt><dd>{{ formatLabel(c.formato) }}</dd></div>
              <div class="at-detail-item"><dt>Status</dt><dd>{{ c.ativo ? 'Ativo' : 'Inativo' }}</dd></div>
              <div class="at-detail-item"><dt>Disciplinas vinculadas</dt><dd class="at-tabular">{{ c.totalDisciplinas }}</dd></div>
              <div class="at-detail-item"><dt>Cadastrado em</dt><dd class="at-tabular">{{ c.criadoEm | date:'dd/MM/yyyy HH:mm' }}</dd></div>
            </dl>
          </div>
          <div class="at-modal-footer">
            <a routerLink="/disciplinas" [queryParams]="{ cursoId: c.id }" class="at-btn at-btn--outline at-btn--sm" (click)="detalhe.set(null)">Ver Disciplinas</a>
            <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="detalhe.set(null)">Fechar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class CursosComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(CursoService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly salvando = signal(false);
  readonly modalAberto = signal(false);
  readonly editId = signal<number | null>(null);
  readonly detalhe = signal<Curso | null>(null);
  readonly resumo = signal<CursoResumo>({ total: 0, ativos: 0, inativos: 0 });
  readonly pagina = signal<PageResponse<Curso>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  filtroQ = '';
  filtroAtivo = '';
  filtroFormato = '';
  page = 0;
  size = 10;

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    descricao: ['', [Validators.maxLength(500)]],
    formato: ['PRESENCIAL' as FormatoCurso, [Validators.required]],
    ativo: [true, [Validators.required]]
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const q = params.get('q');
      if (q !== null) this.filtroQ = q;
      if (params.get('novo') === 'true' && this.auth.isAdmin()) {
        this.abrirNovo();
      }
      this.carregar();
    });
  }

  carregar(): void {
    this.loading.set(true);
    this.service.resumo().subscribe({ next: r => this.resumo.set(r) });
    this.service.listar({ q: this.filtroQ, ativo: this.filtroAtivo, formato: this.filtroFormato, page: this.page, size: this.size }).subscribe({
      next: res => {
        this.pagina.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  buscar(): void {
    this.page = 0;
    this.carregar();
  }

  limpar(): void {
    this.filtroQ = '';
    this.filtroAtivo = '';
    this.filtroFormato = '';
    this.page = 0;
    this.carregar();
  }

  mudarPagina(p: number): void {
    this.page = p;
    this.carregar();
  }

  mudarTamanho(s: number): void {
    this.size = s;
    this.page = 0;
    this.carregar();
  }

  abrirNovo(): void {
    this.editId.set(null);
    this.form.reset({ nome: '', descricao: '', formato: 'PRESENCIAL', ativo: true });
    this.modalAberto.set(true);
  }

  abrirEditar(c: Curso): void {
    this.editId.set(c.id);
    this.form.reset({ nome: c.nome, descricao: c.descricao || '', formato: c.formato, ativo: c.ativo });
    this.modalAberto.set(true);
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    const payload = this.form.getRawValue();
    const id = this.editId();
    const req$ = id ? this.service.atualizar(id, payload) : this.service.criar(payload);
    req$.subscribe({
      next: () => {
        this.salvando.set(false);
        this.modalAberto.set(false);
        this.toast.success(id ? 'Curso atualizado com sucesso!' : 'Curso criado com sucesso!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao salvar curso.');
      }
    });
  }

  async excluir(c: Curso): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir curso',
      message: `Deseja realmente excluir o curso "${c.nome}"? Esta ação não poderá ser desfeita.`,
      confirmLabel: 'Excluir'
    });
    if (!ok) return;
    this.service.excluir(c.id).subscribe({
      next: () => {
        if (this.pagina().content.length === 1 && this.page > 0) this.page--;
        this.toast.success('Curso excluído com sucesso!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Não foi possível excluir o curso.')
    });
  }

  formatLabel(f: FormatoCurso): string {
    if (f === 'PRESENCIAL') return 'Presencial';
    if (f === 'EAD') return 'EAD';
    return 'Semi-presencial';
  }
}
