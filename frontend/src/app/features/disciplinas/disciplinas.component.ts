import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { CursoService } from '../../core/services/curso.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { ToastService } from '../../core/services/toast.service';
import { notifyApiError } from '../../core/utils/error-helper';
import { Curso, Disciplina, DisciplinaResumo, PageResponse, TurnoDisciplina } from '../../core/models/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-disciplinas',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, PaginationComponent],
  template: `
    <div class="at-page-header">
      <div class="at-page-title-group">
        <span class="at-page-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
        </span>
        <div>
          <h1 class="at-page-title">Disciplinas</h1>
          <p class="at-page-subtitle">Visualize, filtre por curso e gerencie as disciplinas acadêmicas</p>
        </div>
      </div>

      @if (auth.isAdmin()) {
        <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">+ Nova Disciplina</button>
      }
    </div>

    <section class="at-summary-grid">
      <div class="at-summary-card at-summary-card--blue">
        <span class="at-summary-icon at-summary-icon--blue" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().total }}</div>
          <div class="at-summary-label">Total de Disciplinas</div>
        </div>
      </div>
      <div class="at-summary-card at-summary-card--purple">
        <span class="at-summary-icon at-summary-icon--purple" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().noturno }}</div>
          <div class="at-summary-label">Turno Noturno</div>
        </div>
      </div>
      <div class="at-summary-card at-summary-card--amber">
        <span class="at-summary-icon at-summary-icon--amber" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().vespertino + resumo().outrosTurnos }}</div>
          <div class="at-summary-label">Diurno / Vespertino</div>
        </div>
      </div>
    </section>

    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label">Buscar disciplina</label>
          <div class="at-input-wrap">
            <svg class="at-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="search" [(ngModel)]="filtroQ" name="q" class="at-input at-input--with-icon" placeholder="Digite o nome da disciplina...">
          </div>
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label">Curso</label>
          <select [(ngModel)]="filtroCursoId" name="cursoId" class="at-select">
            <option value="">Todos os cursos</option>
            @for (c of cursos(); track c.id) {
              <option [value]="c.id">{{ c.nome }}</option>
            }
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label">Turno</label>
          <select [(ngModel)]="filtroTurno" name="turno" class="at-select">
            <option value="">Todos os turnos</option>
            <option value="MATUTINO">Matutino</option>
            <option value="VESPERTINO">Vespertino</option>
            <option value="NOTURNO">Noturno</option>
            <option value="INTEGRAL">Integral</option>
          </select>
        </div>

        <div class="at-filter-actions">
          <button type="submit" class="at-btn at-btn--primary">Buscar</button>
          <button type="button" class="at-btn at-btn--outline" (click)="limpar()">Limpar</button>
        </div>
      </form>
    </section>

    <section class="at-card at-table-card">
      <div class="at-table-wrap">
        <table class="at-table">
          <thead>
            <tr>
              <th style="width:70px">ID</th>
              <th>Disciplina</th>
              <th>Cursos</th>
              <th style="width:130px">Carga Horária</th>
              <th style="width:135px">Turno</th>
              <th class="text-end" style="width:130px">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="6" class="at-empty-state">Carregando disciplinas...</td></tr>
            } @else {
              @for (d of pagina().content; track d.id) {
                <tr>
                  <td class="at-tabular">{{ d.id }}</td>
                  <td>
                    <span class="at-cell-primary">{{ d.nome }}</span>
                    @if (d.descricao) { <span class="at-cell-sub">{{ d.descricao }}</span> }
                  </td>
                  <td>
                    <div style="display:flex;flex-wrap:wrap;gap:6px">
                      @for (c of d.cursos; track c.id) {
                        <span class="at-chip">{{ c.nome }}</span>
                      } @empty {
                        <span>{{ d.cursoNome }}</span>
                      }
                    </div>
                  </td>
                  <td class="at-tabular">{{ d.cargaHoraria }}h</td>
                  <td>
                    <span class="at-badge" [class]="d.turno === 'NOTURNO' ? 'at-badge at-badge--purple' : 'at-badge at-badge--amber'">{{ d.turno }}</span>
                  </td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <button type="button" class="at-action-btn at-action-btn--view" title="Detalhes" (click)="detalhe.set(d)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      @if (auth.isAdmin()) {
                        <button type="button" class="at-action-btn at-action-btn--edit" title="Editar" (click)="abrirEditar(d)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button type="button" class="at-action-btn at-action-btn--delete" title="Excluir" (click)="excluir(d)">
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
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
                      </div>
                      <h3 class="at-empty-title">Nenhuma disciplina encontrada</h3>
                      <p class="at-empty-desc">Vincule disciplinas aos seus cursos para começar a montar o banco de questões.</p>
                      @if (auth.isAdmin()) {
                        <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="abrirNovo()">+ Nova Disciplina</button>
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

    @if (modalAberto()) {
      <div class="at-modal-backdrop" (click)="modalAberto.set(false)">
        <div class="at-modal" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">{{ editId() ? 'Editar Disciplina' : 'Nova Disciplina' }}</h3>
            <button type="button" class="at-modal-close" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-group">
                <label class="at-form-label">Cursos vinculados ({{ selectedCursos().length }}) *</label>
                <div class="at-chip-box">
                  @for (c of cursos(); track c.id) {
                    <label class="at-check-item">
                      <input type="checkbox" [checked]="selectedCursos().includes(c.id)" (change)="toggleCurso(c.id)">
                      <span>{{ c.nome }}@if (!c.ativo) { <small style="color:var(--ink-500)"> (Inativo)</small> }</span>
                    </label>
                  } @empty {
                    <span class="at-field-hint" style="margin:0">Nenhum curso cadastrado.</span>
                  }
                </div>
                @if (tentouSalvar() && selectedCursos().length === 0) {
                  <span class="at-field-error">Selecione pelo menos um curso vinculado.</span>
                } @else {
                  <span class="at-field-hint">Uma disciplina pode pertencer a mais de um curso (ex.: Sistemas de Informação, ADS, Engenharia).</span>
                }
              </div>
              <div class="at-form-group">
                <label class="at-form-label">Nome da Disciplina *</label>
                <input type="text" formControlName="nome" class="at-input" placeholder="Ex.: Estrutura de Dados">
                @if (form.controls.nome.touched && form.controls.nome.invalid) {
                  <span class="at-field-error">Informe um nome com 2 a 120 caracteres.</span>
                }
              </div>
              <div class="at-form-group">
                <label class="at-form-label">Descrição</label>
                <textarea formControlName="descricao" rows="2" class="at-textarea"></textarea>
              </div>
              <div class="at-form-grid">
                <div>
                  <label class="at-form-label">Carga Horária (h) *</label>
                  <input type="number" formControlName="cargaHoraria" class="at-input" min="1">
                </div>
                <div>
                  <label class="at-form-label">Turno *</label>
                  <select formControlName="turno" class="at-select">
                    <option value="MATUTINO">Matutino</option>
                    <option value="VESPERTINO">Vespertino</option>
                    <option value="NOTURNO">Noturno</option>
                    <option value="INTEGRAL">Integral</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="modalAberto.set(false)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando()">Salvar Disciplina</button>
            </div>
          </form>
        </div>
      </div>
    }

    @if (detalhe(); as d) {
      <div class="at-modal-backdrop" (click)="detalhe.set(null)">
        <div class="at-modal" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">Detalhes da Disciplina</h3>
            <button type="button" class="at-modal-close" (click)="detalhe.set(null)">&times;</button>
          </div>
          <div class="at-modal-body">
            <dl class="at-detail-list">
              <div class="at-detail-item"><dt>Nome</dt><dd>{{ d.nome }}</dd></div>
              <div class="at-detail-item">
                <dt>Cursos vinculados</dt>
                <dd>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
                    @for (c of d.cursos; track c.id) {
                      <span class="at-chip">{{ c.nome }}</span>
                    } @empty {
                      <span>{{ d.cursoNome }}</span>
                    }
                  </div>
                </dd>
              </div>
              <div class="at-detail-item"><dt>Carga Horária / Turno</dt><dd>{{ d.cargaHoraria }}h · {{ d.turno }}</dd></div>
              <div class="at-detail-item"><dt>Descrição</dt><dd>{{ d.descricao || 'Sem descrição' }}</dd></div>
            </dl>
          </div>
          <div class="at-modal-footer">
            <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="detalhe.set(null)">Fechar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class DisciplinasComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(DisciplinaService);
  private readonly cursoService = inject(CursoService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly salvando = signal(false);
  readonly tentouSalvar = signal(false);
  readonly modalAberto = signal(false);
  readonly editId = signal<number | null>(null);
  readonly detalhe = signal<Disciplina | null>(null);
  readonly cursos = signal<Curso[]>([]);
  readonly selectedCursos = signal<number[]>([]);
  readonly resumo = signal<DisciplinaResumo>({ total: 0, noturno: 0, vespertino: 0, outrosTurnos: 0 });
  readonly pagina = signal<PageResponse<Disciplina>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  filtroQ = '';
  filtroCursoId = '';
  filtroTurno = '';
  page = 0;
  size = 10;

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    descricao: ['', [Validators.maxLength(500)]],
    cargaHoraria: [80, [Validators.required, Validators.min(1)]],
    turno: ['NOTURNO' as TurnoDisciplina, [Validators.required]]
  });

  ngOnInit(): void {
    this.cursoService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.cursos.set(r.content) });
    this.route.queryParamMap.subscribe(params => {
      const q = params.get('q');
      const cId = params.get('cursoId');
      if (q !== null) this.filtroQ = q;
      if (cId !== null) this.filtroCursoId = cId;
      if (params.get('novo') === 'true' && this.auth.isAdmin()) this.abrirNovo();
      this.carregar();
    });
  }

  carregar(): void {
    this.loading.set(true);
    this.service.resumo().subscribe({ next: r => this.resumo.set(r) });
    this.service.listar({ cursoId: this.filtroCursoId || null, turno: this.filtroTurno, q: this.filtroQ, page: this.page, size: this.size }).subscribe({
      next: res => { this.pagina.set(res); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  buscar(): void { this.page = 0; this.carregar(); }
  limpar(): void { this.filtroQ = ''; this.filtroCursoId = ''; this.filtroTurno = ''; this.page = 0; this.carregar(); }
  mudarPagina(p: number): void { this.page = p; this.carregar(); }
  mudarTamanho(s: number): void { this.size = s; this.page = 0; this.carregar(); }

  abrirNovo(): void {
    this.editId.set(null);
    this.tentouSalvar.set(false);
    this.selectedCursos.set([]);
    this.form.reset({ nome: '', descricao: '', cargaHoraria: 80, turno: 'NOTURNO' });
    this.modalAberto.set(true);
  }

  abrirEditar(d: Disciplina): void {
    this.editId.set(d.id);
    this.tentouSalvar.set(false);
    const ids = d.cursos?.length ? d.cursos.map(c => c.id) : (d.cursoId ? [d.cursoId] : []);
    this.selectedCursos.set(ids);
    this.form.reset({ nome: d.nome, descricao: d.descricao || '', cargaHoraria: d.cargaHoraria, turno: d.turno });
    this.modalAberto.set(true);
  }

  toggleCurso(cursoId: number): void {
    this.selectedCursos.update(list => list.includes(cursoId) ? list.filter(id => id !== cursoId) : [...list, cursoId]);
  }

  salvar(): void {
    this.tentouSalvar.set(true);
    if (this.form.invalid || this.selectedCursos().length === 0) {
      this.form.markAllAsTouched();
      if (this.selectedCursos().length === 0) {
        this.toast.error('Selecione pelo menos um curso para a disciplina.');
      }
      return;
    }
    this.salvando.set(true);
    const payload = { ...this.form.getRawValue(), cursoIds: this.selectedCursos() };
    const id = this.editId();
    (id ? this.service.atualizar(id, payload) : this.service.criar(payload)).subscribe({
      next: () => {
        this.salvando.set(false);
        this.modalAberto.set(false);
        this.toast.success(id ? 'Disciplina atualizada!' : 'Disciplina criada!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao salvar disciplina.');
      }
    });
  }

  async excluir(d: Disciplina): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir disciplina',
      message: `Deseja realmente excluir a disciplina "${d.nome}"?`,
      confirmLabel: 'Excluir'
    });
    if (!ok) return;
    this.service.excluir(d.id).subscribe({
      next: () => {
        if (this.pagina().content.length === 1 && this.page > 0) this.page--;
        this.toast.success('Disciplina excluída!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao excluir disciplina.')
    });
  }
}
