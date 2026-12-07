import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { AvaliacaoService } from '../../core/services/avaliacao.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { QuestaoService } from '../../core/services/questao.service';
import { ToastService } from '../../core/services/toast.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { notifyApiError } from '../../core/utils/error-helper';
import { DashboardData, Usuario } from '../../core/models/api.models';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, RouterLink],
  template: `
    @if (carregando()) {
      <div class="at-card" style="padding:28px;margin-bottom:20px">
        <div style="display:flex;align-items:center;gap:18px">
          <div class="at-skeleton" style="width:72px;height:72px;border-radius:18px"></div>
          <div style="flex:1;display:flex;flex-direction:column;gap:8px">
            <div class="at-skeleton" style="width:240px;height:22px"></div>
            <div class="at-skeleton" style="width:320px;height:14px"></div>
          </div>
        </div>
      </div>
      <div class="at-profile-workspace">
        <div class="at-card" style="padding:26px;height:360px"><div class="at-skeleton" style="width:100%;height:100%"></div></div>
        <div class="at-card" style="padding:26px;height:360px"><div class="at-skeleton" style="width:100%;height:100%"></div></div>
      </div>
    } @else if (usuario(); as u) {
      <!-- Institutional Dossier Header -->
      <section class="at-dossier" aria-label="Identidade acadêmica">
        <div class="at-dossier-top">
          <div class="at-dossier-identity">
            <span class="at-dossier-avatar" aria-hidden="true">{{ auth.iniciais() }}</span>
            <div style="min-width:0">
              <div class="at-dossier-name-row">
                <h1 class="at-dossier-name">{{ u.nome }}</h1>
                <span class="at-dossier-role" [class.at-dossier-role--admin]="u.perfil === 'ADMIN'" [class.at-dossier-role--autor]="u.perfil === 'AUTOR'">
                  {{ u.perfil === 'ADMIN' ? 'Administrador' : 'Docente autor' }}
                </span>
                @if (u.ativo) {
                  <span class="at-dossier-role">Conta ativa</span>
                }
              </div>
              <p class="at-dossier-meta">
                <span>{{ u.email }}</span>
                <span>Membro desde {{ u.criadoEm | date:'dd/MM/yyyy' }}</span>
              </p>
            </div>
          </div>

          <div class="at-dossier-actions">
            @if (u.perfil === 'ADMIN') {
              <a routerLink="/usuarios" class="at-btn at-btn--ghost-dark at-btn--sm">Gerenciar usuários</a>
              <a routerLink="/avaliacoes" class="at-btn at-btn--primary at-btn--sm">Consultar avaliações</a>
            } @else {
              <a routerLink="/questoes" [queryParams]="{ novo: 'true' }" class="at-btn at-btn--ghost-dark at-btn--sm">Nova questão</a>
              <a routerLink="/avaliacoes" [queryParams]="{ novo: 'true' }" class="at-btn at-btn--primary at-btn--sm">Nova avaliação</a>
            }
          </div>
        </div>

        <div class="at-dossier-rail">
          <div class="at-dossier-stat">
            <span class="at-dossier-stat-val at-tabular">{{ minhasQuestoesTotal() }}</span>
            <span class="at-dossier-stat-lbl">Questões de sua autoria</span>
          </div>
          <div class="at-dossier-stat">
            <span class="at-dossier-stat-val at-tabular">{{ minhasAvaliacoesTotal() }}</span>
            <span class="at-dossier-stat-lbl">{{ u.perfil === 'ADMIN' ? 'Avaliações no sistema' : 'Suas avaliações' }}</span>
          </div>
          <div class="at-dossier-stat">
            <span class="at-dossier-stat-val at-tabular">{{ u.cursos.length }}</span>
            <span class="at-dossier-stat-lbl">Cursos vinculados</span>
          </div>
          <div class="at-dossier-stat">
            <span class="at-dossier-stat-val at-tabular">{{ u.disciplinas.length }}</span>
            <span class="at-dossier-stat-lbl">Disciplinas associadas</span>
          </div>
        </div>
      </section>

      <!-- Main 2-Column Workspace -->
      <div class="at-profile-workspace">
        <!-- Left: Account & Security Forms -->
        <section class="at-card at-profile-section">
          <div class="at-section-head">
            <div>
              <h2 class="at-section-title">Dados pessoais e credenciais</h2>
              <p class="at-section-desc">Alterar seu e-mail mantém sua sessão atual ativa automaticamente.</p>
            </div>
          </div>

          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-form-grid" style="margin-bottom:22px">
              <div>
                <label class="at-form-label" for="perfil-nome">Nome completo</label>
                <input id="perfil-nome" type="text" formControlName="nome" class="at-input" autocomplete="name">
                @if (form.controls.nome.touched && form.controls.nome.invalid) {
                  <span class="at-field-error">Informe seu nome completo (mínimo 2 caracteres).</span>
                }
              </div>
              <div>
                <label class="at-form-label" for="perfil-email">E-mail institucional</label>
                <input id="perfil-email" type="email" formControlName="email" class="at-input" autocomplete="email">
                @if (form.controls.email.touched && form.controls.email.invalid) {
                  <span class="at-field-error">Informe um endereço de e-mail válido.</span>
                }
              </div>
            </div>

            <div style="border-top:1px solid var(--border-subtle);padding-top:20px;margin-bottom:22px">
              <div class="at-section-head" style="margin-bottom:14px">
                <div>
                  <h3 class="at-section-title" style="font-size:0.98rem">Alteração de senha</h3>
                  <p class="at-section-desc">Preencha apenas se desejar definir uma nova senha de acesso.</p>
                </div>
              </div>

              <div class="at-form-grid">
                <div class="at-form-full">
                  <label class="at-form-label" for="perfil-senha-atual">Senha atual</label>
                  <div class="at-input-wrap">
                    <input
                      id="perfil-senha-atual"
                      [type]="mostrarSenhaAtual() ? 'text' : 'password'"
                      formControlName="senhaAtual"
                      class="at-input at-input--with-trailing"
                      placeholder="Digite sua senha atual"
                      autocomplete="current-password"
                    >
                    <button
                      type="button"
                      class="at-pwd-toggle"
                      (click)="mostrarSenhaAtual.set(!mostrarSenhaAtual())"
                      [attr.aria-label]="mostrarSenhaAtual() ? 'Ocultar senha atual' : 'Mostrar senha atual'"
                    >
                      @if (mostrarSenhaAtual()) {
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      } @else {
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      }
                    </button>
                  </div>
                </div>

                <div>
                  <label class="at-form-label" for="perfil-nova-senha">Nova senha</label>
                  <div class="at-input-wrap">
                    <input
                      id="perfil-nova-senha"
                      [type]="mostrarNovaSenha() ? 'text' : 'password'"
                      formControlName="novaSenha"
                      (input)="novaSenhaTexto.set(form.controls.novaSenha.value)"
                      class="at-input at-input--with-trailing"
                      placeholder="Mínimo 6 caracteres"
                      autocomplete="new-password"
                    >
                    <button
                      type="button"
                      class="at-pwd-toggle"
                      (click)="mostrarNovaSenha.set(!mostrarNovaSenha())"
                      [attr.aria-label]="mostrarNovaSenha() ? 'Ocultar nova senha' : 'Mostrar nova senha'"
                    >
                      @if (mostrarNovaSenha()) {
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      } @else {
                        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      }
                    </button>
                  </div>

                  @if (novaSenhaTexto().length > 0) {
                    <div class="at-strength-bar" aria-hidden="true">
                      @for (step of [1, 2, 3, 4]; track step) {
                        <span
                          class="at-strength-seg"
                          [class.is-weak]="forcaSenha().score >= step && forcaSenha().level === 'weak'"
                          [class.is-fair]="forcaSenha().score >= step && forcaSenha().level === 'fair'"
                          [class.is-good]="forcaSenha().score >= step && forcaSenha().level === 'good'"
                          [class.is-strong]="forcaSenha().score >= step && forcaSenha().level === 'strong'"
                        ></span>
                      }
                    </div>
                    <div class="at-strength-meta">
                      <span>Força da senha: <strong style="color:var(--ink-900)">{{ forcaSenha().label }}</strong></span>
                      <span>{{ novaSenhaTexto().length }} caracteres</span>
                    </div>
                  }

                  @if (form.controls.novaSenha.touched && form.controls.novaSenha.invalid) {
                    <span class="at-field-error">A nova senha precisa ter no mínimo 6 caracteres.</span>
                  }
                </div>

                <div>
                  <label class="at-form-label" for="perfil-confirmar-senha">Confirmar nova senha</label>
                  <input
                    id="perfil-confirmar-senha"
                    [type]="mostrarNovaSenha() ? 'text' : 'password'"
                    formControlName="confirmarSenha"
                    (input)="confirmarSenhaTexto.set(form.controls.confirmarSenha.value)"
                    class="at-input"
                    placeholder="Repita a nova senha"
                    autocomplete="new-password"
                  >
                  @if (senhasDivergentes()) {
                    <span class="at-field-error">A confirmação não coincide com a nova senha.</span>
                  }
                </div>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" (click)="restaurarFormulario()" [disabled]="salvando()">
                Descartar alterações
              </button>
              <button type="submit" class="at-btn at-btn--primary" [disabled]="salvando() || senhasDivergentes()">
                @if (salvando()) {
                  <span class="at-spinner" aria-hidden="true"></span>
                  Salvando...
                } @else {
                  Salvar alterações
                }
              </button>
            </div>
          </form>
        </section>

        <!-- Right: Academic Scope, Session & Recent Activity -->
        <aside style="display:flex;flex-direction:column;gap:18px">
          <!-- Academic Scope -->
          <section class="at-card at-profile-section">
            <h2 class="at-section-title">Escopo acadêmico</h2>
            <p class="at-section-desc">Cursos, disciplinas e permissões disponíveis para o seu perfil.</p>

            @if (u.cursos.length > 0) {
              <div style="margin-top:16px">
                <div class="at-form-label" style="margin-bottom:8px">Cursos vinculados</div>
                <div class="at-scope-list">
                  @for (c of u.cursos; track c.id) {
                    <div class="at-scope-row">
                      <span style="font-weight:600">{{ c.nome }}</span>
                      <span class="at-badge at-badge--blue">Ativo</span>
                    </div>
                  }
                </div>
              </div>
            }

            @if (u.disciplinas.length > 0) {
              <div style="margin-top:16px">
                <div class="at-form-label" style="margin-bottom:8px">Disciplinas associadas</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  @for (d of u.disciplinas; track d.id) {
                    <span class="at-chip">{{ d.nome }}</span>
                  }
                </div>
              </div>
            } @else if (u.perfil === 'AUTOR') {
              <div class="at-notice" style="margin-top:14px;margin-bottom:0">
                Nenhuma disciplina vinculada ainda. Solicite a um administrador o vínculo para cadastrar novas questões.
              </div>
            }

            <ul class="at-perm-list" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-subtle)">
              @if (u.perfil === 'ADMIN') {
                <li><span class="at-perm-check" aria-hidden="true">&#10003;</span> Gestão completa de usuários, cursos, disciplinas e templates</li>
                <li><span class="at-perm-check" aria-hidden="true">&#10003;</span> Consulta global de avaliações, PDFs e banco de questões (somente leitura)</li>
              } @else {
                <li><span class="at-perm-check" aria-hidden="true">&#10003;</span> Cadastro e organização de questões nas disciplinas vinculadas</li>
                <li><span class="at-perm-check" aria-hidden="true">&#10003;</span> Criação de avaliações, definição de pontuações e geração de PDFs</li>
              }
            </ul>
          </section>

          <!-- Session & Security Status -->
          <section class="at-card at-profile-section">
            <div class="at-section-head" style="margin-bottom:12px">
              <div>
                <h2 class="at-section-title">Sessão ativa</h2>
                <p class="at-section-desc">Autenticação stateless via token JWT.</p>
              </div>
              <span class="at-badge at-badge--green">Conectado</span>
            </div>

            <div class="at-scope-list">
              <div class="at-scope-row">
                <span style="color:var(--ink-500)">Expira em</span>
                <strong class="at-tabular">
                  @if (expiracaoData(); as expDate) {
                    {{ expDate | date:'dd/MM/yyyy HH:mm' }}
                  } @else {
                    Sessão padrão
                  }
                </strong>
              </div>
              @if (tempoRestanteTexto()) {
                <div class="at-scope-row">
                  <span style="color:var(--ink-500)">Tempo restante</span>
                  <strong class="at-tabular">{{ tempoRestanteTexto() }}</strong>
                </div>
              }
            </div>

            <div style="margin-top:14px">
              <button type="button" class="at-btn at-btn--outline at-btn--sm" style="width:100%" (click)="encerrarSessao()">
                Encerrar sessão neste navegador
              </button>
            </div>
          </section>

          <!-- Recent Activity -->
          @if (atividadesRecentes().length > 0) {
            <section class="at-card at-profile-section">
              <h2 class="at-section-title" style="margin-bottom:14px">Atividade recente</h2>
              <div class="at-activity-list">
                @for (a of atividadesRecentes(); track a.id) {
                  <div class="at-activity-item">
                    <span class="at-activity-dot" [class]="'at-activity-dot at-activity-dot--' + a.tipo" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
                    </span>
                    <div style="min-width:0">
                      <div class="at-activity-title">{{ a.titulo }}</div>
                      <div class="at-activity-desc">{{ a.descricao }}</div>
                      <div class="at-activity-time at-tabular">{{ a.criadoEm | date:'dd/MM/yyyy HH:mm' }}</div>
                    </div>
                  </div>
                }
              </div>
            </section>
          }
        </aside>
      </div>
    }
  `
})
export class PerfilComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(UsuarioService);
  private readonly questaoService = inject(QuestaoService);
  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly dashboardService = inject(DashboardService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly carregando = signal(true);
  readonly usuario = signal<Usuario | null>(null);
  readonly salvando = signal(false);
  readonly minhasQuestoesTotal = signal(0);
  readonly minhasAvaliacoesTotal = signal(0);
  readonly atividadesRecentes = signal<DashboardData['ultimasAtividades']>([]);

  readonly mostrarSenhaAtual = signal(false);
  readonly mostrarNovaSenha = signal(false);
  readonly novaSenhaTexto = signal('');
  readonly confirmarSenhaTexto = signal('');

  readonly expiracaoData = computed(() => {
    const exp = this.auth.sessionExpiresAt();
    return exp ? new Date(exp) : null;
  });

  readonly tempoRestanteTexto = computed(() => {
    const exp = this.auth.sessionExpiresAt();
    if (!exp) return '';
    const diffMs = exp - Date.now();
    if (diffMs <= 0) return 'Expirada';
    const totalMin = Math.floor(diffMs / 60000);
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hours > 0) return `${hours}h ${mins}min`;
    return `${mins} min`;
  });

  readonly forcaSenha = computed(() => {
    const s = this.novaSenhaTexto();
    if (!s) return { score: 0, level: 'weak', label: '' };
    let score = 0;
    if (s.length >= 6) score++;
    if (s.length >= 10) score++;
    if (/[a-z]/.test(s) && /[A-Z]/.test(s)) score++;
    if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) score++;
    else if (/\d/.test(s) && score < 3) score++;

    if (score <= 1) return { score: 1, level: 'weak', label: 'Fraca' };
    if (score === 2) return { score: 2, level: 'fair', label: 'Razoável' };
    if (score === 3) return { score: 3, level: 'good', label: 'Boa' };
    return { score: 4, level: 'strong', label: 'Forte' };
  });

  readonly senhasDivergentes = computed(() => {
    const nova = this.novaSenhaTexto();
    const conf = this.confirmarSenhaTexto();
    return Boolean(nova.length > 0 && conf.length > 0 && nova !== conf);
  });

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    senhaAtual: [''],
    novaSenha: ['', [Validators.minLength(6), Validators.maxLength(100)]],
    confirmarSenha: ['']
  });

  ngOnInit(): void {
    this.service.meuPerfil().subscribe({
      next: u => {
        this.usuario.set(u);
        this.form.patchValue({ nome: u.nome, email: u.email });
        this.carregando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.carregando.set(false);
        notifyApiError(this.toast, err, 'Não foi possível carregar seu perfil.');
      }
    });

    this.questaoService.listar({ somenteMinhas: true, page: 0, size: 1 }).subscribe({
      next: res => this.minhasQuestoesTotal.set(res.totalElements),
      error: () => {}
    });

    this.avaliacaoService.listar({ page: 0, size: 1 }).subscribe({
      next: res => this.minhasAvaliacoesTotal.set(res.totalElements),
      error: () => {}
    });

    this.dashboardService.obterVisaoGeral().subscribe({
      next: d => this.atividadesRecentes.set((d.ultimasAtividades ?? []).slice(0, 5)),
      error: () => {}
    });
  }

  restaurarFormulario(): void {
    const u = this.usuario();
    if (!u) return;
    this.form.reset({
      nome: u.nome,
      email: u.email,
      senhaAtual: '',
      novaSenha: '',
      confirmarSenha: ''
    });
    this.novaSenhaTexto.set('');
    this.confirmarSenhaTexto.set('');
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (v.novaSenha.trim()) {
      if (!v.senhaAtual.trim()) {
        this.toast.error('Informe sua senha atual para definir uma nova senha.');
        return;
      }
      if (v.novaSenha !== v.confirmarSenha) {
        this.toast.error('A confirmação da nova senha não coincide.');
        return;
      }
    }

    this.salvando.set(true);
    this.service.atualizarPerfil({
      nome: v.nome.trim(),
      email: v.email.trim(),
      senhaAtual: v.senhaAtual.trim() || null,
      novaSenha: v.novaSenha.trim() || null
    }).subscribe({
      next: u => {
        this.salvando.set(false);
        this.usuario.set(u);
        this.auth.updateStoredNameEmail(u.nome, u.email);
        this.form.patchValue({ senhaAtual: '', novaSenha: '', confirmarSenha: '' });
        this.novaSenhaTexto.set('');
        this.confirmarSenhaTexto.set('');
        this.toast.success('Alterações salvas com sucesso.');
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao atualizar perfil.');
      }
    });
  }

  async encerrarSessao(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Encerrar sessão',
      message: 'Deseja sair da sua conta AvaliaTech neste navegador?',
      confirmLabel: 'Sair'
    });
    if (ok) {
      this.auth.logout(true);
    }
  }
}
