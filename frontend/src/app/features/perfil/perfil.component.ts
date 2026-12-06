import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { ToastService } from '../../core/services/toast.service';
import { notifyApiError } from '../../core/utils/error-helper';
import { Usuario } from '../../core/models/api.models';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  template: `
    <div class="at-page-header">
      <div class="at-page-title-group">
        <span class="at-page-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.8 3.6-6 8-6s8 2.2 8 6"/></svg>
        </span>
        <div>
          <h1 class="at-page-title">Meu Perfil</h1>
          <p class="at-page-subtitle">Atualize suas informações pessoais e sua senha de acesso</p>
        </div>
      </div>
    </div>

    @if (usuario(); as u) {
      <div class="at-profile-grid">
        <aside class="at-card" style="padding:26px;text-align:center">
          <div style="display:flex;justify-content:center;margin-bottom:14px">
            <span class="at-avatar at-avatar--lg">{{ auth.iniciais() }}</span>
          </div>
          <h2 style="margin:0 0 4px;font-size:1.15rem">{{ u.nome }}</h2>
          <p style="margin:0 0 12px;color:var(--ink-500);font-size:0.88rem">{{ u.email }}</p>
          <span class="at-badge" [class]="u.perfil === 'ADMIN' ? 'at-badge at-badge--red' : 'at-badge at-badge--green'">
            {{ u.perfil === 'ADMIN' ? 'Administrador' : 'Autor (Professor)' }}
          </span>

          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-subtle);text-align:left;font-size:0.85rem">
            <div style="color:var(--ink-500);margin-bottom:8px">
              Membro desde <strong style="color:var(--ink-900)">{{ u.criadoEm | date:'dd/MM/yyyy' }}</strong>
            </div>
            @if (u.disciplinas.length > 0) {
              <div style="font-weight:600;margin:12px 0 6px">Disciplinas associadas</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                @for (d of u.disciplinas; track d.id) {
                  <span class="at-chip">{{ d.nome }}</span>
                }
              </div>
            }
          </div>
        </aside>

        <section class="at-card" style="padding:26px">
          <h2 style="margin:0 0 4px;font-size:1.05rem">Dados cadastrais</h2>
          <p style="margin:0 0 18px;color:var(--ink-500);font-size:0.88rem">Altere seu nome, e-mail ou redefina sua senha informando a senha atual.</p>

          <form [formGroup]="form" (ngSubmit)="salvar()">
            <div class="at-form-grid" style="margin-bottom:20px">
              <div>
                <label class="at-form-label">Nome completo *</label>
                <input type="text" formControlName="nome" class="at-input">
                @if (form.controls.nome.touched && form.controls.nome.invalid) {
                  <span class="at-field-error">Informe seu nome completo (mínimo 2 caracteres).</span>
                }
              </div>
              <div>
                <label class="at-form-label">E-mail *</label>
                <input type="email" formControlName="email" class="at-input">
                @if (form.controls.email.touched && form.controls.email.invalid) {
                  <span class="at-field-error">Informe um e-mail válido.</span>
                }
              </div>
            </div>

            <div style="border-top:1px solid var(--border-subtle);padding-top:18px;margin-bottom:20px">
              <h3 style="margin:0 0 4px;font-size:0.98rem">Alterar senha</h3>
              <p style="margin:0 0 14px;color:var(--ink-500);font-size:0.84rem">Obrigatório informar a senha atual para definir uma nova senha.</p>

              <div class="at-form-grid">
                <div>
                  <label class="at-form-label">Senha atual</label>
                  <input type="password" formControlName="senhaAtual" class="at-input" placeholder="••••••••">
                </div>
                <div>
                  <label class="at-form-label">Nova senha</label>
                  <input type="password" formControlName="novaSenha" class="at-input" placeholder="Mínimo 6 caracteres">
                  @if (form.controls.novaSenha.touched && form.controls.novaSenha.invalid) {
                    <span class="at-field-error">A nova senha deve ter no mínimo 6 caracteres.</span>
                  }
                </div>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end">
              <button type="submit" class="at-btn at-btn--primary" [disabled]="salvando()">
                {{ salvando() ? 'Salvando...' : 'Salvar Alterações' }}
              </button>
            </div>
          </form>
        </section>
      </div>
    }
  `
})
export class PerfilComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly service = inject(UsuarioService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly usuario = signal<Usuario | null>(null);
  readonly salvando = signal(false);

  readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    senhaAtual: [''],
    novaSenha: ['', [Validators.minLength(6), Validators.maxLength(100)]]
  });

  ngOnInit(): void {
    this.service.meuPerfil().subscribe({
      next: u => {
        this.usuario.set(u);
        this.form.patchValue({ nome: u.nome, email: u.email });
      }
    });
  }

  salvar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    if (v.novaSenha.trim() && !v.senhaAtual.trim()) {
      this.toast.error('Informe sua senha atual para alterar a senha.');
      return;
    }
    this.salvando.set(true);
    this.service.atualizarPerfil({
      nome: v.nome,
      email: v.email,
      senhaAtual: v.senhaAtual.trim() || null,
      novaSenha: v.novaSenha.trim() || null
    }).subscribe({
      next: u => {
        this.salvando.set(false);
        this.usuario.set(u);
        this.auth.updateStoredNameEmail(u.nome, u.email);
        this.form.patchValue({ senhaAtual: '', novaSenha: '' });
        this.toast.success('Perfil atualizado com sucesso!');
      },
      error: (err: HttpErrorResponse) => {
        this.salvando.set(false);
        notifyApiError(this.toast, err, 'Erro ao atualizar perfil.');
      }
    });
  }
}
