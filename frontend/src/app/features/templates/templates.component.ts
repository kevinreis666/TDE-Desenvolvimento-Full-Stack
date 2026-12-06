import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ConfirmService } from '../../core/services/confirm.service';
import { TemplateService } from '../../core/services/template.service';
import { ToastService } from '../../core/services/toast.service';
import { notifyApiError, triggerBlobDownload } from '../../core/utils/error-helper';
import { PageResponse, TemplateAvaliacao } from '../../core/models/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, PaginationComponent],
  template: `
    <div class="at-page-header">
      <div class="at-page-title-group">
        <span class="at-page-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
        </span>
        <div>
          <h1 class="at-page-title">Templates de Avaliação</h1>
          <p class="at-page-subtitle">Configure cabeçalhos, rodapés e gerencie arquivos (imagens PNG/JPG são exibidas no topo do PDF)</p>
        </div>
      </div>

      <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">+ Novo Template</button>
    </div>

    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label">Buscar template</label>
          <input type="search" [(ngModel)]="filtroQ" name="q" class="at-input" placeholder="Nome ou descrição...">
        </div>
        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label">Status</label>
          <select [(ngModel)]="filtroAtivo" name="ativo" class="at-select">
            <option value="">Todos</option>
            <option value="true">Ativo</option>
            <option value="false">Inativo</option>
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
              <th style="width:65px">ID</th>
              <th>Nome / Instituição</th>
              <th>Arquivo Anexado</th>
              <th style="width:110px">Status</th>
              <th class="text-end" style="width:180px">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="5" class="at-empty-state">Carregando templates...</td></tr>
            } @else {
              @for (t of pagina().content; track t.id) {
                <tr>
                  <td class="at-tabular">{{ t.id }}</td>
                  <td>
                    <span class="at-cell-primary">{{ t.nome }}</span>
                    <span class="at-cell-sub">{{ t.instituicao || 'Instituição padrão' }}</span>
                  </td>
                  <td>
                    @if (t.possuiArquivo) {
                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                        <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="baixarArquivo(t)">
                          Baixar {{ t.nomeArquivo }}
                        </button>
                        <button type="button" class="at-action-btn at-action-btn--delete" title="Remover arquivo anexado" (click)="removerArquivo(t)">
                          &times;
                        </button>
                      </div>
                    } @else {
                      <span style="color:var(--ink-400);font-size:0.85rem">Nenhum arquivo enviado</span>
                    }
                  </td>
                  <td>
                    <span class="at-badge" [class]="t.ativo ? 'at-badge at-badge--green' : 'at-badge at-badge--slate'">
                      {{ t.ativo ? 'Ativo' : 'Inativo' }}
                    </span>
                  </td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <label class="at-action-btn at-action-btn--pdf" title="Enviar logotipo (PNG/JPG/GIF) ou documento (PDF/DOCX, máx. 10MB)" style="cursor:pointer">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        <input type="file" accept=".png,.jpg,.jpeg,.gif,.pdf,.doc,.docx" hidden (change)="enviarArquivo(t, $event)">
                      </label>
                      <button type="button" class="at-action-btn at-action-btn--edit" title="Editar" (click)="abrirEditar(t)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button type="button" class="at-action-btn at-action-btn--delete" title="Excluir" (click)="excluir(t)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5">
                    <div class="at-empty-state">
                      <div class="at-empty-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
                      </div>
                      <h3 class="at-empty-title">Nenhum template cadastrado</h3>
                      <p class="at-empty-desc">Crie um template institucional com cabeçalho, rodapé e logotipo para personalizar os PDFs.</p>
                      <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="abrirNovo()">+ Novo Template</button>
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
            <h3 class="at-modal-title">{{ editId() ? 'Editar Template' : 'Novo Template' }}</h3>
            <button type="button" class="at-modal-close" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-group">
                <label class="at-form-label">Nome do Template *</label>
                <input type="text" formControlName="nome" class="at-input" placeholder="Ex.: Modelo Oficial AV2">
                @if (form.controls.nome.touched && form.controls.nome.invalid) {
                  <span class="at-field-error">Informe um nome com 2 a 120 caracteres.</span>
                }
              </div>
              <div class="at-form-group">
                <label class="at-form-label">Instituição</label>
                <input type="text" formControlName="instituicao" class="at-input">
              </div>
              <div class="at-form-group">
                <label class="at-form-label">Descrição</label>
                <input type="text" formControlName="descricao" class="at-input">
              </div>
              <div class="at-form-group">
                <label class="at-form-label">Texto de Cabeçalho do PDF</label>
                <textarea formControlName="cabecalho" rows="2" class="at-textarea"></textarea>
              </div>
              <div class="at-form-group">
                <label class="at-form-label">Texto de Rodapé do PDF</label>
                <input type="text" formControlName="rodape" class="at-input">
              </div>
              <div class="at-form-group">
                <label class="at-check-item">
                  <input type="checkbox" formControlName="ativo">
                  <span>Template ativo para seleção nas avaliações</span>
                </label>
              </div>
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="modalAberto.set(false)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando()">Salvar Template</button>
            </div>
          </form>
        </div>
      </div>
    }
  `
})
export class TemplatesComponent implements OnInit {
  private readonly service = inject(TemplateService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly salvando = signal(false);
  readonly modalAberto = signal(false);
  readonly editId = signal<number | null>(null);
  readonly pagina = signal<PageResponse<TemplateAvaliacao>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  filtroQ = '';
  filtroAtivo = '';
  page = 0;
  size = 10;

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    descricao: ['', [Validators.maxLength(500)]],
    instituicao: ['UNIFAN - Centro Universitário Nobre', [Validators.maxLength(180)]],
    cabecalho: ['Coordenação Acadêmica · Avaliação Oficial', [Validators.maxLength(1000)]],
    rodape: ['Documento gerado via AvaliaTech · Boa prova!', [Validators.maxLength(500)]],
    ativo: [true]
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const q = params.get('q');
      if (q !== null) this.filtroQ = q;
      if (params.get('novo') === 'true') this.abrirNovo();
      this.carregar();
    });
  }

  carregar(): void {
    this.loading.set(true);
    this.service.listar({ ativo: this.filtroAtivo, q: this.filtroQ, page: this.page, size: this.size }).subscribe({
      next: res => { this.pagina.set(res); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  buscar(): void { this.page = 0; this.carregar(); }
  limpar(): void { this.filtroQ = ''; this.filtroAtivo = ''; this.page = 0; this.carregar(); }
  mudarPagina(p: number): void { this.page = p; this.carregar(); }
  mudarTamanho(s: number): void { this.size = s; this.page = 0; this.carregar(); }

  abrirNovo(): void {
    this.editId.set(null);
    this.form.reset({
      nome: '',
      descricao: '',
      instituicao: 'UNIFAN - Centro Universitário Nobre',
      cabecalho: 'Coordenação Acadêmica · Avaliação Oficial',
      rodape: 'Documento gerado via AvaliaTech · Boa prova!',
      ativo: true
    });
    this.modalAberto.set(true);
  }

  abrirEditar(t: TemplateAvaliacao): void {
    this.editId.set(t.id);
    this.form.reset({
      nome: t.nome,
      descricao: t.descricao || '',
      instituicao: t.instituicao || '',
      cabecalho: t.cabecalho || '',
      rodape: t.rodape || '',
      ativo: t.ativo
    });
    this.modalAberto.set(true);
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.salvando.set(true);
    const id = this.editId();
    const payload = this.form.getRawValue();
    (id ? this.service.atualizar(id, payload) : this.service.criar(payload)).subscribe({
      next: () => {
        this.salvando.set(false);
        this.modalAberto.set(false);
        this.toast.success(id ? 'Template atualizado!' : 'Template criado!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao salvar template.');
      }
    });
  }

  enviarArquivo(t: TemplateAvaliacao, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      this.toast.error('O arquivo excede o tamanho máximo permitido de 10MB.');
      input.value = '';
      return;
    }
    this.service.enviarArquivo(t.id, file).subscribe({
      next: () => {
        this.toast.success(`Arquivo "${file.name}" enviado com sucesso!`);
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao enviar arquivo.')
    });
    input.value = '';
  }

  async removerArquivo(t: TemplateAvaliacao): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Remover arquivo',
      message: `Remover o arquivo "${t.nomeArquivo}" do template "${t.nome}"?`,
      confirmLabel: 'Remover'
    });
    if (!ok) return;
    this.service.removerArquivo(t.id).subscribe({
      next: () => {
        this.toast.success('Arquivo removido do template!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao remover arquivo.')
    });
  }

  baixarArquivo(t: TemplateAvaliacao): void {
    this.service.baixarArquivo(t.id).subscribe({
      next: blob => triggerBlobDownload(blob, t.nomeArquivo || 'template'),
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao baixar arquivo do template.')
    });
  }

  async excluir(t: TemplateAvaliacao): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir template',
      message: `Deseja realmente excluir o template "${t.nome}"?`,
      confirmLabel: 'Excluir'
    });
    if (!ok) return;
    this.service.excluir(t.id).subscribe({
      next: () => {
        if (this.pagina().content.length === 1 && this.page > 0) this.page--;
        this.toast.success('Template excluído!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Não foi possível excluir o template.')
    });
  }
}
