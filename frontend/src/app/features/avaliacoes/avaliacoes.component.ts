import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { AvaliacaoService } from '../../core/services/avaliacao.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { CursoService } from '../../core/services/curso.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { QuestaoService } from '../../core/services/questao.service';
import { TemplateService } from '../../core/services/template.service';
import { ToastService } from '../../core/services/toast.service';
import { formatLocalDateIso, notifyApiError, triggerBlobDownload } from '../../core/utils/error-helper';
import { Avaliacao, Curso, Disciplina, PageResponse, Questao, TemplateAvaliacao, TipoAvaliacao } from '../../core/models/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

interface SelectedQuestao {
  questaoId: number;
  enunciado: string;
  valor: number;
}

@Component({
  selector: 'app-avaliacoes',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, DatePipe, DecimalPipe, PaginationComponent],
  template: `
    <div class="at-page-header">
      <div class="at-page-title-group">
        <span class="at-page-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
        </span>
        <div>
          <h1 class="at-page-title">Avaliações</h1>
          <p class="at-page-subtitle">Monte provas selecionando questões, atribua pontuações e gere PDFs com templates</p>
        </div>
      </div>

      <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">+ Nova Avaliação</button>
    </div>

    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label">Buscar avaliação</label>
          <input type="search" [(ngModel)]="filtroQ" name="q" class="at-input" placeholder="Título, docente, curso ou disciplina...">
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
        <div class="at-filter-field at-filter-field--select" style="flex-basis:165px">
          <label class="at-filter-label">Tipo</label>
          <select [(ngModel)]="filtroTipo" name="tipo" class="at-select">
            <option value="">Todos</option>
            <option value="AV1">AV1</option>
            <option value="AV2">AV2</option>
            <option value="FINAL">Final</option>
            <option value="SEGUNDA_CHAMADA">2ª Chamada</option>
            <option value="SIMULADO">Simulado</option>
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
              <th>Avaliação</th>
              <th>Curso / Disciplina</th>
              <th style="width:110px">Tipo</th>
              <th style="width:115px">Data</th>
              <th style="width:115px">Pontuação</th>
              <th class="text-end" style="width:160px">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="6" class="at-empty-state">Carregando avaliações...</td></tr>
            } @else {
              @for (av of pagina().content; track av.id) {
                <tr>
                  <td>
                    <span class="at-cell-primary">{{ av.titulo }}</span>
                    <span class="at-cell-sub">{{ av.docente }} · Semestre {{ av.semestre }}</span>
                  </td>
                  <td>
                    <span>{{ av.disciplinaNome }}</span>
                    <span class="at-cell-sub">{{ av.cursoNome }}</span>
                  </td>
                  <td>
                    <span class="at-badge" [class]="av.tipo === 'FINAL' ? 'at-badge at-badge--green' : (av.tipo === 'AV1' ? 'at-badge at-badge--slate' : 'at-badge at-badge--blue')">{{ av.tipo }}</span>
                  </td>
                  <td class="at-tabular">{{ av.dataAplicacao | date:'dd/MM/yyyy' }}</td>
                  <td class="at-tabular">
                    <strong>{{ av.pontuacaoTotal | number:'1.1-2' }} pts</strong>
                    <span class="at-cell-sub">{{ av.totalQuestoes }} questão(ões)</span>
                  </td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <button type="button" class="at-action-btn at-action-btn--pdf" title="Gerar PDF" (click)="baixarPdf(av)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                      </button>
                      <button type="button" class="at-action-btn at-action-btn--view" title="Detalhes" (click)="detalhe.set(av)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      <button type="button" class="at-action-btn at-action-btn--edit" title="Editar" (click)="abrirEditar(av)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button type="button" class="at-action-btn at-action-btn--delete" title="Excluir" (click)="excluir(av)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6">
                    <div class="at-empty-state">
                      <div class="at-empty-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      </div>
                      <h3 class="at-empty-title">Nenhuma avaliação cadastrada</h3>
                      <p class="at-empty-desc">Crie sua primeira avaliação selecionando questões e gere o PDF com template.</p>
                      <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="abrirNovo()">+ Nova Avaliação</button>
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
            <h3 class="at-modal-title">{{ editId() ? 'Editar Avaliação' : 'Nova Avaliação' }}</h3>
            <button type="button" class="at-modal-close" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-grid" style="margin-bottom:14px">
                <div class="at-form-full">
                  <label class="at-form-label">Título da Avaliação *</label>
                  <input type="text" formControlName="titulo" class="at-input" placeholder="Ex.: AV2 - Programação Orientada a Objetos">
                  @if (form.controls.titulo.touched && form.controls.titulo.invalid) {
                    <span class="at-field-error">Informe um título com pelo menos 3 caracteres.</span>
                  }
                </div>
                <div>
                  <label class="at-form-label">Curso *</label>
                  <select formControlName="cursoId" class="at-select" (change)="onCursoChange()">
                    <option [ngValue]="0" disabled>Selecione o curso...</option>
                    @for (c of cursosModal(); track c.id) {
                      <option [ngValue]="c.id">{{ c.nome }}{{ !c.ativo ? ' (Inativo)' : '' }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="at-form-label">Disciplina *</label>
                  <select formControlName="disciplinaId" class="at-select" (change)="onDisciplinaChange()">
                    <option [ngValue]="0" disabled>Selecione a disciplina...</option>
                    @for (d of disciplinasDoCurso(); track d.id) {
                      <option [ngValue]="d.id">{{ d.nome }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="at-form-label">Tipo *</label>
                  <select formControlName="tipo" class="at-select">
                    <option value="AV1">AV1</option>
                    <option value="AV2">AV2</option>
                    <option value="FINAL">Final</option>
                    <option value="SEGUNDA_CHAMADA">Segunda Chamada</option>
                    <option value="SIMULADO">Simulado</option>
                  </select>
                </div>
                <div>
                  <label class="at-form-label">Semestre *</label>
                  <input type="text" formControlName="semestre" class="at-input" placeholder="Ex.: 2026.2">
                </div>
                <div>
                  <label class="at-form-label">Docente *</label>
                  <input type="text" formControlName="docente" class="at-input" placeholder="Nome do docente">
                </div>
                <div>
                  <label class="at-form-label">Data de Aplicação *</label>
                  <input type="date" formControlName="dataAplicacao" class="at-input">
                </div>
                <div class="at-form-full">
                  <label class="at-form-label">Template PDF</label>
                  <select formControlName="templateId" class="at-select">
                    <option [ngValue]="null">Template padrão do sistema</option>
                    @for (t of templatesModal(); track t.id) {
                      <option [ngValue]="t.id">{{ t.nome }}{{ !t.ativo ? ' (Inativo)' : '' }} ({{ t.instituicao }})</option>
                    }
                  </select>
                </div>
                <div class="at-form-full">
                  <label class="at-form-label">Instruções da Prova</label>
                  <textarea formControlName="instrucoes" rows="2" class="at-textarea" placeholder="Orientações gerais exibidas no cabeçalho do PDF..."></textarea>
                </div>
              </div>

              <!-- Questões da Disciplina -->
              <div style="border-top:1px solid var(--border-subtle);padding-top:16px">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                  <label class="at-form-label" style="margin:0">Questões Selecionadas ({{ selecionadas().length }})</label>
                  <span class="at-badge at-badge--blue at-tabular">Total: {{ totalPontos() | number:'1.1-2' }} pts</span>
                </div>

                @if (carregandoQuestoes()) {
                  <p class="at-field-hint">Carregando questões da disciplina...</p>
                } @else if (questoesDisponiveis().length === 0) {
                  <p class="at-field-hint">Selecione uma disciplina com questões cadastradas para adicioná-las à prova.</p>
                } @else {
                  <div class="at-chip-box" style="max-height:170px;margin-bottom:12px">
                    @for (q of questoesDisponiveis(); track q.id) {
                      <label class="at-check-item" style="justify-content:space-between">
                        <span style="display:flex;align-items:center;gap:8px;min-width:0">
                          <input type="checkbox" [checked]="isQuestaoSelecionada(q.id)" (change)="toggleQuestao(q)">
                          <span>[{{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'ME' : 'AB' }}] {{ q.enunciado.length > 75 ? q.enunciado.slice(0, 75) + '…' : q.enunciado }}</span>
                        </span>
                      </label>
                    }
                  </div>
                }

                @if (selecionadas().length > 0) {
                  <div style="display:flex;flex-direction:column;gap:8px">
                    @for (item of selecionadas(); track item.questaoId; let i = $index) {
                      <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--border-subtle);border-radius:10px;background:#f9fbff">
                        <strong class="at-tabular" style="min-width:26px">#{{ i + 1 }}</strong>
                        <span style="flex:1;font-size:0.86rem">{{ item.enunciado.length > 80 ? item.enunciado.slice(0, 80) + '…' : item.enunciado }}</span>
                        <label style="font-size:0.8rem;color:var(--ink-500)">Valor:</label>
                        <input type="number" step="0.1" min="0.1" max="999.99" [ngModel]="item.valor" [ngModelOptions]="{ standalone: true }" (ngModelChange)="atualizarValor(item.questaoId, $event)" class="at-input" style="width:92px;height:34px">
                        <button type="button" class="at-action-btn at-action-btn--delete" title="Remover" (click)="removerSelecionada(item.questaoId)">&times;</button>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="modalAberto.set(false)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando() || carregandoQuestoes()">Salvar Avaliação</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Details Modal -->
    @if (detalhe(); as av) {
      <div class="at-modal-backdrop" (click)="detalhe.set(null)">
        <div class="at-modal at-modal--lg" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">{{ av.titulo }}</h3>
            <button type="button" class="at-modal-close" (click)="detalhe.set(null)">&times;</button>
          </div>
          <div class="at-modal-body">
            <dl class="at-detail-list">
              <div class="at-detail-item"><dt>Curso / Disciplina</dt><dd>{{ av.cursoNome }} · {{ av.disciplinaNome }}</dd></div>
              <div class="at-detail-item"><dt>Docente / Semestre / Data</dt><dd>{{ av.docente }} · {{ av.semestre }} · {{ av.dataAplicacao | date:'dd/MM/yyyy' }}</dd></div>
              <div class="at-detail-item"><dt>Template / Pontuação</dt><dd>{{ av.templateNome || 'Padrão' }} · {{ av.pontuacaoTotal | number:'1.1-2' }} pts</dd></div>
              <div class="at-detail-item">
                <dt>Questões ({{ av.itens.length }})</dt>
                <dd>
                  <ol style="margin:6px 0 0;padding-left:20px;display:flex;flex-direction:column;gap:6px">
                    @for (it of av.itens; track it.questaoId) {
                      <li><strong>({{ it.valor }} pts)</strong> {{ it.enunciado }}</li>
                    }
                  </ol>
                </dd>
              </div>
            </dl>
          </div>
          <div class="at-modal-footer">
            <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="baixarPdf(av)">Gerar PDF</button>
            <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="detalhe.set(null)">Fechar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class AvaliacoesComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly service = inject(AvaliacaoService);
  private readonly confirm = inject(ConfirmService);
  private readonly cursoService = inject(CursoService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly questaoService = inject(QuestaoService);
  private readonly templateService = inject(TemplateService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly carregandoQuestoes = signal(false);
  readonly salvando = signal(false);
  readonly modalAberto = signal(false);
  readonly editId = signal<number | null>(null);
  readonly editandoAvaliacao = signal<Avaliacao | null>(null);
  readonly detalhe = signal<Avaliacao | null>(null);

  readonly cursos = signal<Curso[]>([]);
  readonly disciplinasDoCurso = signal<Disciplina[]>([]);
  readonly questoesDisponiveis = signal<Questao[]>([]);
  readonly todosTemplates = signal<TemplateAvaliacao[]>([]);
  readonly selecionadas = signal<SelectedQuestao[]>([]);
  readonly pagina = signal<PageResponse<Avaliacao>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  readonly cursosModal = computed(() => {
    const curId = this.editandoAvaliacao()?.cursoId;
    return this.cursos().filter(c => c.ativo || c.id === curId);
  });

  readonly templatesModal = computed(() => {
    const curTplId = this.editandoAvaliacao()?.templateId;
    return this.todosTemplates().filter(t => t.ativo || t.id === curTplId);
  });

  readonly totalPontos = computed(() => this.selecionadas().reduce((acc, item) => acc + (Number(item.valor) || 0), 0));

  filtroQ = '';
  filtroCursoId = '';
  filtroTipo = '';
  page = 0;
  size = 10;

  readonly form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(160)]],
    cursoId: [0, [Validators.required, Validators.min(1)]],
    disciplinaId: [0, [Validators.required, Validators.min(1)]],
    tipo: ['AV2' as TipoAvaliacao, [Validators.required]],
    semestre: ['2026.2', [Validators.required, Validators.maxLength(20)]],
    docente: ['', [Validators.required, Validators.maxLength(120)]],
    dataAplicacao: [formatLocalDateIso(), [Validators.required]],
    templateId: [null as number | null],
    instrucoes: ['Avaliação individual e sem consulta.', [Validators.maxLength(1500)]]
  });

  ngOnInit(): void {
    this.cursoService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.cursos.set(r.content) });
    this.templateService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.todosTemplates.set(r.content) });
    this.route.queryParamMap.subscribe(params => {
      const q = params.get('q');
      if (q !== null) this.filtroQ = q;
      if (params.get('novo') === 'true') this.abrirNovo();
      this.carregar();
    });
  }

  carregar(): void {
    this.loading.set(true);
    this.service.listar({ cursoId: this.filtroCursoId || null, tipo: this.filtroTipo, q: this.filtroQ, page: this.page, size: this.size }).subscribe({
      next: res => { this.pagina.set(res); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  buscar(): void { this.page = 0; this.carregar(); }
  limpar(): void { this.filtroQ = ''; this.filtroCursoId = ''; this.filtroTipo = ''; this.page = 0; this.carregar(); }
  mudarPagina(p: number): void { this.page = p; this.carregar(); }
  mudarTamanho(s: number): void { this.size = s; this.page = 0; this.carregar(); }

  abrirNovo(): void {
    this.editId.set(null);
    this.editandoAvaliacao.set(null);
    this.disciplinasDoCurso.set([]);
    this.questoesDisponiveis.set([]);
    this.selecionadas.set([]);
    this.carregandoQuestoes.set(false);
    const defaultTpl = this.todosTemplates().find(t => t.ativo)?.id ?? null;
    this.form.reset({
      titulo: '',
      cursoId: 0,
      disciplinaId: 0,
      tipo: 'AV2',
      semestre: '2026.2',
      docente: this.auth.currentUser()?.nome || '',
      dataAplicacao: formatLocalDateIso(),
      templateId: defaultTpl,
      instrucoes: 'Avaliação individual e sem consulta.'
    });
    this.modalAberto.set(true);
  }

  abrirEditar(av: Avaliacao): void {
    this.editId.set(av.id);
    this.editandoAvaliacao.set(av);
    // Limpa estado anterior imediatamente para evitar condição de corrida / dados antigos
    this.disciplinasDoCurso.set([]);
    this.questoesDisponiveis.set([]);
    this.selecionadas.set(
      av.itens.map(it => ({
        questaoId: it.questaoId,
        enunciado: it.enunciado || `Questão #${it.questaoId}`,
        valor: Number(it.valor)
      }))
    );
    this.carregandoQuestoes.set(true);

    this.form.reset({
      titulo: av.titulo,
      cursoId: av.cursoId,
      disciplinaId: av.disciplinaId,
      tipo: av.tipo,
      semestre: av.semestre,
      docente: av.docente,
      dataAplicacao: av.dataAplicacao,
      templateId: av.templateId ?? null,
      instrucoes: av.instrucoes || ''
    });

    this.modalAberto.set(true);

    this.disciplinaService.listar({ cursoId: av.cursoId, page: 0, size: 100 }).subscribe({
      next: r => this.disciplinasDoCurso.set(r.content)
    });
    this.questaoService.listar({ disciplinaId: av.disciplinaId, page: 0, size: 100 }).subscribe({
      next: r => {
        this.questoesDisponiveis.set(r.content);
        this.carregandoQuestoes.set(false);
      },
      error: () => this.carregandoQuestoes.set(false)
    });
  }

  onCursoChange(): void {
    const cursoId = this.form.controls.cursoId.value;
    this.form.controls.disciplinaId.setValue(0);
    this.questoesDisponiveis.set([]);
    this.selecionadas.set([]);
    if (cursoId > 0) {
      this.disciplinaService.listar({ cursoId, page: 0, size: 100 }).subscribe({
        next: r => this.disciplinasDoCurso.set(r.content)
      });
    } else {
      this.disciplinasDoCurso.set([]);
    }
  }

  onDisciplinaChange(): void {
    const discId = this.form.controls.disciplinaId.value;
    this.selecionadas.set([]);
    this.questoesDisponiveis.set([]);
    if (discId > 0) {
      this.carregandoQuestoes.set(true);
      this.questaoService.listar({ disciplinaId: discId, page: 0, size: 100 }).subscribe({
        next: r => {
          this.questoesDisponiveis.set(r.content);
          this.carregandoQuestoes.set(false);
        },
        error: () => this.carregandoQuestoes.set(false)
      });
    }
  }

  isQuestaoSelecionada(id: number): boolean {
    return this.selecionadas().some(s => s.questaoId === id);
  }

  toggleQuestao(q: Questao): void {
    this.selecionadas.update(list => {
      if (list.some(s => s.questaoId === q.id)) {
        return list.filter(s => s.questaoId !== q.id);
      }
      return [...list, { questaoId: q.id, enunciado: q.enunciado, valor: 2.5 }];
    });
  }

  removerSelecionada(questaoId: number): void {
    this.selecionadas.update(list => list.filter(s => s.questaoId !== questaoId));
  }

  atualizarValor(questaoId: number, val: number): void {
    this.selecionadas.update(list => list.map(s => s.questaoId === questaoId ? { ...s, valor: Number(val) } : s));
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Preencha todos os campos obrigatórios da avaliação.');
      return;
    }
    if (this.selecionadas().length === 0) {
      this.toast.error('Selecione ao menos uma questão para a avaliação.');
      return;
    }
    if (this.selecionadas().some(s => Number.isNaN(s.valor) || s.valor < 0.1 || s.valor > 999.99)) {
      this.toast.error('Cada questão deve ter um valor entre 0,1 e 999,99 pontos.');
      return;
    }

    this.salvando.set(true);
    const v = this.form.getRawValue();
    const payload = {
      ...v,
      itens: this.selecionadas().map(s => ({ questaoId: s.questaoId, valor: s.valor }))
    };
    const id = this.editId();
    (id ? this.service.atualizar(id, payload) : this.service.criar(payload)).subscribe({
      next: () => {
        this.salvando.set(false);
        this.modalAberto.set(false);
        this.toast.success(id ? 'Avaliação atualizada!' : 'Avaliação criada com sucesso!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao salvar avaliação.');
      }
    });
  }

  async excluir(av: Avaliacao): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir avaliação',
      message: `Deseja realmente excluir a avaliação "${av.titulo}"?`,
      confirmLabel: 'Excluir'
    });
    if (!ok) return;
    this.service.excluir(av.id).subscribe({
      next: () => {
        if (this.pagina().content.length === 1 && this.page > 0) this.page--;
        this.toast.success('Avaliação excluída!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao excluir avaliação.')
    });
  }

  baixarPdf(av: Avaliacao): void {
    this.service.baixarPdf(av.id).subscribe({
      next: blob => {
        triggerBlobDownload(blob, `${av.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
        this.toast.success('PDF gerado com sucesso!');
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao gerar PDF.')
    });
  }
}
