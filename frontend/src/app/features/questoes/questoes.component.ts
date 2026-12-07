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
          <p class="at-page-subtitle">Organize, revise e reutilize questões abertas e objetivas por disciplina</p>
        </div>
      </div>

      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <div class="at-segmented" role="group" aria-label="Modo de visualização">
          <button
            type="button"
            class="at-segmented-btn"
            [class.is-active]="modoVisao() === 'cards'"
            (click)="modoVisao.set('cards')"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
            Cartões
          </button>
          <button
            type="button"
            class="at-segmented-btn"
            [class.is-active]="modoVisao() === 'tabela'"
            (click)="modoVisao.set('tabela')"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            Tabela
          </button>
        </div>
        @if (!auth.isAdmin()) {
          <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">Nova questão</button>
        }
      </div>
    </div>

    @if (auth.isAdmin()) {
      <div class="at-notice">
        <strong>Modo consulta (Administrador):</strong> você pode consultar todo o banco de questões; o cadastro, organização e edição de questões são exclusivos do perfil Professor (Autor).
      </div>
    } @else {
      <div class="at-notice">
        <strong>Permissão de Professor (Autor):</strong> você pode cadastrar e organizar questões nas disciplinas vinculadas ao seu perfil
        ({{ disciplinasPermitidas().length }} disciplina(s)) e editar ou excluir suas próprias questões ainda não vinculadas a provas.
      </div>
    }

    <!-- Unified Structural Metric Strip -->
    <section class="at-metric-strip" aria-label="Resumo do banco de questões">
      <div class="at-metric-strip-items">
        <div class="at-metric-item">
          <span class="at-metric-value at-tabular">{{ resumo().total }}</span>
          <span class="at-metric-label">Total no banco</span>
        </div>
        <div class="at-metric-item">
          <span class="at-metric-value at-tabular" style="color:var(--purple-600)">{{ resumo().multiplaEscolha }}</span>
          <span class="at-metric-label">Múltipla escolha</span>
        </div>
        <div class="at-metric-item">
          <span class="at-metric-value at-tabular" style="color:var(--brand-600)">{{ resumo().abertas }}</span>
          <span class="at-metric-label">Discursivas (abertas)</span>
        </div>
      </div>

      <div class="at-ratio-block">
        <div class="at-ratio-legend">
          <span>Composição do banco</span>
          <span class="at-tabular">
            {{ proporcaoResumo().pctMultipla }}% objetivas / {{ proporcaoResumo().pctAbertas }}% abertas
          </span>
        </div>
        <div class="at-ratio-track" role="img" [attr.aria-label]="proporcaoResumo().pctMultipla + '% múltipla escolha e ' + proporcaoResumo().pctAbertas + '% abertas'">
          <span class="at-ratio-seg--purple" [style.width.%]="proporcaoResumo().pctMultipla"></span>
          <span class="at-ratio-seg--blue" [style.width.%]="proporcaoResumo().pctAbertas"></span>
        </div>
      </div>
    </section>

    <!-- Filter Bar -->
    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label" for="q-busca">Buscar enunciado</label>
          <input id="q-busca" type="search" [(ngModel)]="filtroQ" name="q" class="at-input" placeholder="Palavras-chave do enunciado...">
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label" for="q-disc">Disciplina</label>
          <select id="q-disc" [(ngModel)]="filtroDisciplinaId" name="disciplinaId" class="at-select" (change)="buscar()">
            <option value="">{{ auth.isAdmin() ? 'Todas as disciplinas' : 'Minhas disciplinas' }}</option>
            @for (d of disciplinasPermitidas(); track d.id) {
              <option [value]="d.id">{{ d.nome }}</option>
            }
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select" style="flex-basis:165px">
          <label class="at-filter-label" for="q-tipo">Tipo</label>
          <select id="q-tipo" [(ngModel)]="filtroTipo" name="tipo" class="at-select" (change)="buscar()">
            <option value="">Todos</option>
            <option value="MULTIPLA_ESCOLHA">Múltipla escolha</option>
            <option value="ABERTA">Questão aberta</option>
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select" style="flex-basis:145px">
          <label class="at-filter-label" for="q-dif">Dificuldade</label>
          <select id="q-dif" [(ngModel)]="filtroDificuldade" name="dificuldade" class="at-select" (change)="buscar()">
            <option value="">Todas</option>
            <option value="FACIL">Fácil</option>
            <option value="MEDIA">Média</option>
            <option value="DIFICIL">Difícil</option>
          </select>
        </div>

        <div class="at-filter-field at-filter-field--select" style="flex-basis:160px">
          <label class="at-filter-label" for="q-sort">Ordenar por</label>
          <select id="q-sort" [ngModel]="ordenacaoAtual()" name="ordenacao" class="at-select" (ngModelChange)="aplicarOrdenacaoSelect($event)">
            <option value="id:desc">Mais recentes</option>
            <option value="id:asc">Mais antigas</option>
            <option value="dificuldade:asc">Dificuldade (A–Z)</option>
            <option value="tipo:asc">Tipo de questão</option>
          </select>
        </div>

        @if (!auth.isAdmin()) {
          <label class="at-toggle-pill" [class.is-active]="filtroSomenteMinhas">
            <input type="checkbox" [(ngModel)]="filtroSomenteMinhas" name="somenteMinhas" (change)="buscar()">
            <span>Somente minhas</span>
          </label>
        }

        <div class="at-filter-actions">
          <button type="submit" class="at-btn at-btn--primary">Filtrar</button>
          <button type="button" class="at-btn at-btn--outline" (click)="limpar()">Limpar</button>
        </div>
      </form>
    </section>

    <!-- Main Content Card (Cards or Table) -->
    <section class="at-card at-table-card">
      @if (loading()) {
        <div class="at-qcard-grid">
          @for (sk of [1, 2, 3, 4]; track sk) {
            <div class="at-qcard">
              <div class="at-skeleton" style="width:180px;height:20px"></div>
              <div class="at-skeleton" style="width:100%;height:52px"></div>
              <div class="at-skeleton" style="width:60%;height:16px"></div>
            </div>
          }
        </div>
      } @else if (pagina().content.length === 0) {
        <div class="at-empty-state">
          <div class="at-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <h3 class="at-empty-title">Nenhuma questão encontrada</h3>
          <p class="at-empty-desc">
            @if (temFiltrosAtivos()) {
              Nenhuma questão corresponde aos filtros aplicados. Limpe os filtros ou ajuste os termos de busca.
            } @else {
              Cadastre questões abertas ou de múltipla escolha para montar suas avaliações em PDF.
            }
          </p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
            @if (temFiltrosAtivos()) {
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="limpar()">Limpar filtros</button>
            }
            @if (!auth.isAdmin()) {
              <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="abrirNovo()">Criar primeira questão</button>
            }
          </div>
        </div>
      } @else if (modoVisao() === 'cards') {
        <div class="at-qcard-grid">
          @for (q of pagina().content; track q.id) {
            <article class="at-qcard">
              <div style="display:flex;flex-direction:column;gap:11px">
                <div class="at-qcard-head">
                  <div class="at-qcard-tags">
                    <span class="at-qcard-id at-tabular">#{{ q.id }}</span>
                    <span class="at-badge" [class]="q.tipo === 'MULTIPLA_ESCOLHA' ? 'at-badge at-badge--purple' : 'at-badge at-badge--blue'">
                      {{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'Múltipla escolha' : 'Aberta' }}
                    </span>
                    <span class="at-badge" [class]="difClass(q.dificuldade)">{{ difLabel(q.dificuldade) }}</span>
                    @if (q.utilizadaEmAvaliacao) {
                      <span class="at-badge at-badge--slate" title="Vinculada a uma ou mais avaliações">Em prova</span>
                    }
                  </div>
                </div>

                <p class="at-qcard-stem">{{ q.enunciado }}</p>

                @if (q.tipo === 'MULTIPLA_ESCOLHA' && q.alternativas.length > 0) {
                  <div class="at-qcard-alts">
                    @for (alt of q.alternativas.slice(0, 4); track alt.id ?? $index; let i = $index) {
                      <div class="at-qcard-alt-item" [class.is-correct]="alt.correta">
                        <span class="at-qcard-alt-letter">{{ letra(i) }})</span>
                        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ alt.texto }}</span>
                      </div>
                    }
                    @if (q.alternativas.length > 4) {
                      <span style="font-size:0.75rem;color:var(--ink-500);padding-left:24px">+ {{ q.alternativas.length - 4 }} alternativa(s)</span>
                    }
                  </div>
                } @else if (q.respostaEsperada) {
                  <div class="at-qcard-alts">
                    <span style="font-size:0.77rem;font-weight:600;color:var(--ink-500)">Referência de correção</span>
                    <span style="color:var(--ink-700);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ q.respostaEsperada }}</span>
                  </div>
                }
              </div>

              <div class="at-qcard-foot">
                <div style="min-width:0">
                  <div style="font-weight:600;color:var(--ink-900);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ q.disciplinaNome }}</div>
                  <div style="font-size:0.76rem;color:var(--ink-500)">{{ q.cursoNome }} &mdash; {{ q.autorNome }}</div>
                </div>

                <div class="at-action-group">
                  <button type="button" class="at-action-btn at-action-btn--view" title="Visualizar folha de prova" (click)="abrirDetalhe(q)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                  @if (!auth.isAdmin()) {
                    <button type="button" class="at-action-btn at-action-btn--dup" title="Duplicar questão" (click)="duplicar(q)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    </button>
                  }
                  @if (podeEditar(q)) {
                    <button type="button" class="at-action-btn at-action-btn--edit" title="Editar" (click)="abrirEditar(q)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button type="button" class="at-action-btn at-action-btn--delete" [title]="q.utilizadaEmAvaliacao ? 'Em uso em avaliação' : 'Excluir'" [disabled]="q.utilizadaEmAvaliacao" (click)="excluir(q)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                    </button>
                  }
                </div>
              </div>
            </article>
          }
        </div>
      } @else {
        <div class="at-table-wrap">
          <table class="at-table">
            <thead>
              <tr>
                <th style="width:74px">
                  <button type="button" class="at-sort-btn" (click)="alternarOrdenacao('id')">
                    ID
                    <span class="at-sort-indicator" [class.at-sort-indicator--idle]="sortBy !== 'id'">{{ sortIcon('id') }}</span>
                  </button>
                </th>
                <th>Enunciado</th>
                <th>Disciplina</th>
                <th style="width:150px">
                  <button type="button" class="at-sort-btn" (click)="alternarOrdenacao('tipo')">
                    Tipo
                    <span class="at-sort-indicator" [class.at-sort-indicator--idle]="sortBy !== 'tipo'">{{ sortIcon('tipo') }}</span>
                  </button>
                </th>
                <th style="width:120px">
                  <button type="button" class="at-sort-btn" (click)="alternarOrdenacao('dificuldade')">
                    Nível
                    <span class="at-sort-indicator" [class.at-sort-indicator--idle]="sortBy !== 'dificuldade'">{{ sortIcon('dificuldade') }}</span>
                  </button>
                </th>
                <th>Autor</th>
                <th class="text-end" style="width:155px">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (q of pagina().content; track q.id) {
                <tr>
                  <td class="at-tabular">#{{ q.id }}</td>
                  <td>
                    <span class="at-cell-primary">{{ q.enunciado.length > 95 ? q.enunciado.slice(0, 95) + '…' : q.enunciado }}</span>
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
                      {{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'Múltipla escolha' : 'Aberta' }}
                    </span>
                  </td>
                  <td>
                    <span class="at-badge" [class]="difClass(q.dificuldade)">{{ difLabel(q.dificuldade) }}</span>
                  </td>
                  <td>{{ q.autorNome }}</td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <button type="button" class="at-action-btn at-action-btn--view" title="Visualizar folha" (click)="abrirDetalhe(q)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </button>
                      @if (!auth.isAdmin()) {
                        <button type="button" class="at-action-btn at-action-btn--dup" title="Duplicar questão" (click)="duplicar(q)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                        </button>
                      }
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
              }
            </tbody>
          </table>
        </div>
      }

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

    <!-- Create / Edit Modal -->
    @if (modalAberto()) {
      <div class="at-modal-backdrop" (click)="modalAberto.set(false)">
        <div class="at-modal at-modal--lg" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">{{ editId() ? 'Editar questão #' + editId() : 'Nova questão' }}</h3>
            <button type="button" class="at-modal-close" aria-label="Fechar" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-group">
                <label class="at-form-label" for="qm-disc">Disciplina *</label>
                <select id="qm-disc" formControlName="disciplinaId" class="at-select">
                  <option [ngValue]="0" disabled>Selecione a disciplina...</option>
                  @for (d of disciplinasPermitidas(); track d.id) {
                    <option [ngValue]="d.id">{{ d.nome }} ({{ d.cursoNome }})</option>
                  }
                </select>
                @if (editandoQuestaoEmUso()) {
                  <span class="at-field-hint">A disciplina fica bloqueada enquanto esta questão estiver vinculada a uma avaliação.</span>
                } @else if (form.controls.disciplinaId.touched && form.controls.disciplinaId.invalid) {
                  <span class="at-field-error">Selecione a disciplina da questão.</span>
                }
              </div>

              <div class="at-form-group">
                <span class="at-form-label">Formato da questão *</span>
                <div class="at-choice-grid">
                  <button
                    type="button"
                    class="at-choice-card"
                    [class.is-selected]="form.controls.tipo.value === 'MULTIPLA_ESCOLHA'"
                    (click)="selecionarTipo('MULTIPLA_ESCOLHA')"
                  >
                    <div>
                      <strong>Múltipla escolha</strong>
                      <small>Alternativas A, B, C... com 1 resposta correta</small>
                    </div>
                  </button>
                  <button
                    type="button"
                    class="at-choice-card"
                    [class.is-selected]="form.controls.tipo.value === 'ABERTA'"
                    (click)="selecionarTipo('ABERTA')"
                  >
                    <div>
                      <strong>Questão aberta</strong>
                      <small>Resposta discursiva com linhas pautadas no PDF</small>
                    </div>
                  </button>
                </div>
              </div>

              <div class="at-form-group">
                <span class="at-form-label">Nível de dificuldade *</span>
                <div class="at-choice-grid at-choice-grid--3">
                  <button type="button" class="at-choice-card" [class.is-selected]="form.controls.dificuldade.value === 'FACIL'" (click)="form.controls.dificuldade.setValue('FACIL')">
                    <div><strong>Fácil</strong><small>Conceito direto</small></div>
                  </button>
                  <button type="button" class="at-choice-card" [class.is-selected]="form.controls.dificuldade.value === 'MEDIA'" (click)="form.controls.dificuldade.setValue('MEDIA')">
                    <div><strong>Média</strong><small>Aplicação prática</small></div>
                  </button>
                  <button type="button" class="at-choice-card" [class.is-selected]="form.controls.dificuldade.value === 'DIFICIL'" (click)="form.controls.dificuldade.setValue('DIFICIL')">
                    <div><strong>Difícil</strong><small>Análise aprofundada</small></div>
                  </button>
                </div>
              </div>

              <div class="at-form-group">
                <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px">
                  <label class="at-form-label" for="qm-enunciado" style="margin:0">Enunciado *</label>
                  <span class="at-tabular" style="font-size:0.76rem;color:var(--ink-500)">{{ form.controls.enunciado.value.length }} / 3000</span>
                </div>
                <textarea id="qm-enunciado" formControlName="enunciado" rows="4" class="at-textarea" placeholder="Escreva o enunciado exatamente como deve aparecer na prova..."></textarea>
                @if (form.controls.enunciado.touched && form.controls.enunciado.invalid) {
                  <span class="at-field-error">O enunciado deve ter entre 5 e 3000 caracteres.</span>
                }
              </div>

              @if (form.controls.tipo.value === 'ABERTA') {
                <div class="at-form-group">
                  <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px">
                    <label class="at-form-label" for="qm-resp" style="margin:0">Resposta esperada / critério de correção</label>
                    <span class="at-tabular" style="font-size:0.76rem;color:var(--ink-500)">{{ form.controls.respostaEsperada.value.length }} / 2000</span>
                  </div>
                  <textarea id="qm-resp" formControlName="respostaEsperada" rows="3" class="at-textarea" placeholder="Referência de correção para o docente (não aparece no PDF do aluno)..."></textarea>
                  @if (form.controls.respostaEsperada.touched && form.controls.respostaEsperada.invalid) {
                    <span class="at-field-error">Máximo de 2000 caracteres.</span>
                  }
                </div>
              } @else {
                <div class="at-form-group">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px;flex-wrap:wrap">
                    <span class="at-form-label" style="margin:0">Alternativas (clique na letra para definir o gabarito) *</span>
                    <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="adicionarAlternativa()" [disabled]="alternativasArray.length >= 8">
                      + Alternativa
                    </button>
                  </div>

                  <div formArrayName="alternativas" style="display:flex;flex-direction:column;gap:8px">
                    @for (ctrl of alternativasArray.controls; track $index; let idx = $index) {
                      <div [formGroupName]="idx" class="at-alt-editor-row" [class.is-correct]="ctrl.get('correta')?.value">
                        <button
                          type="button"
                          class="at-alt-letter-badge"
                          (click)="marcarCorreta(idx)"
                          [title]="ctrl.get('correta')?.value ? 'Alternativa correta' : 'Marcar como correta'"
                        >
                          {{ letra(idx) }}
                        </button>
                        <input
                          type="text"
                          formControlName="texto"
                          class="at-input"
                          style="height:38px"
                          [placeholder]="'Texto da alternativa ' + letra(idx)"
                        >
                        @if (ctrl.get('correta')?.value) {
                          <span class="at-badge at-badge--green" style="flex-shrink:0">Correta</span>
                        }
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
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando()">
                {{ salvando() ? 'Salvando...' : (editId() ? 'Salvar alterações' : 'Cadastrar questão') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Editorial Paper Preview Modal -->
    @if (detalhe(); as q) {
      <div class="at-modal-backdrop" (click)="detalhe.set(null)">
        <div class="at-modal at-modal--lg" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">Prévia da questão #{{ q.id }}</h3>
            <button type="button" class="at-modal-close" aria-label="Fechar" (click)="detalhe.set(null)">&times;</button>
          </div>
          <div class="at-modal-body">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span class="at-badge" [class]="q.tipo === 'MULTIPLA_ESCOLHA' ? 'at-badge at-badge--purple' : 'at-badge at-badge--blue'">
                  {{ q.tipo === 'MULTIPLA_ESCOLHA' ? 'Múltipla escolha' : 'Questão aberta' }}
                </span>
                <span class="at-badge" [class]="difClass(q.dificuldade)">{{ difLabel(q.dificuldade) }}</span>
                @if (q.utilizadaEmAvaliacao) {
                  <span class="at-badge at-badge--slate">Vinculada a prova</span>
                }
              </div>

              <label class="at-toggle-pill" style="height:34px;font-size:0.8rem" [class.is-active]="exibirGabarito()">
                <input type="checkbox" [checked]="exibirGabarito()" (change)="exibirGabarito.set(!exibirGabarito())">
                <span>Mostrar gabarito</span>
              </label>
            </div>

            <div class="at-paper-sheet">
              <div class="at-paper-header">
                <div>
                  <strong style="font-family:var(--font-display);font-size:0.95rem;color:var(--navy-900)">{{ q.disciplinaNome }}</strong>
                  <div style="font-size:0.8rem;color:var(--ink-500)">{{ q.cursoNome }} &mdash; Autor: {{ q.autorNome }}</div>
                </div>
                <span class="at-tabular" style="font-size:0.8rem;color:var(--ink-500)">Questão #{{ q.id }}</span>
              </div>

              <p class="at-paper-stem">{{ q.enunciado }}</p>

              @if (q.tipo === 'MULTIPLA_ESCOLHA') {
                <div style="display:flex;flex-direction:column;gap:8px">
                  @for (alt of q.alternativas; track alt.id ?? $index; let i = $index) {
                    <div
                      style="display:flex;align-items:baseline;gap:10px;padding:8px 12px;border-radius:9px;border:1px solid transparent"
                      [style.background]="exibirGabarito() && alt.correta ? '#f0fdf4' : 'transparent'"
                      [style.border-color]="exibirGabarito() && alt.correta ? '#86efac' : '#e7effb'"
                      [style.color]="exibirGabarito() && alt.correta ? 'var(--green-700)' : 'var(--ink-900)'"
                      [style.font-weight]="exibirGabarito() && alt.correta ? '600' : '400'"
                    >
                      <span style="font-family:var(--font-display);font-weight:700;min-width:22px">({{ letra(i) }})</span>
                      <span style="flex:1;line-height:1.45">{{ alt.texto }}</span>
                      @if (exibirGabarito() && alt.correta) {
                        <span class="at-badge at-badge--green">Correta</span>
                      }
                    </div>
                  }
                </div>
              } @else {
                @if (exibirGabarito() && q.respostaEsperada) {
                  <div style="padding:12px 14px;border-radius:10px;background:#f0fdf4;border:1px solid #bbf7d0;color:#14532d;font-size:0.9rem;line-height:1.5">
                    <strong style="display:block;margin-bottom:4px;font-size:0.8rem">Resposta esperada (referência docente)</strong>
                    <span style="white-space:pre-wrap">{{ q.respostaEsperada }}</span>
                  </div>
                } @else {
                  <div class="at-paper-lines" aria-label="Espaço pautado da prova">
                    <div class="at-paper-line"></div>
                    <div class="at-paper-line"></div>
                    <div class="at-paper-line"></div>
                    <div class="at-paper-line"></div>
                  </div>
                }
              }
            </div>
          </div>
          <div class="at-modal-footer">
            @if (!auth.isAdmin()) {
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="duplicarDoDetalhe(q)">Duplicar questão</button>
            }
            @if (podeEditar(q)) {
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="editarDoDetalhe(q)">Editar</button>
            }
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
  readonly exibirGabarito = signal(true);
  readonly modoVisao = signal<'cards' | 'tabela'>('cards');
  readonly todasDisciplinas = signal<Disciplina[]>([]);
  readonly resumo = signal<QuestaoResumo>({ total: 0, abertas: 0, multiplaEscolha: 0 });
  readonly pagina = signal<PageResponse<Questao>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  readonly disciplinasPermitidas = computed(() => {
    const isAdmin = this.auth.isAdmin();
    const todas = this.todasDisciplinas();
    const ids = this.auth.currentUser()?.disciplinaIds ?? [];
    if (isAdmin) return todas;
    return todas.filter(d => ids.includes(d.id));
  });

  readonly proporcaoResumo = computed(() => {
    const r = this.resumo();
    if (!r.total) return { pctMultipla: 0, pctAbertas: 0 };
    const pctMultipla = Math.round((r.multiplaEscolha / r.total) * 100);
    return { pctMultipla, pctAbertas: 100 - pctMultipla };
  });

  filtroQ = '';
  filtroDisciplinaId = '';
  filtroTipo = '';
  filtroDificuldade = '';
  filtroSomenteMinhas = false;
  sortBy = 'id';
  sortDir: 'asc' | 'desc' = 'desc';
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
      if (params.get('novo') === 'true' && !this.auth.isAdmin()) this.abrirNovo();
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
      somenteMinhas: this.filtroSomenteMinhas,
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
    return Boolean(this.filtroQ.trim() || this.filtroDisciplinaId || this.filtroTipo || this.filtroDificuldade || this.filtroSomenteMinhas);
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
      this.sortDir = campo === 'id' ? 'desc' : 'asc';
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
    this.filtroDisciplinaId = '';
    this.filtroTipo = '';
    this.filtroDificuldade = '';
    this.filtroSomenteMinhas = false;
    this.sortBy = 'id';
    this.sortDir = 'desc';
    this.page = 0;
    this.carregar();
  }

  mudarPagina(p: number): void { this.page = p; this.carregar(); }
  mudarTamanho(s: number): void { this.size = s; this.page = 0; this.carregar(); }

  podeEditar(q: Questao): boolean {
    return !this.auth.isAdmin() && q.autorId === this.auth.currentUser()?.id;
  }

  abrirDetalhe(q: Questao): void {
    this.exibirGabarito.set(true);
    this.detalhe.set(q);
  }

  editarDoDetalhe(q: Questao): void {
    this.detalhe.set(null);
    this.abrirEditar(q);
  }

  duplicarDoDetalhe(q: Questao): void {
    this.detalhe.set(null);
    this.duplicar(q);
  }

  abrirNovo(): void {
    this.editId.set(null);
    this.editandoQuestaoEmUso.set(false);
    this.form.controls.disciplinaId.enable();
    const defaultDisc = this.disciplinasPermitidas().length === 1 ? this.disciplinasPermitidas()[0].id : 0;
    this.form.patchValue({ disciplinaId: defaultDisc, tipo: 'MULTIPLA_ESCOLHA', dificuldade: 'MEDIA', enunciado: '', respostaEsperada: '' });
    this.alternativasArray.clear();
    this.adicionarAlternativa('', true);
    this.adicionarAlternativa('', false);
    this.adicionarAlternativa('', false);
    this.adicionarAlternativa('', false);
    this.modalAberto.set(true);
  }

  duplicar(q: Questao): void {
    const podeNaDisciplina = this.disciplinasPermitidas().some(d => d.id === q.disciplinaId);
    this.editId.set(null);
    this.editandoQuestaoEmUso.set(false);
    this.form.controls.disciplinaId.enable();
    this.form.patchValue({
      disciplinaId: podeNaDisciplina ? q.disciplinaId : 0,
      tipo: q.tipo,
      dificuldade: q.dificuldade,
      enunciado: q.enunciado,
      respostaEsperada: q.respostaEsperada || ''
    });
    this.alternativasArray.clear();
    if (q.tipo === 'MULTIPLA_ESCOLHA' && q.alternativas.length > 0) {
      q.alternativas.forEach(a => this.adicionarAlternativa(a.texto, a.correta));
    } else {
      this.adicionarAlternativa('', true);
      this.adicionarAlternativa('', false);
    }
    this.modalAberto.set(true);
    this.toast.info('Cópia preenchida. Ajuste o conteúdo e salve como nova questão.');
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

  selecionarTipo(tipo: TipoQuestao): void {
    this.form.controls.tipo.setValue(tipo);
    if (tipo === 'MULTIPLA_ESCOLHA' && this.alternativasArray.length < 2) {
      this.alternativasArray.clear();
      this.adicionarAlternativa('', true);
      this.adicionarAlternativa('', false);
      this.adicionarAlternativa('', false);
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
        this.toast.success(id ? 'Questão atualizada.' : 'Questão cadastrada.');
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
        this.toast.success('Questão excluída.');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Não foi possível excluir a questão.')
    });
  }

  letra(idx: number): string {
    return String.fromCharCode(65 + idx);
  }

  difLabel(d: NivelDificuldade): string {
    return d === 'FACIL' ? 'Fácil' : d === 'MEDIA' ? 'Média' : 'Difícil';
  }

  difClass(d: NivelDificuldade): string {
    return d === 'FACIL' ? 'at-badge at-badge--green' : d === 'MEDIA' ? 'at-badge at-badge--amber' : 'at-badge at-badge--red';
  }
}
