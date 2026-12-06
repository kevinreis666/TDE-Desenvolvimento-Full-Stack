import { Component, ElementRef, HostListener, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { TipoAtividade } from '../../../core/models/api.models';

interface NotifItem {
  id: number;
  tipo: TipoAtividade;
  titulo: string;
  descricao: string;
  criadoEm: string;
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  template: `
    <div class="at-shell" [class.is-collapsed]="sidebarCollapsed()" [class.is-mobile-open]="mobileMenuOpen()">
      <!-- Sidebar -->
      <aside class="at-sidebar" aria-label="Navegação principal">
        <a routerLink="/dashboard" class="at-sidebar-brand" (click)="closeMobile()">
          <svg viewBox="0 0 44 44" width="38" height="38" fill="none" aria-hidden="true">
            <path d="M22 7L3 16.5L22 26L41 16.5L22 7Z" fill="url(#capSide)"/>
            <path d="M10 21.5V30.5C10 33.8 15.4 36.5 22 36.5C28.6 36.5 34 33.8 34 30.5V21.5L22 27.6L10 21.5Z" fill="#1463E8"/>
            <path d="M38 18V29" stroke="#60A5FA" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="38" cy="30.5" r="2.2" fill="#60A5FA"/>
            <defs>
              <linearGradient id="capSide" x1="3" y1="7" x2="41" y2="26" gradientUnits="userSpaceOnUse">
                <stop stop-color="#3898FF"/>
                <stop offset="1" stop-color="#1463E8"/>
              </linearGradient>
            </defs>
          </svg>
          <span class="at-brand-text">
            <span class="at-brand-name">Avalia<span>Tech</span></span>
            <span class="at-brand-sub">Sistema de Gestão de Avaliações</span>
          </span>
        </a>

        <nav class="at-sidebar-nav">
          <span class="at-nav-group-label">Principal</span>
          <a routerLink="/dashboard" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>
            <span>Dashboard</span>
          </a>

          @if (auth.isAdmin()) {
            <a routerLink="/usuarios" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <span>Usuários</span>
            </a>
          }

          <span class="at-nav-group-label">Acadêmico</span>
          <a routerLink="/cursos" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
            <span>Cursos</span>
          </a>

          <a routerLink="/disciplinas" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
            <span>Disciplinas</span>
          </a>

          <a routerLink="/questoes" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <span>Questões</span>
          </a>

          <a routerLink="/avaliacoes" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            <span>Avaliações</span>
          </a>

          @if (auth.isAdmin()) {
            <a routerLink="/templates" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
              <span>Templates</span>
            </a>
          }

          <div class="at-nav-divider" role="separator"></div>
          <span class="at-nav-group-label" style="padding-top:2px">Conta</span>

          <a routerLink="/perfil" routerLinkActive="is-active" class="at-nav-link" (click)="closeMobile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.8 3.6-6 8-6s8 2.2 8 6"/></svg>
            <span>Meu Perfil</span>
          </a>

          <button type="button" class="at-nav-link" (click)="auth.logout()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Sair</span>
          </button>
        </nav>

        <div class="at-sidebar-footer">
          <div class="at-version-card">
            <span class="at-version-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
              </svg>
            </span>
            <div>
              <strong>v1.0.0</strong>
              <span>AvaliaTech · UNIFAN</span>
            </div>
          </div>
        </div>
      </aside>

      @if (mobileMenuOpen()) {
        <div class="at-sidebar-backdrop" (click)="closeMobile()"></div>
      }

      <!-- Main Workspace -->
      <div class="at-main">
        <header class="at-topbar">
          <div class="at-topbar-left">
            <button type="button" class="at-icon-btn" (click)="toggleSidebar()" aria-label="Alternar menu lateral">
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>

            <form class="at-global-search" (ngSubmit)="onGlobalSearch()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input #globalSearchInput type="search" [(ngModel)]="searchTerm" name="globalSearch" placeholder="Buscar no sistema..." aria-label="Buscar no sistema">
              <span class="at-kbd-hint" aria-hidden="true">Ctrl K</span>
            </form>
          </div>

          <div class="at-topbar-right">
            <!-- Notifications Bell -->
            <button type="button" class="at-icon-btn at-notif-btn" (click)="toggleNotif($event)" aria-label="Atividades recentes">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
              @if (notificacoes().length > 0 && !notifLida()) {
                <span class="at-notif-badge">{{ notificacoes().length > 9 ? '9+' : notificacoes().length }}</span>
              }
            </button>

            @if (notifOpen()) {
              <div class="at-notif-popover" (click)="$event.stopPropagation()">
                <div class="at-notif-header">
                  <span>Atividades Recentes</span>
                  <a routerLink="/dashboard" style="font-size:0.78rem;font-weight:600" (click)="notifOpen.set(false)">Ver painel</a>
                </div>
                <div class="at-notif-body">
                  @if (notificacoes().length === 0) {
                    <p style="margin:8px 0;font-size:0.85rem;color:var(--ink-500);text-align:center">Sem novidades no momento.</p>
                  } @else {
                    <div class="at-activity-list">
                      @for (n of notificacoes().slice(0, 5); track n.id) {
                        <div class="at-activity-item">
                          <span class="at-activity-dot" [class]="'at-activity-dot at-activity-dot--' + n.tipo">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                              <circle cx="12" cy="12" r="4"/>
                            </svg>
                          </span>
                          <div>
                            <div class="at-activity-title">{{ n.titulo }}</div>
                            <div class="at-activity-desc">{{ n.descricao }}</div>
                          </div>
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            }

            <!-- User Profile Trigger -->
            <button type="button" class="at-user-trigger" (click)="toggleDropdown($event)">
              <span class="at-avatar">{{ auth.iniciais() }}</span>
              <span class="at-user-meta">
                <span class="at-user-name">{{ auth.currentUser()?.nome }}</span>
                <span class="at-user-role">{{ auth.isAdmin() ? 'Administrador' : 'Autor (Professor)' }}</span>
              </span>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>

            @if (dropdownOpen()) {
              <div class="at-dropdown-menu" (click)="$event.stopPropagation()">
                <button type="button" class="at-dropdown-item" (click)="goPerfil()">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.8 3.6-6 8-6s8 2.2 8 6"/></svg>
                  <span>Meu Perfil</span>
                </button>
                <div class="at-dropdown-sep"></div>
                <button type="button" class="at-dropdown-item at-dropdown-item--danger" (click)="auth.logout()">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                  <span>Sair do sistema</span>
                </button>
              </div>
            }
          </div>
        </header>

        <main class="at-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `
})
export class LayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);

  readonly sidebarCollapsed = signal(false);
  readonly mobileMenuOpen = signal(false);
  readonly dropdownOpen = signal(false);
  readonly notifOpen = signal(false);
  readonly notifLida = signal(false);
  readonly notificacoes = signal<NotifItem[]>([]);
  searchTerm = '';

  ngOnInit(): void {
    this.auth.refreshSession().subscribe({ error: () => {} });
    this.dashboardService.obterVisaoGeral().subscribe({
      next: res => this.notificacoes.set(res.ultimasAtividades || []),
      error: () => {}
    });
  }

  toggleSidebar(): void {
    if (window.innerWidth <= 991) {
      this.mobileMenuOpen.update(v => !v);
    } else {
      this.sidebarCollapsed.update(v => !v);
    }
  }

  closeMobile(): void {
    this.mobileMenuOpen.set(false);
  }

  toggleNotif(e: Event): void {
    e.stopPropagation();
    this.dropdownOpen.set(false);
    this.notifOpen.update(v => !v);
    if (this.notifOpen()) {
      this.notifLida.set(true);
    }
  }

  toggleDropdown(e: Event): void {
    e.stopPropagation();
    this.notifOpen.set(false);
    this.dropdownOpen.update(v => !v);
  }

  goPerfil(): void {
    this.dropdownOpen.set(false);
    this.router.navigate(['/perfil']);
  }

  onGlobalSearch(): void {
    const q = this.searchTerm.trim();
    if (!q) return;
    const url = this.router.url;
    const target = url.startsWith('/disciplinas') ? '/disciplinas'
      : url.startsWith('/questoes') ? '/questoes'
      : url.startsWith('/avaliacoes') ? '/avaliacoes'
      : url.startsWith('/usuarios') ? '/usuarios'
      : url.startsWith('/templates') ? '/templates'
      : '/cursos';
    this.router.navigate([target], { queryParams: { q } });
  }

  @ViewChild('globalSearchInput') globalSearchInput?: ElementRef<HTMLInputElement>;

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.globalSearchInput?.nativeElement.focus();
    }
  }

  @HostListener('document:click')
  onDocClick(): void {
    this.dropdownOpen.set(false);
    this.notifOpen.set(false);
  }
}
