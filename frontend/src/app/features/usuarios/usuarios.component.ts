import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { CursoService } from '../../core/services/curso.service';
import { DisciplinaService } from '../../core/services/disciplina.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { notifyApiError } from '../../core/utils/error-helper';
import { Curso, Disciplina, PageResponse, PerfilUsuario, Usuario, UsuarioResumo } from '../../core/models/api.models';
import { PaginationComponent } from '../../shared/components/pagination/pagination.component';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, PaginationComponent],
  template: `
    <div class="at-page-header">
      <div class="at-page-title-group">
        <span class="at-page-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </span>
        <div>
          <h1 class="at-page-title">Usuários</h1>
          <p class="at-page-subtitle">Gerencie administradores, professores, vínculos e redefinição de senhas</p>
        </div>
      </div>

      <button type="button" class="at-btn at-btn--primary" (click)="abrirNovo()">+ Novo Usuário</button>
    </div>

    <section class="at-summary-grid">
      <div class="at-summary-card at-summary-card--blue">
        <span class="at-summary-icon at-summary-icon--blue" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().total }}</div>
          <div class="at-summary-label">Total de Usuários</div>
        </div>
      </div>
      <div class="at-summary-card at-summary-card--red">
        <span class="at-summary-icon at-summary-icon--red" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().administradores }}</div>
          <div class="at-summary-label">Administradores</div>
        </div>
      </div>
      <div class="at-summary-card at-summary-card--green">
        <span class="at-summary-icon at-summary-icon--green" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
        </span>
        <div>
          <div class="at-summary-value at-tabular">{{ resumo().autores }}</div>
          <div class="at-summary-label">Autores (Professores)</div>
        </div>
      </div>
    </section>

    <section class="at-card at-filter-card">
      <form class="at-filter-form" (ngSubmit)="buscar()">
        <div class="at-filter-field">
          <label class="at-filter-label">Buscar usuário</label>
          <div class="at-input-wrap">
            <svg class="at-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="search" [(ngModel)]="filtroQ" name="q" class="at-input at-input--with-icon" placeholder="Nome ou e-mail...">
          </div>
        </div>

        <div class="at-filter-field at-filter-field--select">
          <label class="at-filter-label">Perfil</label>
          <select [(ngModel)]="filtroPerfil" name="perfil" class="at-select">
            <option value="">Todos os perfis</option>
            <option value="ADMIN">Administrador</option>
            <option value="AUTOR">Autor (Professor)</option>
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
              <th style="width:64px">ID</th>
              <th>Usuário</th>
              <th>E-mail</th>
              <th>Perfil</th>
              <th>Vínculos</th>
              <th class="text-end" style="width:165px">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              <tr><td colspan="6" class="at-empty-state">Carregando usuários...</td></tr>
            } @else {
              @for (u of pagina().content; track u.id) {
                <tr>
                  <td class="at-tabular">{{ u.id }}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:10px">
                      <span class="at-avatar at-avatar--sm">{{ userInitials(u.nome) }}</span>
                      <div>
                        <span class="at-cell-primary">{{ u.nome }}</span>
                        @if (u.id === auth.currentUser()?.id) {
                          <span class="at-cell-sub">Você</span>
                        } @else if (!u.ativo) {
                          <span class="at-cell-sub">Inativo</span>
                        }
                      </div>
                    </div>
                  </td>
                  <td>{{ u.email }}</td>
                  <td>
                    <span class="at-badge" [class]="u.perfil === 'ADMIN' ? 'at-badge at-badge--red' : 'at-badge at-badge--green'">
                      {{ u.perfil === 'ADMIN' ? 'Administrador' : 'Autor' }}
                    </span>
                  </td>
                  <td style="font-size:0.84rem;color:var(--ink-500)">
                    {{ u.cursos.length }} curso(s) · {{ u.disciplinas.length }} disciplina(s)
                  </td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <button type="button" class="at-action-btn at-action-btn--view" title="Redefinir senha" (click)="abrirResetSenha(u)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                      </button>
                      <button type="button" class="at-action-btn at-action-btn--edit" title="Editar e vínculos" (click)="abrirEditar(u)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      @if (u.id !== auth.currentUser()?.id) {
                        <button type="button" class="at-action-btn at-action-btn--delete" title="Excluir" (click)="excluir(u)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="at-empty-state">Nenhum usuário encontrado.</td></tr>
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

    <!-- Create / Edit User Modal -->
    @if (modalAberto()) {
      <div class="at-modal-backdrop" (click)="modalAberto.set(false)">
        <div class="at-modal at-modal--lg" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">{{ editId() ? 'Editar Usuário e Vínculos' : 'Novo Usuário' }}</h3>
            <button type="button" class="at-modal-close" (click)="modalAberto.set(false)">&times;</button>
          </div>
          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-modal-body">
              <div class="at-form-grid" style="margin-bottom:14px">
                <div>
                  <label class="at-form-label">Nome *</label>
                  <input type="text" formControlName="nome" class="at-input">
                  @if (form.controls.nome.touched && form.controls.nome.invalid) {
                    <span class="at-field-error">Informe um nome com 2 a 120 caracteres.</span>
                  }
                </div>
                <div>
                  <label class="at-form-label">E-mail *</label>
                  <input type="email" formControlName="email" class="at-input">
                  @if (form.controls.email.touched && form.controls.email.invalid) {
                    <span class="at-field-error">Informe um e-mail válido.</span>
                  }
                </div>
                <div>
                  <label class="at-form-label">Perfil *</label>
                  <select formControlName="perfil" class="at-select">
                    <option value="AUTOR">Autor (Professor)</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                  @if (editandoPropriaConta()) {
                    <span class="at-field-hint">Você não pode remover seu próprio perfil de administrador.</span>
                  }
                </div>
                <div>
                  <label class="at-form-label">{{ editId() ? 'Redefinir Senha (opcional)' : 'Senha Inicial *' }}</label>
                  <input type="password" formControlName="senha" class="at-input" [placeholder]="editId() ? 'Deixe em branco para manter' : 'Mínimo 6 caracteres'">
                  @if (form.controls.senha.touched && form.controls.senha.invalid) {
                    <span class="at-field-error">A senha deve ter no mínimo 6 caracteres.</span>
                  }
                </div>
              </div>

              @if (editId()) {
                <div class="at-form-group">
                  <label class="at-check-item">
                    <input type="checkbox" formControlName="ativo">
                    <span>Usuário ativo no sistema</span>
                  </label>
                </div>
              }

              <div class="at-form-grid">
                <div>
                  <label class="at-form-label">Cursos Associados</label>
                  <div class="at-chip-box">
                    @for (c of cursos(); track c.id) {
                      <label class="at-check-item">
                        <input type="checkbox" [checked]="selectedCursos().includes(c.id)" (change)="toggleCurso(c.id)">
                        <span>{{ c.nome }}</span>
                      </label>
                    }
                  </div>
                </div>
                <div>
                  <label class="at-form-label">Disciplinas Associadas (para criação de questões)</label>
                  <div class="at-chip-box">
                    @for (d of disciplinas(); track d.id) {
                      <label class="at-check-item">
                        <input type="checkbox" [checked]="selectedDisciplinas().includes(d.id)" (change)="toggleDisciplina(d.id)">
                        <span>{{ d.nome }} <small style="color:var(--ink-500)">({{ d.cursoNome }})</small></span>
                      </label>
                    }
                  </div>
                </div>
              </div>
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="modalAberto.set(false)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando()">
                {{ salvando() ? 'Salvando...' : 'Salvar Usuário' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Dedicated Reset Password Modal -->
    @if (resetAlvo(); as alvo) {
      <div class="at-modal-backdrop" (click)="resetAlvo.set(null)">
        <div class="at-modal" style="max-width:440px" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">Redefinir Senha</h3>
            <button type="button" class="at-modal-close" (click)="resetAlvo.set(null)">&times;</button>
          </div>
          <form [formGroup]="resetForm" (ngSubmit)="confirmarResetSenha()">
            <div class="at-modal-body">
              <p style="margin:0 0 14px;font-size:0.9rem;color:var(--ink-700)">
                Defina uma nova senha de acesso para <strong>{{ alvo.nome }}</strong> ({{ alvo.email }}).
              </p>
              <div class="at-form-group">
                <label class="at-form-label">Nova Senha *</label>
                <input type="password" formControlName="novaSenha" class="at-input" placeholder="Mínimo 6 caracteres">
                @if (resetForm.controls.novaSenha.touched && resetForm.controls.novaSenha.invalid) {
                  <span class="at-field-error">A nova senha deve ter no mínimo 6 caracteres.</span>
                }
              </div>
            </div>
            <div class="at-modal-footer">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="resetAlvo.set(null)">Cancelar</button>
              <button type="submit" class="at-btn at-btn--primary at-btn--sm" [disabled]="salvando()">Redefinir Senha</button>
            </div>
          </form>
        </div>
      </div>
    }
  `
})
export class UsuariosComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(UsuarioService);
  private readonly confirm = inject(ConfirmService);
  private readonly cursoService = inject(CursoService);
  private readonly disciplinaService = inject(DisciplinaService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly loading = signal(true);
  readonly salvando = signal(false);
  readonly modalAberto = signal(false);
  readonly editId = signal<number | null>(null);
  readonly resetAlvo = signal<Usuario | null>(null);
  readonly cursos = signal<Curso[]>([]);
  readonly disciplinas = signal<Disciplina[]>([]);
  readonly selectedCursos = signal<number[]>([]);
  readonly selectedDisciplinas = signal<number[]>([]);
  readonly resumo = signal<UsuarioResumo>({ total: 0, administradores: 0, autores: 0 });
  readonly pagina = signal<PageResponse<Usuario>>({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true });

  filtroQ = '';
  filtroPerfil = '';
  page = 0;
  size = 10;

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    perfil: ['AUTOR' as PerfilUsuario, [Validators.required]],
    senha: [''],
    ativo: [true]
  });

  readonly resetForm = this.fb.nonNullable.group({
    novaSenha: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(100)]]
  });

  editandoPropriaConta(): boolean {
    return this.editId() !== null && this.editId() === this.auth.currentUser()?.id;
  }

  userInitials(nome: string): string {
    const parts = nome.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return nome.slice(0, 2).toUpperCase();
  }

  ngOnInit(): void {
    this.cursoService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.cursos.set(r.content) });
    this.disciplinaService.listar({ page: 0, size: 100 }).subscribe({ next: r => this.disciplinas.set(r.content) });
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
    this.service.listar({ perfil: this.filtroPerfil, q: this.filtroQ, page: this.page, size: this.size }).subscribe({
      next: res => { this.pagina.set(res); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  buscar(): void { this.page = 0; this.carregar(); }
  limpar(): void { this.filtroQ = ''; this.filtroPerfil = ''; this.page = 0; this.carregar(); }
  mudarPagina(p: number): void { this.page = p; this.carregar(); }
  mudarTamanho(s: number): void { this.size = s; this.page = 0; this.carregar(); }

  toggleCurso(id: number): void {
    this.selectedCursos.update(list => list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  }

  toggleDisciplina(id: number): void {
    this.selectedDisciplinas.update(list => list.includes(id) ? list.filter(x => x !== id) : [...list, id]);
  }

  abrirNovo(): void {
    this.editId.set(null);
    this.selectedCursos.set([]);
    this.selectedDisciplinas.set([]);
    this.form.controls.perfil.enable();
    this.form.controls.ativo.enable();
    this.form.reset({ nome: '', email: '', perfil: 'AUTOR', senha: '', ativo: true });
    this.form.controls.senha.setValidators([Validators.required, Validators.minLength(6)]);
    this.form.controls.senha.updateValueAndValidity();
    this.modalAberto.set(true);
  }

  abrirEditar(u: Usuario): void {
    this.editId.set(u.id);
    this.selectedCursos.set(u.cursos.map(c => c.id));
    this.selectedDisciplinas.set(u.disciplinas.map(d => d.id));
    this.form.reset({ nome: u.nome, email: u.email, perfil: u.perfil, senha: '', ativo: u.ativo });
    this.form.controls.senha.setValidators([Validators.minLength(6)]);
    this.form.controls.senha.updateValueAndValidity();
    if (u.id === this.auth.currentUser()?.id) {
      this.form.controls.perfil.disable();
      this.form.controls.ativo.disable();
    } else {
      this.form.controls.perfil.enable();
      this.form.controls.ativo.enable();
    }
    this.modalAberto.set(true);
  }

  abrirResetSenha(u: Usuario): void {
    this.resetForm.reset({ novaSenha: '' });
    this.resetAlvo.set(u);
  }

  confirmarResetSenha(): void {
    const alvo = this.resetAlvo();
    if (!alvo || this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.service.redefinirSenha(alvo.id, this.resetForm.controls.novaSenha.value).subscribe({
      next: () => {
        this.salvando.set(false);
        this.resetAlvo.set(null);
        this.toast.success(`Senha de "${alvo.nome}" redefinida com sucesso!`);
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao redefinir senha.');
      }
    });
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Preencha todos os campos obrigatórios corretamente.');
      return;
    }
    this.salvando.set(true);
    const v = this.form.getRawValue();
    const id = this.editId();
    const req$ = id
      ? this.service.atualizar(id, {
          nome: v.nome,
          email: v.email,
          perfil: v.perfil,
          ativo: v.ativo,
          novaSenha: v.senha.trim() ? v.senha : null,
          cursoIds: this.selectedCursos(),
          disciplinaIds: this.selectedDisciplinas()
        })
      : this.service.criar({
          nome: v.nome,
          email: v.email,
          senha: v.senha,
          perfil: v.perfil,
          cursoIds: this.selectedCursos(),
          disciplinaIds: this.selectedDisciplinas()
        });

    req$.subscribe({
      next: () => {
        this.salvando.set(false);
        this.modalAberto.set(false);
        this.toast.success(id ? 'Usuário atualizado!' : 'Usuário cadastrado!');
        if (id && id === this.auth.currentUser()?.id) {
          this.auth.refreshSession().subscribe();
        }
        this.carregar();
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao salvar usuário.');
      }
    });
  }

  async excluir(u: Usuario): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Excluir usuário',
      message: `Deseja realmente excluir o usuário "${u.nome}"?`,
      confirmLabel: 'Excluir'
    });
    if (!ok) return;
    this.service.excluir(u.id).subscribe({
      next: () => {
        if (this.pagina().content.length === 1 && this.page > 0) this.page--;
        this.toast.success('Usuário excluído!');
        this.carregar();
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Não foi possível excluir o usuário.')
    });
  }
}
