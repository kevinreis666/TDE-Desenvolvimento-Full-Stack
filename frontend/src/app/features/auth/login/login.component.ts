import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="at-login-page">
      <!-- Left Hero Brand Panel -->
      <section class="at-login-hero" aria-label="Apresentação AvaliaTech">
        <div class="at-login-hero-inner">
          <div class="at-login-brand">
            <svg viewBox="0 0 56 56" width="54" height="54" fill="none" aria-hidden="true">
              <path d="M28 8L3 20.5L28 33L53 20.5L28 8Z" fill="url(#lgHero)"/>
              <path d="M12 27.5V39.5C12 43.8 19.2 47.2 28 47.2C36.8 47.2 44 43.8 44 39.5V27.5L28 35.5L12 27.5Z" fill="#1463E8"/>
              <path d="M49 22.5V37" stroke="#60A5FA" stroke-width="3" stroke-linecap="round"/>
              <circle cx="49" cy="39" r="3" fill="#60A5FA"/>
              <defs>
                <linearGradient id="lgHero" x1="3" y1="8" x2="53" y2="33" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#48A6FF"/><stop offset="1" stop-color="#1463E8"/>
                </linearGradient>
              </defs>
            </svg>
            <div>
              <div class="at-login-brand-name">Avalia<span>Tech</span></div>
              <div class="at-login-brand-sub">Sistema de Gestão de Avaliações Acadêmicas</div>
            </div>
          </div>

          <h1 class="at-login-headline">
            Organize, gerencie e crie avaliações de forma <span>simples e eficiente.</span>
          </h1>

          <ul class="at-login-features">
            <li>
              <span class="at-login-feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
              </span>
              <span>Acesso seguro com JWT</span>
            </li>
            <li>
              <span class="at-login-feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              </span>
              <span>Gestão completa de cursos, disciplinas e questões</span>
            </li>
            <li>
              <span class="at-login-feature-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              </span>
              <span>Geração de avaliações em PDF</span>
            </li>
          </ul>

          <div class="at-login-art" aria-hidden="true">
            <svg viewBox="0 0 360 205" fill="none">
              <ellipse cx="188" cy="186" rx="145" ry="14" fill="#041029" fill-opacity="0.45"/>
              <rect x="215" y="130" width="114" height="24" rx="5" fill="#1D4ED8"/>
              <rect x="223" y="135" width="98" height="14" rx="3" fill="#DBEAFE"/>
              <rect x="208" y="102" width="118" height="24" rx="5" fill="#2563EB"/>
              <rect x="216" y="107" width="102" height="14" rx="3" fill="#EFF6FF"/>
              <rect x="216" y="74" width="110" height="24" rx="5" fill="#1E40AF"/>
              <rect x="224" y="79" width="94" height="14" rx="3" fill="#BFDBFE"/>
              <path d="M270 30L215 51L270 72L325 51L270 30Z" fill="#0F2958" stroke="#3B82F6" stroke-width="1.5"/>
              <path d="M236 60V75C236 81 251 86 270 86C289 86 304 81 304 75V60L270 73L236 60Z" fill="#163975"/>
              <path d="M270 51L306 60V88" stroke="#FBBF24" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="306" cy="91" r="3.5" fill="#FBBF24"/>
              <rect x="64" y="64" width="154" height="100" rx="11" fill="#0C1F44" stroke="#60A5FA" stroke-width="2"/>
              <rect x="73" y="73" width="136" height="82" rx="6" fill="#F8FBFF"/>
              <rect x="86" y="84" width="16" height="16" rx="4" fill="#1463E8"/>
              <path d="M90 92L93 95L98 89" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <rect x="110" y="88" width="84" height="8" rx="4" fill="#C7DCFF"/>
              <rect x="86" y="107" width="16" height="16" rx="4" fill="#1463E8"/>
              <path d="M90 115L93 118L98 112" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <rect x="110" y="111" width="68" height="8" rx="4" fill="#C7DCFF"/>
              <rect x="86" y="130" width="16" height="16" rx="4" fill="#3185F5"/>
              <path d="M90 138L93 141L98 135" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <rect x="110" y="134" width="76" height="8" rx="4" fill="#DBEAFE"/>
              <path d="M36 168H246L234 182H48L36 168Z" fill="#3185F5"/>
              <rect x="118" y="171" width="46" height="4" rx="2" fill="#BFDBFE"/>
            </svg>
          </div>
        </div>

        <div class="at-login-tagline">Tecnologia a favor da educação</div>

        <svg class="at-login-wave" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true">
          <path d="M40,0 C-15,240 95,430 45,670 C10,835 30,930 58,1000 L100,1000 L100,0 Z" fill="#F5F8FE"/>
        </svg>
      </section>

      <!-- Right Login Card -->
      <main class="at-login-panel">
        <div class="at-login-card">
          <div class="at-login-card-brand">
            <svg viewBox="0 0 56 56" width="50" height="50" fill="none" aria-hidden="true">
              <path d="M28 8L3 20.5L28 33L53 20.5L28 8Z" fill="url(#lgCard)"/>
              <path d="M12 27.5V39.5C12 43.8 19.2 47.2 28 47.2C36.8 47.2 44 43.8 44 39.5V27.5L28 35.5L12 27.5Z" fill="#1463E8"/>
              <path d="M49 22.5V37" stroke="#1463E8" stroke-width="3" stroke-linecap="round"/>
              <circle cx="49" cy="39" r="3" fill="#1463E8"/>
              <defs>
                <linearGradient id="lgCard" x1="3" y1="8" x2="53" y2="33" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#3898FF"/><stop offset="1" stop-color="#1463E8"/>
                </linearGradient>
              </defs>
            </svg>
            <div class="at-login-card-name">Avalia<span>Tech</span></div>
            <h2 class="at-login-card-title">Bem-vindo de volta!</h2>
            <p class="at-login-card-sub">Faça login para acessar o sistema</p>
          </div>

          @if (errorMsg()) {
            <div class="at-login-alert" role="alert">{{ errorMsg() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="at-form-group">
              <div class="at-input-wrap">
                <svg class="at-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                <input type="email" formControlName="email" class="at-input at-input--with-icon" placeholder="E-mail" autocomplete="username">
              </div>
              @if (form.controls.email.touched && form.controls.email.invalid) {
                <span class="at-field-error">Informe um e-mail válido.</span>
              }
            </div>

            <div class="at-form-group">
              <div class="at-input-wrap">
                <svg class="at-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                <input [type]="showPwd() ? 'text' : 'password'" formControlName="senha" class="at-input at-input--with-icon at-input--with-trailing" placeholder="Senha" autocomplete="current-password">
                <button type="button" class="at-pwd-toggle" (click)="showPwd.set(!showPwd())" aria-label="Mostrar ou ocultar senha">
                  @if (showPwd()) {
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  } @else {
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  }
                </button>
              </div>
              @if (form.controls.senha.touched && form.controls.senha.invalid) {
                <span class="at-field-error">Informe sua senha.</span>
              }
            </div>

            <div class="at-login-row">
              <label class="at-check-item">
                <input type="checkbox" formControlName="lembrar">
                <span>Lembrar-me</span>
              </label>
              <a href="javascript:void(0)" (click)="forgotOpen.set(true)">Esqueceu sua senha?</a>
            </div>

            <button type="submit" class="at-btn at-btn--primary at-btn--full" [disabled]="loading()">
              @if (loading()) {
                <span class="at-spinner" aria-hidden="true"></span>
                <span>Autenticando...</span>
              } @else {
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                <span>Entrar</span>
              }
            </button>
          </form>

          <div class="at-login-footer">
            <div>Sistema Acadêmico</div>
            <div class="at-login-footer-brand">AvaliaTech · Aprendizado em foco</div>
          </div>
        </div>
      </main>
    </div>

    @if (forgotOpen()) {
      <div class="at-modal-backdrop" (click)="forgotOpen.set(false)">
        <div class="at-modal" (click)="$event.stopPropagation()">
          <div class="at-modal-header">
            <h3 class="at-modal-title">Redefinição de senha</h3>
            <button type="button" class="at-modal-close" (click)="forgotOpen.set(false)">&times;</button>
          </div>
          <div class="at-modal-body">
            <p style="margin-top:0">A redefinição administrativa de senhas é realizada no módulo <strong>Usuários</strong> por um Administrador.</p>
            @if (!isProduction) {
              <p style="color: var(--ink-500); font-size: 0.9rem; margin-bottom:0">
                Acesso inicial do administrador (banco limpo):<br>
                <strong>Admin:</strong> admin&#64;avaliatech.edu.br / admin123
              </p>
            }
          </div>
          <div class="at-modal-footer">
            <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="forgotOpen.set(false)">Entendi</button>
          </div>
        </div>
      </div>
    }
  `
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly isProduction = environment.production;
  readonly loading = signal(false);
  readonly showPwd = signal(false);
  readonly forgotOpen = signal(false);
  readonly errorMsg = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required]],
    lembrar: [true]
  });

  ngOnInit(): void {
    const saved = localStorage.getItem('avaliatech_saved_email');
    if (saved) {
      this.form.patchValue({ email: saved, lembrar: true });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, senha, lembrar } = this.form.getRawValue();
    if (lembrar) {
      localStorage.setItem('avaliatech_saved_email', email.trim());
    } else {
      localStorage.removeItem('avaliatech_saved_email');
    }

    this.loading.set(true);
    this.errorMsg.set(null);

    this.auth.login(email.trim(), senha).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.success('Login realizado com sucesso!');
        this.router.navigateByUrl('/dashboard', { replaceUrl: true });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMsg.set(err.error?.message || 'E-mail ou senha inválidos.');
      }
    });
  }
}
