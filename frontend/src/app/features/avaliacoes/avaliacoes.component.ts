import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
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
import {
  Avaliacao,
  Curso,
  Disciplina,
  NivelDificuldade,
  PageResponse,
  Questao,
  TemplateAvaliacao,
  TipoAvaliacao,
  TipoQuestao
} from '../../core/models/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

interface SelectedQuestao {
  questaoId: number;
  enunciado: string;
  valor: number;
  tipo?: TipoQuestao;
  dificuldade?: NivelDificuldade;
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
          <p class="at-page-subtitle">Monte cadernos de prova equilibrados, ordene questões e valide o PDF antes da aplicação</p>
        </div>
      </div>

      @if (!auth.isAdmin()) {
        <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">Nova avaliação</button>
      }
    </div>

    @if (auth.isAdmin()) {
      <div class="at-notice">
        <strong>Modo consulta (Administrador):</strong> você visualiza todas as avaliações do sistema e seus PDFs; a criação, edição, definição de pontuações e exclusão são exclusivas do perfil Professor (Autor).
      </div>
    }

    <!-- Structural Summary Strip -->
    <section class="at-metric-strip" aria-label="Resumo das avaliações">
      <div class="at-metric-strip-items">
        <div class="at-metric-item">
          <span class="at-metric-value at-tabular">{{ pagina().totalElements }}</span>
          <span class="at-metric-label">Avaliações encontradas</span>
        </div>
        <div class="at-metric-item">
          <span class="at-metric-value at-tabular" style="color:var(--brand-600)">{{ mediaQuestoesPagina() | number:'1.0-1' }}</span>
          <span class="at-metric-label">Média de questões / prova</span>
        </div>
        <div class="at-metric-item">
          <span class="at-metric-value at-tabular" style="color:var(--green-700)">{{ mediaPontuacaoPagina() | number:'1.1-1' }}</span>
          <span class="at-metric-label">Pontuação média</span>
        </div>
      </div>

      <div class="at-ratio-block">
        <div class="at-ratio-legend">
          <span>Templates ativos disponíveis</span>
          <strong class="at-tabular">{{ totalTemplatesAtivos() }} modelo(s)</strong>
        </div>
        <div style="font-size:0.8rem;color:var(--ink-500)">
          Use a pré-visualização de PDF na tabela para conferir cabeçalho, pontuação e diagramação A4.
        </div>
      </div>
    </section>

    <!-- Filter Bar -->
    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label" for="av-busca">Buscar avaliação</label>
          <input id="av-busca" type="search" [(ngModel)]="filtroQ" name="q" class="at-input" placeholder="Título, docente, curso ou disciplina...">
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label" for="av-curso">Curso</label>
          <select id="av-curso" [(ngModel)]="filtroCursoId" name="cursoId" class="at-select" (change)="onFiltroCursoChange()">
            <option value="">Todos os cursos</option>
            @for (c of cursos(); track c.id) {
              <option [value]="c.id">{{ c.nome }}</option>
            }
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label" for="av-disc">Disciplina</label>
          <select id="av-disc" [(ngModel)]="filtroDisciplinaId" name="disciplinaId" class="at-select" (change)="buscar()">
            <option value="">Todas as disciplinas</option>
            @for (d of disciplinasFiltro(); track d.id) {
              <option [value]="d.id">{{ d.nome }}</option>
            }
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select" style="flex-basis:150px">
          <label class="at-filter-label" for="av-tipo">Tipo</label>
          <select id="av-tipo" [(ngModel)]="filtroTipo" name="tipo" class="at-select" (change)="buscar()">
            <option value="">Todos</option>
            <option value="AV1">AV1</option>
            <option value="AV2">AV2</option>
            <option value="FINAL">Final</option>
            <option value="SEGUNDA_CHAMADA">2ª Chamada</option>
            <option value="SIMULADO">Simulado</option>
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select" style="flex-basis:165px">
          <label class="at-filter-label" for="av-sort">Ordenar por</label>
          <select id="av-sort" [ngModel]="ordenacaoAtual()" name="ordenacao" class="at-select" (ngModelChange)="aplicarOrdenacaoSelect($event)">
            <option value="id:desc">Mais recentes</option>
            <option value="dataAplicacao:desc">Data (mais próxima)</option>
            <option value="dataAplicacao:asc">Data (mais antiga)</option>
            <option value="titulo:asc">Título (A–Z)</option>
            <option value="tipo:asc">Tipo de prova</option>
          </select>
        </div>

        <div class="at-filter-actions">
          <button type="submit" class="at-btn at-btn--primary">Filtrar</button>
          <button type="button" class="at-btn at-btn--outline" (click)="limpar()">Limpar</button>
        </div>
      </form>
    </section>

