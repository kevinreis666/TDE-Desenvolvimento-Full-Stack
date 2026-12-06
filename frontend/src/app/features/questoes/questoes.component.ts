import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { QuestaoService } from '../../core/services/questao.service';
import { ToastService } from '../../core/services/toast.service';
import { notifyApiError } from '../../core/utils/error-helper';
import { Disciplina, NivelDificuldade, PageResponse, Questao, QuestaoResumo, TipoQuestao } from '../../core/models/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-questoes',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, PaginationComponent],
  template: `
    <div class="at-page-header">
      <div class="at-page-title-group">
        <span class="at-page-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </span>
        <div>
          <h1 class="at-page-title">Banco de Questões</h1>
          <p class="at-page-subtitle">Cadastre questões abertas e de múltipla escolha organizadas por disciplina</p>
        </div>
      </div>

      <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">+ Nova Questão</button>
    </div>

    @if (!auth.isAdmin()) {
      <div class="at-notice">
        <strong>Permissão de Autor:</strong> você pode cadastrar questões nas disciplinas às quais está associado
        ({{ disciplinasPermitidas().length }} disciplina(s) vinculada(s)) e editar ou excluir suas próprias questões que ainda não estejam em avaliações.
      </div>
    }

    <section class="at-summary-grid">
      <div class="at-summary-card at-summary-card--blue">
        <span class="at-summary-icon at-summary-icon--blue" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().total }}</div>
          <div class="at-summary-label">Total de Questões</div>
        </div>
      </div>
      <div class="at-summary-card at-summary-card--purple">
        <span class="at-summary-icon at-summary-icon--purple" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().multiplaEscolha }}</div>
          <div class="at-summary-label">Múltipla Escolha</div>
        </div>
      </div>
      <div class="at-summary-card at-summary-card--green">
        <span class="at-summary-icon at-summary-icon--green" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().abertas }}</div>
          <div class="at-summary-label">Questões Abertas</div>
        </div>
      </div>
    </section>

    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label">Buscar enunciado</label>
          <input type="search" [(ngModel)]="filtroQ" name="q" class="at-input" placeholder="Palavras-chave do enunciado...">
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label">Disciplina</label>
          <select [(ngModel)]="filtroDisciplinaId" name="disciplinaId" class="at-select">
            <option value="">Todas as disciplinas</option>
            @for (d of todasDisciplinas(); track d.id) {
              <option [value]="d.id">{{ d.nome }}</option>
            }
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select" style="flex-basis:170px">
          <label class="at-filter-label">Tipo</label>
          <select [(ngModel)]="filtroTipo" name="tipo" class="at-select">
            <option value="">Todos</option>
            <option value="MULTIPLA_ESCOLHA">Múltipla Escolha</option>
            <option value="ABERTA">Aberta</option>
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select" style="flex-basis:155px">
          <label class="at-filter-label">Dificuldade</label>
          <select [(ngModel)]="filtroDificuldade" name="dificuldade" class="at-select">
            <option value="">Todas</option>
            <option value="FACIL">Fácil</option>
            <option value="MEDIA">Média</option>
            <option value="DIFICIL">Difícil</option>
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
              <th style="width:60px">ID</th>
              <th>Enunciado</th>
              <th>Disciplina</th>
              <th style="width:140px">Tipo</th>
              <th style="width:110px">Nível</th>
              <th>Autor</th>
              <th class="text-end" style="width:130px">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="7" class="at-empty-state">Carregando questões...</td></tr>
            } @else {
              @for (q of pagina().content; track q.id) {
                <tr>
                  <td class="at-tabular">{{ q.id }}</td>
                  <td>
                    <span class="at-cell-primary">{{ q.enunciado.length > 90 ? q.enunciado.slice(0, 90) + '…' : q.enunciado }}</span>
                    @if (q.utilizadaEmAvaliacao) {
                      <span class="at-cell-sub">Vinculada a avaliação (protegida contra exclusão)</span>
                    }
                  </td>
                  <td>
                    <span>{{ q.disciplinaNome }}</span>
                    <span class="at-cell-sub">{{ q.cursoNome }}</span>
                  </td>
                  <td>
                    <span class="at-badge" [class]="q.tipo === 'MULTIPLA_ESCOLHA' ? 'at-badge at-badge--purple' : 'at-badge at-badge--blue'">
                      {{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'Múltipla Escolha' : 'Aberta' }}
                    </span>
                  </td>
                  <td>
                    <span class="at-badge" [class]="difClass(q.dificuldade)">{{ difLabel(q.dificuldade) }}</span>
                  </td>
                  <td>{{ q.autorNome }}</td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <button type="button" class="at-action-btn at-action-btn--view" title="Ver questão" (click)="detalhe.set(q)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      @if (podeEditar(q)) {
                        <button type="button" class="at-action-btn at-action-btn--edit" title="Editar" (click)="abrirEditar(q)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button type="button" class="at-action-btn at-action-btn--delete" title="Excluir" [disabled]="q.utilizadaEmAvaliacao" (click)="excluir(q)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7">
                    <div class="at-empty-state">
                      <div class="at-empty-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                      </div>
                      <h3 class="at-empty-title">Nenhuma questão cadastrada</h3>
                      <p class="at-empty-desc">Adicione questões abertas ou de múltipla escolha para utilizá-las nas avaliações.</p>
                      <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="abrirNovo()">+ Nova Questão</button>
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
        <div class="at-modal at-modal--lg" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">{{ editId() ? 'Editar Questão' : 'Nova Questão' }}</h3>
            <button type="button" class="at-modal-close" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-grid" style="margin-bottom:14px">
                <div>
                  <label class="at-form-label">Disciplina *</label>
                  <select formControlName="disciplinaId" class="at-select">
                    <option [ngValue]="0" disabled>Selecione a disciplina...</option>
                    @for (d of disciplinasPermitidas(); track d.id) {
                      <option [ngValue]="d.id">{{ d.nome }} ({{ d.cursoNome }})</option>
                    }
                  </select>
                  @if (editandoQuestaoEmUso()) {
                    <span class="at-field-hint">A disciplina não pode ser alterada pois esta questão já está em uso em uma avaliação.</span>
                  } @else if (form.controls.disciplinaId.touched && form.controls.disciplinaId.invalid) {
                    <span class="at-field-error">Selecione a disciplina.</span>
                  }
                </div>
                <div>
                  <label class="at-form-label">Tipo *</label>
                  <select formControlName="tipo" class="at-select" (change)="onTipoChange()">
                    <option value="MULTIPLA_ESCOLHA">Múltipla Escolha</option>
                    <option value="ABERTA">Questão Aberta</option>
                  </select>
                </div>
                <div>
                  <label class="at-form-label">Nível de Dificuldade *</label>
                  <select formControlName="dificuldade" class="at-select">
                    <option value="FACIL">Fácil</option>
                    <option value="MEDIA">Média</option>
                    <option value="DIFICIL">Difícil</option>
                  </select>
                </div>
              </div>

              <div class="at-form-group">
                <label class="at-form-label">Enunciado da Questão *</label>
                <textarea formControlName="enunciado" rows="3" class="at-textarea" placeholder="Descreva claramente o enunciado da questão..."></textarea>
                @if (form.controls.enunciado.touched && form.controls.enunciado.invalid) {
                  <span class="at-field-error">O enunciado deve ter entre 5 e 3000 caracteres.</span>
                }
              </div>

              @if (form.controls.tipo.value === 'ABERTA') {
                <div class="at-form-group">
                  <label class="at-form-label">Resposta Esperada / Critério de Correção</label>
                  <textarea formControlName="respostaEsperada" rows="3" class="at-textarea" placeholder="Gabarito de referência para o docente..."></textarea>
                  @if (form.controls.respostaEsperada.touched && form.controls.respostaEsperada.invalid) {
                    <span class="at-field-error">Máximo de 2000 caracteres.</span>
                  }
                </div>
              } @else {
                <div class="at-form-group">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                    <label class="at-form-label" style="margin:0">Alternativas (marque a correta) *</label>
                    <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="adicionarAlternativa()">+ Alternativa</button>
                  </div>

                  <div formArrayName="alternativas" style="display:flex;flex-direction:column;gap:8px">
                    @for (ctrl of alternativasArray.controls; track $index; let idx = $index) {
                      <div [formGroupName]="idx" style="display:flex;align-items:center;gap:8px">
                        <input type="radio" name="corretaRadio" [checked]="ctrl.get('correta')?.value" (change)="marcarCorreta(idx)" aria-label="Marcar como alternativa correta" style="width:18px;height:18px;accent-color:var(--brand-600);cursor:pointer">
                        <input type="text" formControlName="texto" class="at-input" [placeholder]="'Alternativa ' + (idx + 1)">
                        @if (alternativasArray.length > 2) {
                          <button type="button" class="at-action-btn at-action-btn--delete" title="Remover alternativa" (click)="removerAlternativa(idx)">&times;</button>
                        }
                      </div>
                    }
                  </div>
                </div>
              }
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="modalAberto.set(false)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando()">Salvar Questão</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Details Modal -->
    @if (detalhe(); as q) {
      <div class="at-modal-backdrop" (click)="detalhe.set(null)">
        <div class="at-modal at-modal--lg" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">Detalhes da Questão #{{ q.id }}</h3>
            <button type="button" class="at-modal-close" (click)="detalhe.set(null)">&times;</button>
          </div>
          <div class="at-modal-body">
            <dl class="at-detail-list">
              <div class="at-detail-item"><dt>Disciplina / Curso</dt><dd>{{ q.disciplinaNome }} · {{ q.cursoNome }}</dd></div>
              <div class="at-detail-item"><dt>Tipo / Dificuldade / Autor</dt><dd>{{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'Múltipla Escolha' : 'Aberta' }} · {{ difLabel(q.dificuldade) }} · {{ q.autorNome }}</dd></div>
              <div class="at-detail-item"><dt>Enunciado</dt><dd>{{ q.enunciado }}</dd></div>
              @if (q.tipo === 'MULTIPLA_ESCOLHA') {
                <div class="at-detail-item">
                  <dt>Alternativas</dt>
                  <dd>
                    <ul style="margin:6px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:5px">
                      @for (alt of q.alternativas; track alt.id) {
                        <li [style.font-weight]="alt.correta ? '700' : '400'" [style.color]="alt.correta ? 'var(--green-700)' : 'inherit'">
                          {{ alt.texto }} @if (alt.correta) { <span>(Correta)</span> }
                        </li>
                      }
                    </ul>
                  </dd>
                </div>
              } @else if (q.respostaEsperada) {
                <div class="at-detail-item"><dt>Resposta Esperada</dt><dd>{{ q.respostaEsperada }}</dd></div>
              }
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
export class QuestoesComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(QuestaoService);
  private readonly confirm = inject(ConfirmService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly salvando = signal(false);
  readonly modalAberto = signal(false);
  readonly editId = signal<number | null>(null);
  readonly editandoQuestaoEmUso = signal(false);
  readonly detalhe = signal<Questao | null>(null);
  readonly todasDisciplinas = signal<Disciplina[]>([]);
  readonly resumo = signal<QuestaoResumo>({ total: 0, abertas: 0, multiplaEscolha: 0 });
  readonly pagina = signal<PageResponse<Questao>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  readonly disciplinasPermitidas = computed(() => {
    if (this.auth.isAdmin()) return this.todasDisciplinas();
    const ids = this.auth.currentUser()?.disciplinaIds ?? [];
    return this.todasDisciplinas().filter(d => ids.includes(d.id));
  });

  filtroQ = '';
  filtroDisciplinaId = '';
  filtroTipo = '';
  filtroDificuldade = '';
  page = 0;
  size = 10;

  readonly form = this.fb.nonNullable.group({
    disciplinaId: [0, [Validators.required, Validators.min(1)]],
    tipo: ['MULTIPLA_ESCOLHA' as TipoQuestao, [Validators.required]],
    dificuldade: ['MEDIA' as NivelDificuldade, [Validators.required]],
    enunciado: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(3000)]],
    respostaEsperada: ['', [Validators.maxLength(2000)]],
    alternativas: this.fb.array([])
  });

  get alternativasArray(): FormArray {
    return this.form.controls.alternativas;
  }

  ngOnInit(): void {
    this.auth.refreshSession().subscribe({ error: () => {} });
    this.disciplinaService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.todasDisciplinas.set(r.content) });
    this.route.queryParamMap.subscribe(params => {
      const q = params.get('q');
      if (q !== null) this.filtroQ = q;
      if (params.get('novo') === 'true') this.abrirNovo();
      this.carregar();
    });
  }

  carregar(): void {
    this.loading.set(true);
    this.service.resumo().subscribe({ next: r => this.resumo.set(r) });
    this.service.listar({
      disciplinaId: this.filtroDisciplinaId || null,
      tipo: this.filtroTipo,
      dificuldade: this.filtroDificuldade,
      q: this.filtroQ,
      page: this.page,
      size: this.size
    }).subscribe({
      next: res => { this.pagina.set(res); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  buscar(): void { this.page = 0; this.carregar(); }
  limpar(): void { this.filtroQ = ''; this.filtroDisciplinaId = ''; this.filtroTipo = ''; this.filtroDificuldade = ''; this.page = 0; this.carregar(); }
  mudarPagina(p: number): void { this.page = p; this.carregar(); }
  mudarTamanho(s: number): void { this.size = s; this.page = 0; this.carregar(); }

  podeEditar(q: Questao): boolean {
    return this.auth.isAdmin() || q.autorId === this.auth.currentUser()?.id;
  }

  abrirNovo(): void {
    this.editId.set(null);
    this.editandoQuestaoEmUso.set(false);
    this.form.controls.disciplinaId.enable();
    this.form.patchValue({ disciplinaId: 0, tipo: 'MULTIPLA_ESCOLHA', dificuldade: 'MEDIA', enunciado: '', respostaEsperada: '' });
    this.alternativasArray.clear();
    this.adicionarAlternativa('', true);
    this.adicionarAlternativa('', false);
    this.adicionarAlternativa('', false);
    this.adicionarAlternativa('', false);
    this.modalAberto.set(true);
  }

  abrirEditar(q: Questao): void {
    this.editId.set(q.id);
    this.editandoQuestaoEmUso.set(q.utilizadaEmAvaliacao);
    this.form.patchValue({
      disciplinaId: q.disciplinaId,
      tipo: q.tipo,
      dificuldade: q.dificuldade,
      enunciado: q.enunciado,
      respostaEsperada: q.respostaEsperada || ''
    });
    if (q.utilizadaEmAvaliacao) {
      this.form.controls.disciplinaId.disable();
    } else {
      this.form.controls.disciplinaId.enable();
    }
    this.alternativasArray.clear();
    if (q.tipo === 'MULTIPLA_ESCOLHA' && q.alternativas.length > 0) {
      q.alternativas.forEach(a => this.adicionarAlternativa(a.texto, a.correta));
    } else {
      this.adicionarAlternativa('', true);
      this.adicionarAlternativa('', false);
    }
    this.modalAberto.set(true);
  }

  onTipoChange(): void {
    if (this.form.controls.tipo.value === 'MULTIPLA_ESCOLHA' && this.alternativasArray.length < 2) {
      this.alternativasArray.clear();
      this.adicionarAlternativa('', true);
      this.adicionarAlternativa('', false);
    }
  }

  adicionarAlternativa(texto = '', correta = false): void {
    this.alternativasArray.push(this.fb.nonNullable.group({
      texto: [texto, [Validators.required]],
      correta: [correta]
    }));
  }

  removerAlternativa(idx: number): void {
    this.alternativasArray.removeAt(idx);
    if (!this.alternativasArray.controls.some(c => c.get('correta')?.value) && this.alternativasArray.length > 0) {
      this.alternativasArray.at(0).get('correta')?.setValue(true);
    }
  }

  marcarCorreta(idx: number): void {
    this.alternativasArray.controls.forEach((ctrl, i) => ctrl.get('correta')?.setValue(i === idx));
  }

  salvar(): void {
    const v = this.form.getRawValue();
    if (v.tipo === 'ABERTA') {
      this.alternativasArray.clear();
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Verifique os campos obrigatórios da questão.');
      return;
    }

    const alternativas = v.tipo === 'MULTIPLA_ESCOLHA'
      ? (this.alternativasArray.getRawValue() as { texto: string; correta: boolean }[])
      : [];

    if (v.tipo === 'MULTIPLA_ESCOLHA') {
      if (alternativas.length < 2 || alternativas.some(a => !a.texto.trim())) {
        this.toast.error('Preencha pelo menos 2 alternativas válidas.');
        return;
      }
      if (alternativas.filter(a => a.correta).length !== 1) {
        this.toast.error('Selecione exatamente 1 alternativa correta.');
        return;
      }
    }

    this.salvando.set(true);
    const id = this.editId();
    const payload = {
      enunciado: v.enunciado,
      tipo: v.tipo,
      dificuldade: v.dificuldade,
      respostaEsperada: v.tipo === 'ABERTA' ? v.respostaEsperada : null,
      disciplinaId: v.disciplinaId,
      alternativas
    };

    (id ? this.service.atualizar(id, payload) : this.service.criar(payload)).subscribe({
      next: () => {
        this.salvando.set(false);
        this.modalAberto.set(false);
        this.toast.success(id ? 'Questão atualizada!' : 'Questão cadastrada!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao salvar questão.');
      }
    });
  }

  async excluir(q: Questao): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir questão',
      message: 'Deseja realmente excluir esta questão do banco?',
      confirmLabel: 'Excluir'
    });
    if (!ok) return;
    this.service.excluir(q.id).subscribe({
      next: () => {
        if (this.pagina().content.length === 1 && this.page > 0) this.page--;
        this.toast.success('Questão excluída!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Não foi possível excluir a questão.')
    });
  }

  difLabel(d: NivelDificuldade): string {
    return d === 'FACIL' ? 'Fácil' : d === 'MEDIA' ? 'Média' : 'Difícil';
  }

  difClass(d: NivelDificuldade): string {
    return d === 'FACIL' ? 'at-badge at-badge--green' : d === 'MEDIA' ? 'at-badge at-badge--amber' : 'at-badge at-badge--red';
  }
}