    <!-- Table Card -->
    <section class="at-card at-table-card">
      <div class="at-table-wrap">
        <table class="at-table">
          <thead>
            <tr>
              <th>
                <button type="button" class="at-sort-btn" (click)="alternarOrdenacao('titulo')">
                  Avaliação
                  <span class="at-sort-indicator" [class.at-sort-indicator--idle]="sortBy !== 'titulo'">{{ sortIcon('titulo') }}</span>
                </button>
              </th>
              <th>Curso / Disciplina</th>
              <th style="width:125px">
                <button type="button" class="at-sort-btn" (click)="alternarOrdenacao('tipo')">
                  Tipo
                  <span class="at-sort-indicator" [class.at-sort-indicator--idle]="sortBy !== 'tipo'">{{ sortIcon('tipo') }}</span>
                </button>
              </th>
              <th style="width:125px">
                <button type="button" class="at-sort-btn" (click)="alternarOrdenacao('dataAplicacao')">
                  Aplicação
                  <span class="at-sort-indicator" [class.at-sort-indicator--idle]="sortBy !== 'dataAplicacao'">{{ sortIcon('dataAplicacao') }}</span>
                </button>
              </th>
              <th style="width:130px">Estrutura</th>
              <th class="text-end" style="width:225px">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              @for (sk of [1, 2, 3]; track sk) {
                <tr>
                  <td colspan="6"><div class="at-skeleton" style="width:100%;height:34px"></div></td>
                </tr>
              }
            } @else {
              @for (av of pagina().content; track av.id) {
                <tr>
                  <td>
                    <span class="at-cell-primary">{{ av.titulo }}</span>
                    <span class="at-cell-sub">{{ av.docente }} &mdash; Semestre {{ av.semestre }}</span>
                  </td>
                  <td>
                    <span style="font-weight:500;color:var(--ink-900)">{{ av.disciplinaNome }}</span>
                    <span class="at-cell-sub">{{ av.cursoNome }}</span>
                  </td>
                  <td>
                    <span class="at-badge" [class]="tipoBadgeClass(av.tipo)">{{ tipoLabel(av.tipo) }}</span>
                  </td>
                  <td class="at-tabular">{{ av.dataAplicacao | date:'dd/MM/yyyy' }}</td>
                  <td class="at-tabular">
                    <strong>{{ av.pontuacaoTotal | number:'1.1-2' }} pts</strong>
                    <span class="at-cell-sub">{{ av.totalQuestoes }} questão(ões)</span>
                  </td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <button type="button" class="at-action-btn at-action-btn--preview" title="Pré-visualizar PDF" (click)="visualizarPdf(av)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><circle cx="11.5" cy="14.5" r="2.5"/><path d="M13.5 16.5L16 19"/></svg>
                      </button>
                      <button type="button" class="at-action-btn at-action-btn--pdf" title="Baixar PDF" (click)="baixarPdf(av)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                      </button>
                      @if (!auth.isAdmin()) {
                        <button type="button" class="at-action-btn at-action-btn--dup" title="Duplicar avaliação" (click)="duplicar(av)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        </button>
                      }
                      <button type="button" class="at-action-btn at-action-btn--view" title="Detalhes" (click)="detalhe.set(av)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      @if (!auth.isAdmin()) {
                        <button type="button" class="at-action-btn at-action-btn--edit" title="Editar" (click)="abrirEditar(av)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        </button>
                        <button type="button" class="at-action-btn at-action-btn--delete" title="Excluir" (click)="excluir(av)">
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
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      </div>
                      <h3 class="at-empty-title">Nenhuma avaliação encontrada</h3>
                      <p class="at-empty-desc">
                        @if (temFiltrosAtivos()) {
                          Nenhuma avaliação corresponde aos filtros atuais. Ajuste os critérios ou limpe a busca.
                        } @else {
                          Crie sua primeira avaliação selecionando questões do banco e gere o PDF com template institucional.
                        }
                      </p>
                      <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
                        @if (temFiltrosAtivos()) {
                          <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="limpar()">Limpar filtros</button>
                        }
                        @if (!auth.isAdmin()) {
                          <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="abrirNovo()">Nova avaliação</button>
                        }
                      </div>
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

    <!-- Smart Exam Composer Modal -->
    @if (modalAberto()) {
      <div class="at-modal-backdrop" (click)="modalAberto.set(false)">
        <div class="at-modal at-modal--xl" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <div>
              <h3 class="at-modal-title">{{ editId() ? 'Editar avaliação' : 'Montador de avaliação' }}</h3>
              <p style="margin:2px 0 0;font-size:0.8rem;color:var(--ink-500)">Defina os dados do cabeçalho, selecione questões, ordene e ajuste as pontuações.</p>
            </div>
            <button type="button" class="at-modal-close" aria-label="Fechar" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-grid">
                <div class="at-form-full">
                  <label class="at-form-label" for="am-titulo">Título da avaliação *</label>
                  <input id="am-titulo" type="text" formControlName="titulo" class="at-input" placeholder="Ex.: AV2 - Programação Orientada a Objetos">
                  @if (form.controls.titulo.touched && form.controls.titulo.invalid) {
                    <span class="at-field-error">Informe um título com pelo menos 3 caracteres.</span>
                  }
                </div>
                <div>
                  <label class="at-form-label" for="am-curso">Curso *</label>
                  <select id="am-curso" formControlName="cursoId" class="at-select" (change)="onCursoChange()">
                    <option [ngValue]="0" disabled>Selecione o curso...</option>
                    @for (c of cursosModal(); track c.id) {
                      <option [ngValue]="c.id">{{ c.nome }}{{ !c.ativo ? ' (Inativo)' : '' }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="at-form-label" for="am-disc">Disciplina *</label>
                  <select id="am-disc" formControlName="disciplinaId" class="at-select" (change)="onDisciplinaChange()">
                    <option [ngValue]="0" disabled>Selecione a disciplina...</option>
                    @for (d of disciplinasModalPermitidas(); track d.id) {
                      <option [ngValue]="d.id">{{ d.nome }}</option>
                    }
                  </select>
                  @if (form.controls.cursoId.value > 0 && disciplinasModalPermitidas().length === 0) {
                    <span class="at-field-hint">Você não possui disciplinas vinculadas neste curso.</span>
                  }
                </div>
                <div>
                  <label class="at-form-label" for="am-tipo">Tipo de avaliação *</label>
                  <select id="am-tipo" formControlName="tipo" class="at-select">
                    <option value="AV1">AV1</option>
                    <option value="AV2">AV2</option>
                    <option value="FINAL">Prova Final</option>
                    <option value="SEGUNDA_CHAMADA">2ª Chamada</option>
                    <option value="SIMULADO">Simulado</option>
                  </select>
                </div>
                <div>
                  <label class="at-form-label" for="am-sem">Semestre *</label>
                  <input id="am-sem" type="text" formControlName="semestre" class="at-input" placeholder="Ex.: 2026.2">
                </div>
                <div>
                  <label class="at-form-label" for="am-doc">Docente responsável *</label>
                  <input id="am-doc" type="text" formControlName="docente" class="at-input">
                </div>
                <div>
                  <label class="at-form-label" for="am-data">Data de aplicação *</label>
                  <input id="am-data" type="date" formControlName="dataAplicacao" class="at-input">
                </div>
                <div class="at-form-full">
                  <label class="at-form-label" for="am-tpl">Template institucional (PDF)</label>
                  <select id="am-tpl" formControlName="templateId" class="at-select">
                    <option [ngValue]="null">Cabeçalho padrão AvaliaTech</option>
                    @for (t of templatesModal(); track t.id) {
                      <option [ngValue]="t.id">{{ t.nome }}{{ !t.ativo ? ' (Inativo)' : '' }} ({{ t.instituicao }})</option>
                    }
                  </select>
                </div>
                <div class="at-form-full">
                  <label class="at-form-label" for="am-instr">Instruções da prova</label>
                  <textarea id="am-instr" formControlName="instrucoes" rows="2" class="at-textarea" placeholder="Orientações gerais exibidas no cabeçalho do PDF..."></textarea>
                </div>
              </div>

              <!-- Smart 2-Column Question Composer -->
              <div class="at-composer-split">
                <!-- Left: Question Bank Picker -->
                <div class="at-composer-pane">
                  <div class="at-composer-toolbar">
                    <label class="at-form-label" style="margin:0">
                      Banco da disciplina ({{ questoesFiltradasModal().length }})
                    </label>
                    @if (questoesDisponiveis().length > 0) {
                      <button
                        type="button"
                        class="at-btn at-btn--outline at-btn--sm"
                        style="height:30px;padding:0 10px;font-size:0.78rem"
                        (click)="sortearQuestoes()"
                      >
                        Sortear até 5
                      </button>
                    }
                  </div>

                  @if (questoesDisponiveis().length > 0) {
                    <div class="at-composer-filters">
                      <input
                        type="search"
                        [ngModel]="buscaQuestaoModal()"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="buscaQuestaoModal.set($event)"
                        class="at-input"
                        style="height:34px;font-size:0.83rem;flex:1 1 140px"
                        placeholder="Filtrar enunciado..."
                      >
                      <select
                        [ngModel]="filtroTipoModal()"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="filtroTipoModal.set($event)"
                        class="at-select"
                        style="height:34px;font-size:0.82rem;width:auto;min-width:110px"
                      >
                        <option value="">Todos tipos</option>
                        <option value="MULTIPLA_ESCOLHA">Objetiva</option>
                        <option value="ABERTA">Aberta</option>
                      </select>
                      <select
                        [ngModel]="filtroDifModal()"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="filtroDifModal.set($event)"
                        class="at-select"
                        style="height:34px;font-size:0.82rem;width:auto;min-width:100px"
                      >
                        <option value="">Qualquer nível</option>
                        <option value="FACIL">Fácil</option>
                        <option value="MEDIA">Média</option>
                        <option value="DIFICIL">Difícil</option>
                      </select>
                    </div>
                  }

                  @if (carregandoQuestoes()) {
                    <div class="at-composer-list">
                      <div class="at-skeleton" style="height:44px"></div>
                      <div class="at-skeleton" style="height:44px"></div>
                    </div>
                  } @else if (questoesDisponiveis().length === 0) {
                    <div class="at-composer-list" style="padding:24px;text-align:center;color:var(--ink-500);font-size:0.85rem">
                      Selecione um curso e uma disciplina com questões cadastradas para adicioná-las à prova.
                    </div>
                  } @else if (questoesFiltradasModal().length === 0) {
                    <div class="at-composer-list" style="padding:20px;text-align:center;color:var(--ink-500);font-size:0.84rem">
                      Nenhuma questão corresponde ao filtro interno.
                    </div>
                  } @else {
                    <div class="at-composer-list">
                      @for (q of questoesFiltradasModal(); track q.id) {
                        <label class="at-picker-item" [class.is-selected]="isQuestaoSelecionada(q.id)">
                          <input type="checkbox" [checked]="isQuestaoSelecionada(q.id)" (change)="toggleQuestao(q)">
                          <div style="min-width:0;flex:1">
                            <div class="at-picker-text">{{ q.enunciado.length > 105 ? q.enunciado.slice(0, 105) + '…' : q.enunciado }}</div>
                            <div class="at-picker-meta">
                              <span class="at-badge" [class]="q.tipo === 'MULTIPLA_ESCOLHA' ? 'at-badge at-badge--purple' : 'at-badge at-badge--blue'" style="padding:3px 8px;font-size:0.71rem">
                                {{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'Objetiva' : 'Aberta' }}
                              </span>
                              <span class="at-badge" [class]="difClass(q.dificuldade)" style="padding:3px 8px;font-size:0.71rem">
                                {{ difLabel(q.dificuldade) }}
                              </span>
                            </div>
                          </div>
                        </label>
                      }
                    </div>
                  }
                </div>

                <!-- Right: Exam Sheet Outline & Balance -->
                <div class="at-composer-pane">
                  <div class="at-composer-toolbar">
                    <label class="at-form-label" style="margin:0">
                      Caderno da prova ({{ selecionadas().length }})
                    </label>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      @if (selecionadas().length > 0) {
                        <button
                          type="button"
                          class="at-btn at-btn--outline at-btn--sm"
                          style="height:30px;padding:0 10px;font-size:0.78rem"
                          (click)="distribuirPontos(10)"
                          title="Divide 10,0 pontos igualmente entre as questões selecionadas"
                        >
                          Distribuir 10 pts
                        </button>
                      }
                      <span class="at-badge at-badge--blue at-tabular">Total: {{ totalPontos() | number:'1.1-2' }} pts</span>
                    </div>
                  </div>

                  @if (selecionadas().length > 0) {
                    <div class="at-balance-box">
                      <div class="at-ratio-legend" style="font-size:0.76rem">
                        <span>Equilíbrio de dificuldade</span>
                        <span class="at-tabular">
                          Fácil {{ equilibrio().facil }} / Média {{ equilibrio().media }} / Difícil {{ equilibrio().dificil }}
                        </span>
                      </div>
                      <div class="at-ratio-track">
                        <span class="at-ratio-seg--green" [style.width.%]="equilibrio().pctFacil"></span>
                        <span class="at-ratio-seg--amber" [style.width.%]="equilibrio().pctMedia"></span>
                        <span class="at-ratio-seg--red" [style.width.%]="equilibrio().pctDificil"></span>
                      </div>
                    </div>

                    <div class="at-composer-list">
                      @for (item of selecionadas(); track item.questaoId; let i = $index; let last = $last) {
                        <div class="at-outline-item">
                          <div class="at-order-controls">
                            <button type="button" class="at-order-btn" [disabled]="i === 0" (click)="moverSelecionada(i, -1)" title="Subir questão" aria-label="Subir questão">&#9650;</button>
                            <button type="button" class="at-order-btn" [disabled]="last" (click)="moverSelecionada(i, 1)" title="Descer questão" aria-label="Descer questão">&#9660;</button>
                          </div>
                          <strong class="at-tabular" style="min-width:24px;font-size:0.84rem;color:var(--navy-900)">#{{ i + 1 }}</strong>
                          <span style="flex:1;font-size:0.83rem;line-height:1.35;color:var(--ink-900);min-width:0">
                            {{ item.enunciado.length > 76 ? item.enunciado.slice(0, 76) + '…' : item.enunciado }}
                          </span>
                          <input
                            type="number"
                            step="0.1"
                            min="0.1"
                            max="999.99"
                            [ngModel]="item.valor"
                            [ngModelOptions]="{ standalone: true }"
                            (ngModelChange)="atualizarValor(item.questaoId, $event)"
                            class="at-input at-tabular"
                            style="width:76px;height:32px;padding:0 8px;font-size:0.84rem"
                            aria-label="Pontuação da questão"
                          >
                          <button type="button" class="at-action-btn at-action-btn--delete" style="width:28px;height:28px" title="Remover" (click)="removerSelecionada(item.questaoId)">&times;</button>
                        </div>
                      }
                    </div>
                  } @else {
                    <div class="at-composer-list" style="padding:32px 20px;text-align:center;color:var(--ink-500);font-size:0.85rem">
                      Marque questões no painel ao lado ou clique em <strong>Sortear até 5</strong> para montar o caderno da prova.
                    </div>
                  }
                </div>
              </div>
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="modalAberto.set(false)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando() || carregandoQuestoes()">
                {{ salvando() ? 'Salvando...' : (editId() ? 'Salvar alterações' : 'Criar avaliação') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Editorial Details Modal -->
    @if (detalhe(); as av) {
      <div class="at-modal-backdrop" (click)="detalhe.set(null)">
        <div class="at-modal at-modal--lg" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <div>
              <h3 class="at-modal-title">{{ av.titulo }}</h3>
              <p style="margin:2px 0 0;font-size:0.8rem;color:var(--ink-500)">{{ av.cursoNome }} &mdash; {{ av.disciplinaNome }}</p>
            </div>
            <button type="button" class="at-modal-close" aria-label="Fechar" (click)="detalhe.set(null)">&times;</button>
          </div>
          <div class="at-modal-body">
            <div class="at-paper-sheet">
              <div class="at-paper-header">
                <div>
                  <span class="at-badge" [class]="tipoBadgeClass(av.tipo)">{{ tipoLabel(av.tipo) }}</span>
                  <div style="font-size:0.84rem;color:var(--ink-700);margin-top:6px">
                    Docente: <strong>{{ av.docente }}</strong> &mdash; Semestre {{ av.semestre }}
                  </div>
                </div>
                <div style="text-align:right">
                  <div class="at-tabular" style="font-family:var(--font-display);font-size:1.15rem;font-weight:800;color:var(--navy-900)">
                    {{ av.pontuacaoTotal | number:'1.1-2' }} pts
                  </div>
                  <div class="at-tabular" style="font-size:0.79rem;color:var(--ink-500)">
                    Aplicação em {{ av.dataAplicacao | date:'dd/MM/yyyy' }}
                  </div>
                </div>
              </div>

              @if (av.instrucoes) {
                <div style="padding:10px 12px;border-radius:9px;background:#f3f7ff;border:1px solid #d5e5ff;font-size:0.86rem;color:var(--ink-700);margin-bottom:14px">
                  <strong style="color:var(--brand-700);display:block;font-size:0.78rem;margin-bottom:2px">Instruções</strong>
                  {{ av.instrucoes }}
                </div>
              }

              <div style="font-size:0.8rem;color:var(--ink-500);margin-bottom:10px">
                Template: <strong style="color:var(--ink-900)">{{ av.templateNome || 'Cabeçalho padrão AvaliaTech' }}</strong>
                &mdash; {{ av.itens.length }} questão(ões) ordenadas
              </div>

              <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:10px">
                @for (it of av.itens; track it.questaoId) {
                  <li style="font-size:0.9rem;line-height:1.5;color:var(--ink-900)">
                    <strong class="at-tabular" style="color:var(--brand-700)">({{ it.valor | number:'1.1-2' }} pts)</strong>
                    {{ it.enunciado }}
                  </li>
                }
              </ol>
            </div>
          </div>
          <div class="at-modal-footer">
            @if (!auth.isAdmin()) {
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="duplicarDoDetalhe(av)">Duplicar</button>
            }
            <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="visualizarPdf(av)">Visualizar PDF</button>
            <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="baixarPdf(av)">Baixar PDF</button>
            <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="detalhe.set(null)">Fechar</button>
          </div>
        </div>
      </div>
    }

    <!-- Live PDF Preview Modal -->
    @if (pdfPreviewAvaliacao(); as avPdf) {
      <div class="at-modal-backdrop" (click)="fecharPreviewPdf()">
        <div class="at-modal at-modal--xl" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <div>
              <h3 class="at-modal-title">Pré-visualização do PDF &mdash; {{ avPdf.titulo }}</h3>
              <p style="margin:2px 0 0;font-size:0.8rem;color:var(--ink-500)">{{ avPdf.disciplinaNome }} · {{ avPdf.pontuacaoTotal | number:'1.1-2' }} pts</p>
            </div>
            <button type="button" class="at-modal-close" aria-label="Fechar" (click)="fecharPreviewPdf()">&times;</button>
          </div>
          <div class="at-modal-body" style="padding:16px 20px">
            @if (carregandoPdf()) {
              <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:420px;gap:12px;color:var(--ink-500)">
                <span class="at-spinner" style="border-color:rgba(20,99,232,0.2);border-top-color:var(--brand-600);width:28px;height:28px;border-width:3px"></span>
                <span>Gerando documento A4...</span>
              </div>
            } @else if (pdfPreviewUrl(); as safeUrl) {
              <iframe class="at-pdf-frame" [src]="safeUrl" title="Pré-visualização do PDF da avaliação"></iframe>
            }
          </div>
          <div class="at-modal-footer">
            <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="baixarPdf(avPdf)">Baixar arquivo PDF</button>
            <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="fecharPreviewPdf()">Fechar</button>
          </div>
        </div>
      </div>
    }
  `
})
export class AvaliacoesComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  private readonly service = inject(AvaliacaoService);
  private readonly confirm = inject(ConfirmService);
  private readonly cursoService = inject(CursoService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly questaoService = inject(QuestaoService);
  private readonly templateService = inject(TemplateService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly carregandoQuestoes = signal(false);
  readonly salvando = signal(false);
  readonly modalAberto = signal(false);
  readonly editId = signal<number | null>(null);
  readonly editandoAvaliacao = signal<Avaliacao | null>(null);
  readonly detalhe = signal<Avaliacao | null>(null);

  readonly pdfPreviewAvaliacao = signal<Avaliacao | null>(null);
  readonly pdfPreviewUrl = signal<SafeResourceUrl | null>(null);
  readonly carregandoPdf = signal(false);
  private pdfRawObjectUrl: string | null = null;

  readonly cursos = signal<Curso[]>([]);
  readonly todasDisciplinas = signal<Disciplina[]>([]);
  readonly disciplinasDoCurso = signal<Disciplina[]>([]);
  readonly questoesDisponiveis = signal<Questao[]>([]);
  readonly todosTemplates = signal<TemplateAvaliacao[]>([]);
  readonly selecionadas = signal<SelectedQuestao[]>([]);
  readonly pagina = signal<PageResponse<Avaliacao>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  readonly buscaQuestaoModal = signal('');
  readonly filtroTipoModal = signal('');
  readonly filtroDifModal = signal('');
  readonly filtroCursoSelecionado = signal('');

  readonly cursosModal = computed(() => {
    const curId = this.editandoAvaliacao()?.cursoId;
    const list = this.cursos();
    return list.filter(c => c.ativo || c.id === curId);
  });

  readonly disciplinasModalPermitidas = computed(() => {
    const lista = this.disciplinasDoCurso();
    const isAdmin = this.auth.isAdmin();
    const ids = this.auth.currentUser()?.disciplinaIds ?? [];
    if (isAdmin) return lista;
    return lista.filter(d => ids.includes(d.id));
  });

  readonly templatesModal = computed(() => {
    const curTplId = this.editandoAvaliacao()?.templateId;
    const list = this.todosTemplates();
    return list.filter(t => t.ativo || t.id === curTplId);
  });

  readonly totalTemplatesAtivos = computed(() => this.todosTemplates().filter(t => t.ativo).length);

  readonly disciplinasFiltro = computed(() => {
    const cursoId = Number(this.filtroCursoSelecionado());
    const todas = this.todasDisciplinas();
    if (!cursoId) return todas;
    return todas.filter(d => (d.cursos?.some(c => c.id === cursoId) ?? false) || d.cursoId === cursoId);
  });

  readonly mediaQuestoesPagina = computed(() => {
    const itens = this.pagina().content;
    if (!itens.length) return 0;
    return itens.reduce((acc, a) => acc + a.totalQuestoes, 0) / itens.length;
  });

  readonly mediaPontuacaoPagina = computed(() => {
    const itens = this.pagina().content;
    if (!itens.length) return 0;
    return itens.reduce((acc, a) => acc + Number(a.pontuacaoTotal || 0), 0) / itens.length;
  });

  readonly questoesFiltradasModal = computed(() => {
    const list = this.questoesDisponiveis();
    const q = this.buscaQuestaoModal().trim().toLowerCase();
    const tipo = this.filtroTipoModal();
    const dif = this.filtroDifModal();
    return list.filter(item => {
      if (tipo && item.tipo !== tipo) return false;
      if (dif && item.dificuldade !== dif) return false;
      if (q && !item.enunciado.toLowerCase().includes(q)) return false;
      return true;
    });
  });

  readonly totalPontos = computed(() => this.selecionadas().reduce((acc, item) => acc + (Number(item.valor) || 0), 0));

  readonly equilibrio = computed(() => {
    const items = this.selecionadas();
    const disponiveis = this.questoesDisponiveis();
    const total = items.length;
    if (!total) {
      return { facil: 0, media: 0, dificil: 0, pctFacil: 0, pctMedia: 0, pctDificil: 0 };
    }
    const mapDif = new Map<number, NivelDificuldade>();
    disponiveis.forEach(q => mapDif.set(q.id, q.dificuldade));

    let facil = 0;
    let media = 0;
    let dificil = 0;
    for (const it of items) {
      const d = it.dificuldade ?? mapDif.get(it.questaoId);
      if (d === 'FACIL') facil++;
      else if (d === 'DIFICIL') dificil++;
      else media++;
    }
    return {
      facil,
      media,
      dificil,
      pctFacil: Math.round((facil / total) * 100),
      pctMedia: Math.round((media / total) * 100),
      pctDificil: Math.round((dificil / total) * 100)
    };
  });

  filtroQ = '';
  filtroCursoId = '';
  filtroDisciplinaId = '';
  filtroTipo = '';
  sortBy = 'id';
  sortDir: 'asc' | 'desc' = 'desc';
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
    this.auth.refreshSession().subscribe({ error: () => {} });
    this.cursoService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.cursos.set(r.content) });
    this.disciplinaService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.todasDisciplinas.set(r.content) });
    this.templateService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.todosTemplates.set(r.content) });
    this.route.queryParamMap.subscribe(params => {
      const q = params.get('q');
      if (q !== null) this.filtroQ = q;
      if (params.get('novo') === 'true' && !this.auth.isAdmin()) this.abrirNovo();
      this.carregar();
    });
  }

  ngOnDestroy(): void {
    this.revogarPdfUrl();
  }

  carregar(): void {
    this.loading.set(true);
    this.service.listar({
      cursoId: this.filtroCursoId || null,
      disciplinaId: this.filtroDisciplinaId || null,
      tipo: this.filtroTipo,
      q: this.filtroQ,
      page: this.page,
      size: this.size,
      sortBy: this.sortBy,
      sortDir: this.sortDir
    }).subscribe({
      next: res => { this.pagina.set(res); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  temFiltrosAtivos(): boolean {
    return Boolean(this.filtroQ.trim() || this.filtroCursoId || this.filtroDisciplinaId || this.filtroTipo);
  }

  onFiltroCursoChange(): void {
    this.filtroCursoSelecionado.set(this.filtroCursoId);
    this.filtroDisciplinaId = '';
    this.buscar();
  }

  ordenacaoAtual(): string {
    return `${this.sortBy}:${this.sortDir}`;
  }

  aplicarOrdenacaoSelect(val: string): void {
    const [campo, dir] = val.split(':');
    this.sortBy = campo || 'id';
    this.sortDir = dir === 'asc' ? 'asc' : 'desc';
    this.page = 0;
    this.carregar();
  }

  alternarOrdenacao(campo: string): void {
    if (this.sortBy === campo) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = campo;
      this.sortDir = campo === 'titulo' || campo === 'tipo' ? 'asc' : 'desc';
    }
    this.page = 0;
    this.carregar();
  }

  sortIcon(campo: string): string {
    if (this.sortBy !== campo) return '⇅';
    return this.sortDir === 'asc' ? '↑' : '↓';
  }

  buscar(): void { this.page = 0; this.carregar(); }

  limpar(): void {
    this.filtroQ = '';
    this.filtroCursoId = '';
    this.filtroCursoSelecionado.set('');
    this.filtroDisciplinaId = '';
    this.filtroTipo = '';
    this.sortBy = 'id';
    this.sortDir = 'desc';
    this.page = 0;
    this.carregar();
  }

  mudarPagina(p: number): void { this.page = p; this.carregar(); }
  mudarTamanho(s: number): void { this.size = s; this.page = 0; this.carregar(); }

  abrirNovo(): void {
    this.editId.set(null);
    this.editandoAvaliacao.set(null);
    this.disciplinasDoCurso.set([]);
    this.questoesDisponiveis.set([]);
    this.selecionadas.set([]);
    this.resetFiltrosModal();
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

  duplicar(av: Avaliacao): void {
    this.editId.set(null);
    this.editandoAvaliacao.set(null);
    this.resetFiltrosModal();
    this.disciplinasDoCurso.set([]);
    this.questoesDisponiveis.set([]);
    this.selecionadas.set(
      av.itens.map(it => ({
        questaoId: it.questaoId,
        enunciado: it.enunciado || `Questão #${it.questaoId}`,
        valor: Number(it.valor),
        tipo: it.tipo,
        dificuldade: it.dificuldade
      }))
    );
    this.carregandoQuestoes.set(true);

    const cursoAtivo = this.cursos().some(c => c.id === av.cursoId && c.ativo);
    const tplAtivo = av.templateId ? this.todosTemplates().some(t => t.id === av.templateId && t.ativo) : false;

    this.form.reset({
      titulo: `${av.titulo} (Cópia)`.slice(0, 160),
      cursoId: cursoAtivo ? av.cursoId : 0,
      disciplinaId: cursoAtivo ? av.disciplinaId : 0,
      tipo: av.tipo,
      semestre: av.semestre,
      docente: av.docente,
      dataAplicacao: formatLocalDateIso(),
      templateId: tplAtivo ? (av.templateId ?? null) : null,
      instrucoes: av.instrucoes || ''
    });

    this.modalAberto.set(true);

    if (cursoAtivo) {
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
    } else {
      this.selecionadas.set([]);
      this.carregandoQuestoes.set(false);
    }
    this.toast.info('Estrutura copiada. Ajuste título, data ou questões e salve.');
  }

  duplicarDoDetalhe(av: Avaliacao): void {
    this.detalhe.set(null);
    this.duplicar(av);
  }

  abrirEditar(av: Avaliacao): void {
    this.editId.set(av.id);
    this.editandoAvaliacao.set(av);
    this.resetFiltrosModal();
    this.disciplinasDoCurso.set([]);
    this.questoesDisponiveis.set([]);
    this.selecionadas.set(
      av.itens.map(it => ({
        questaoId: it.questaoId,
        enunciado: it.enunciado || `Questão #${it.questaoId}`,
        valor: Number(it.valor),
        tipo: it.tipo,
        dificuldade: it.dificuldade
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
    this.resetFiltrosModal();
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
    this.resetFiltrosModal();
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
      return [...list, {
        questaoId: q.id,
        enunciado: q.enunciado,
        valor: 2.0,
        tipo: q.tipo,
        dificuldade: q.dificuldade
      }];
    });
  }

  sortearQuestoes(): void {
    const jaSelecionadas = new Set(this.selecionadas().map(s => s.questaoId));
    const candidatas = this.questoesFiltradasModal().filter(q => !jaSelecionadas.has(q.id));
    if (candidatas.length === 0) {
      this.toast.info('Todas as questões filtradas já foram adicionadas.');
      return;
    }
    const embaralhadas = [...candidatas].sort(() => Math.random() - 0.5).slice(0, 5);
    this.selecionadas.update(list => [
      ...list,
      ...embaralhadas.map(q => ({
        questaoId: q.id,
        enunciado: q.enunciado,
        valor: 2.0,
        tipo: q.tipo,
        dificuldade: q.dificuldade
      }))
    ]);
    this.distribuirPontos(10);
    this.toast.success(`${embaralhadas.length} questão(ões) sorteada(s) e pontuação ajustada para 10 pontos.`);
  }

  distribuirPontos(totalAlvo: number): void {
    this.selecionadas.update(list => {
      const n = list.length;
      if (n === 0) return list;
      const base = Math.floor((totalAlvo / n) * 100) / 100;
      const resto = Math.round((totalAlvo - base * (n - 1)) * 100) / 100;
      return list.map((item, idx) => ({
        ...item,
        valor: idx === n - 1 ? Math.max(0.1, resto) : Math.max(0.1, base)
      }));
    });
  }

  moverSelecionada(idx: number, delta: number): void {
    const novoIdx = idx + delta;
    this.selecionadas.update(list => {
      if (novoIdx < 0 || novoIdx >= list.length) return list;
      const copy = [...list];
      const [moved] = copy.splice(idx, 1);
      copy.splice(novoIdx, 0, moved);
      return copy;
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
        this.toast.success(id ? 'Avaliação atualizada.' : 'Avaliação criada com sucesso.');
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
        this.toast.success('Avaliação excluída.');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao excluir avaliação.')
    });
  }

  visualizarPdf(av: Avaliacao): void {
    this.detalhe.set(null);
    this.revogarPdfUrl();
    this.pdfPreviewAvaliacao.set(av);
    this.pdfPreviewUrl.set(null);
    this.carregandoPdf.set(true);
    this.service.baixarPdf(av.id).subscribe({
      next: blob => {
        const pdfBlob = new Blob([blob], { type: 'application/pdf' });
        this.pdfRawObjectUrl = URL.createObjectURL(pdfBlob);
        this.pdfPreviewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.pdfRawObjectUrl));
        this.carregandoPdf.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.carregandoPdf.set(false);
        this.pdfPreviewAvaliacao.set(null);
        notifyApiError(this.toast, err, 'Erro ao gerar pré-visualização do PDF.');
      }
    });
  }

  fecharPreviewPdf(): void {
    this.pdfPreviewAvaliacao.set(null);
    this.pdfPreviewUrl.set(null);
    this.revogarPdfUrl();
  }

  baixarPdf(av: Avaliacao): void {
    this.service.baixarPdf(av.id).subscribe({
      next: blob => {
        triggerBlobDownload(blob, `${av.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
        this.toast.success('PDF gerado com sucesso.');
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao gerar PDF.')
    });
  }

  tipoLabel(t: TipoAvaliacao): string {
    switch (t) {
      case 'FINAL': return 'Final';
      case 'SEGUNDA_CHAMADA': return '2ª Chamada';
      case 'SIMULADO': return 'Simulado';
      default: return t;
    }
  }

  tipoBadgeClass(t: TipoAvaliacao): string {
    switch (t) {
      case 'FINAL': return 'at-badge at-badge--green';
      case 'SEGUNDA_CHAMADA': return 'at-badge at-badge--amber';
      case 'SIMULADO': return 'at-badge at-badge--purple';
      case 'AV1': return 'at-badge at-badge--slate';
      default: return 'at-badge at-badge--blue';
    }
  }

  difLabel(d: NivelDificuldade): string {
    return d === 'FACIL' ? 'Fácil' : d === 'MEDIA' ? 'Média' : 'Difícil';
  }

  difClass(d: NivelDificuldade): string {
    return d === 'FACIL' ? 'at-badge at-badge--green' : d === 'MEDIA' ? 'at-badge at-badge--amber' : 'at-badge at-badge--red';
  }

  private resetFiltrosModal(): void {
    this.buscaQuestaoModal.set('');
    this.filtroTipoModal.set('');
    this.filtroDifModal.set('');
  }

  private revogarPdfUrl(): void {
    if (this.pdfRawObjectUrl) {
      URL.revokeObjectURL(this.pdfRawObjectUrl);
      this.pdfRawObjectUrl = null;
    }
  }
}
