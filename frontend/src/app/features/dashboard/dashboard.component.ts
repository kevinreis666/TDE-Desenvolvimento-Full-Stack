import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { AvaliacaoService } from '../../core/services/avaliacao.service';
import { ToastService } from '../../core/services/toast.service';
import { DashboardData } from '../../core/models/api.models';
import { notifyApiError, triggerBlobDownload } from '../../core/utils/error-helper';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <!-- Hero Welcome Banner -->
    <section class="at-welcome-banner">
      <div>
        <span class="at-welcome-date">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span>{{ hojeFormatado }}</span>
        </span>
        <h1 class="at-welcome-heading">
          <span aria-hidden="true">👋</span>
          <span>Olá, {{ auth.currentUser()?.nome }}!</span>
        </h1>
        <p class="at-welcome-sub">Bem-vindo ao AvaliaTech — gerencie cursos, disciplinas, questões e avaliações acadêmicas em um único painel.</p>
        <div class="at-welcome-cta">
          @if (auth.isAdmin()) {
            <a routerLink="/cursos" [queryParams]="{ novo: 'true' }" class="at-btn at-btn--primary at-btn--sm">+ Novo Curso</a>
            <a routerLink="/avaliacoes" class="at-btn at-btn--outline at-btn--sm">Consultar Avaliações</a>
          } @else {
            <a routerLink="/avaliacoes" [queryParams]="{ novo: 'true' }" class="at-btn at-btn--primary at-btn--sm">+ Nova Avaliação</a>
            <a routerLink="/questoes" [queryParams]="{ novo: 'true' }" class="at-btn at-btn--outline at-btn--sm">+ Nova Questão</a>
          }
        </div>
      </div>

      <div class="at-welcome-art" aria-hidden="true">
        <svg viewBox="0 0 250 108" width="240" height="104" fill="none">
          <rect x="166" y="74" width="68" height="14" rx="4" fill="#1D4ED8"/>
          <rect x="172" y="77" width="56" height="8" rx="2" fill="#DBEAFE"/>
          <rect x="160" y="58" width="72" height="14" rx="4" fill="#2563EB"/>
          <rect x="166" y="61" width="60" height="8" rx="2" fill="#EFF6FF"/>
          <rect x="168" y="42" width="64" height="14" rx="4" fill="#3B82F6"/>
          <rect x="174" y="45" width="52" height="8" rx="2" fill="#FFFFFF"/>
          <rect x="38" y="12" width="114" height="72" rx="9" fill="#0B1B3A" stroke="#60A5FA" stroke-width="2"/>
          <rect x="46" y="20" width="98" height="56" rx="5" fill="#F8FBFF"/>
          <path d="M95 29L67 41L95 53L123 41L95 29Z" fill="#1463E8"/>
          <path d="M77 47V56C77 60 85 63 95 63C105 63 113 60 113 56V47L95 55L77 47Z" fill="#3185F5"/>
          <path d="M18 86H172L164 94H26L18 86Z" fill="#1E3A8A"/>
        </svg>
      </div>
    </section>

    @if (loading()) {
      <section class="at-kpi-grid" aria-label="Carregando indicadores">
        @for (item of [1, 2, 3, 4]; track item) {
          <div class="at-kpi-card">
            <div class="at-skeleton" style="width:54px;height:54px;border-radius:16px;flex-shrink:0"></div>
            <div style="flex:1;display:flex;flex-direction:column;gap:8px">
              <div class="at-skeleton" style="height:24px;width:45%"></div>
              <div class="at-skeleton" style="height:14px;width:75%"></div>
            </div>
          </div>
        }
      </section>
    } @else if (loadFailed()) {
      <div class="at-card at-empty-state">
        <h3 class="at-empty-title">Não foi possível carregar o painel</h3>
        <p class="at-empty-desc">Verifique se a API backend está em execução em http://localhost:8080 e tente novamente.</p>
        <button type="button" class="at-btn at-btn--primary at-btn--sm" (click)="carregar()">Tentar novamente</button>
      </div>
    } @else if (data(); as d) {
      <!-- Guided Onboarding when DB starts empty -->
      @if (d.totalCursos === 0 && d.totalDisciplinas === 0 && auth.isAdmin()) {
        <section class="at-card at-onboarding-card" aria-label="Primeiros passos">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
            <div>
              <h2 style="margin:0 0 4px;font-size:1.1rem">Comece a configurar o AvaliaTech</h2>
              <p style="margin:0;font-size:0.9rem;color:var(--ink-500)">O banco de dados está limpo. Siga a ordem abaixo para montar sua primeira avaliação em PDF.</p>
            </div>
          </div>
          <div class="at-onboarding-grid">
            <div class="at-onboarding-step">
              <div>
                <span class="at-step-num">1</span>
                <h3 style="margin:10px 0 4px;font-size:0.96rem">Cadastre seus cursos</h3>
                <p style="margin:0;font-size:0.85rem;color:var(--ink-500);line-height:1.45">Defina nome, formato (Presencial, EAD ou Semi-presencial) e status de cada curso.</p>
              </div>
              <a routerLink="/cursos" [queryParams]="{ novo: 'true' }" class="at-btn at-btn--primary at-btn--sm">Criar primeiro curso</a>
            </div>
            <div class="at-onboarding-step">
              <div>
                <span class="at-step-num">2</span>
                <h3 style="margin:10px 0 4px;font-size:0.96rem">Associe disciplinas e docentes</h3>
                <p style="margin:0;font-size:0.85rem;color:var(--ink-500);line-height:1.45">Vincule disciplinas aos cursos e associe professores para que possam criar questões.</p>
              </div>
              <a routerLink="/disciplinas" class="at-btn at-btn--outline at-btn--sm">Ir para Disciplinas</a>
            </div>
            <div class="at-onboarding-step">
              <div>
                <span class="at-step-num">3</span>
                <h3 style="margin:10px 0 4px;font-size:0.96rem">Crie questões, template e PDF</h3>
                <p style="margin:0;font-size:0.85rem;color:var(--ink-500);line-height:1.45">Cadastre questões abertas ou objetivas, selecione-as na avaliação e exporte o PDF.</p>
              </div>
              <a routerLink="/templates" class="at-btn at-btn--outline at-btn--sm">Configurar Templates</a>
            </div>
          </div>
        </section>
      }

      <!-- Clickable KPI Cards with Area Sparklines -->
      <section class="at-kpi-grid">
        <a [routerLink]="auth.isAdmin() ? '/usuarios' : '/perfil'" class="at-kpi-card">
          <div class="at-kpi-icon at-kpi-icon--blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div class="at-kpi-body">
            <div class="at-kpi-value at-tabular">{{ d.totalUsuarios }}</div>
            <div class="at-kpi-label">Usuários Cadastrados</div>
            <span class="at-kpi-pill">Acesso seguro JWT</span>
          </div>
          <svg class="at-kpi-spark" viewBox="0 0 100 48" fill="none" aria-hidden="true">
            <path d="M2 42C16 40 24 31 36 33C48 35 58 20 72 22C84 24 91 12 98 8V48H2V42Z" fill="url(#spBlue)"/>
            <path d="M2 42C16 40 24 31 36 33C48 35 58 20 72 22C84 24 91 12 98 8" stroke="#1463E8" stroke-width="2" stroke-linecap="round"/>
            <defs><linearGradient id="spBlue" x1="50" y1="8" x2="50" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#3185F5" stop-opacity="0.28"/><stop offset="1" stop-color="#3185F5" stop-opacity="0"/></linearGradient></defs>
          </svg>
        </a>

        <a routerLink="/cursos" class="at-kpi-card">
          <div class="at-kpi-icon at-kpi-icon--green">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
          </div>
          <div class="at-kpi-body">
            <div class="at-kpi-value at-tabular">{{ d.totalCursos }}</div>
            <div class="at-kpi-label">Cursos Cadastrados</div>
            <span class="at-kpi-pill">{{ d.cursosAtivos }} ativos</span>
          </div>
          <svg class="at-kpi-spark" viewBox="0 0 100 48" fill="none" aria-hidden="true">
            <path d="M2 42C18 39 30 35 44 28C58 21 70 26 82 16C89 11 94 10 98 8V48H2V42Z" fill="url(#spGreen)"/>
            <path d="M2 42C18 39 30 35 44 28C58 21 70 26 82 16C89 11 94 10 98 8" stroke="#22C55E" stroke-width="2" stroke-linecap="round"/>
            <defs><linearGradient id="spGreen" x1="50" y1="8" x2="50" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#22C55E" stop-opacity="0.26"/><stop offset="1" stop-color="#22C55E" stop-opacity="0"/></linearGradient></defs>
          </svg>
        </a>

        <a routerLink="/disciplinas" class="at-kpi-card">
          <div class="at-kpi-icon at-kpi-icon--purple">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
          </div>
          <div class="at-kpi-body">
            <div class="at-kpi-value at-tabular">{{ d.totalDisciplinas }}</div>
            <div class="at-kpi-label">Disciplinas Cadastradas</div>
            <span class="at-kpi-pill">{{ d.totalQuestoes }} questões</span>
          </div>
          <svg class="at-kpi-spark" viewBox="0 0 100 48" fill="none" aria-hidden="true">
            <path d="M2 43C18 38 26 30 40 32C54 34 65 20 79 21C88 22 93 13 98 9V48H2V43Z" fill="url(#spPurple)"/>
            <path d="M2 43C18 38 26 30 40 32C54 34 65 20 79 21C88 22 93 13 98 9" stroke="#7C3AED" stroke-width="2" stroke-linecap="round"/>
            <defs><linearGradient id="spPurple" x1="50" y1="9" x2="50" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#8B5CF6" stop-opacity="0.26"/><stop offset="1" stop-color="#8B5CF6" stop-opacity="0"/></linearGradient></defs>
          </svg>
        </a>

        <a routerLink="/avaliacoes" class="at-kpi-card">
          <div class="at-kpi-icon at-kpi-icon--amber">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
          <div class="at-kpi-body">
            <div class="at-kpi-value at-tabular">{{ d.totalAvaliacoes }}</div>
            <div class="at-kpi-label">Avaliações Criadas</div>
            <span class="at-kpi-pill">{{ d.totalTemplates }} template(s) PDF</span>
          </div>
          <svg class="at-kpi-spark" viewBox="0 0 100 48" fill="none" aria-hidden="true">
            <path d="M2 43C16 40 28 29 42 31C56 33 68 18 81 19C90 20 94 12 98 8V48H2V43Z" fill="url(#spAmber)"/>
            <path d="M2 43C16 40 28 29 42 31C56 33 68 18 81 19C90 20 94 12 98 8" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/>
            <defs><linearGradient id="spAmber" x1="50" y1="8" x2="50" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#F59E0B" stop-opacity="0.26"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></linearGradient></defs>
          </svg>
        </a>
      </section>

      <!-- 3-column Mid Grid -->
      <section class="at-dash-3grid">
        <!-- Visão Geral Chart -->
        <div class="at-card">
          <div class="at-panel-header">
            <h2 class="at-panel-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1463E8" stroke-width="2.2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              <span>Visão Geral</span>
            </h2>
            <span class="at-badge at-badge--blue">Últimos 6 meses</span>
          </div>
          <div class="at-panel-body">
            <div class="at-chart-frame">
              <div class="at-chart-yaxis" aria-hidden="true">
                @for (tick of yTicks(); track tick) {
                  <span>{{ tick }}</span>
                }
              </div>
              <div class="at-chart-bars">
                @for (m of d.visaoGeral; track m.mes) {
                  <div class="at-chart-col">
                    <div class="at-chart-pair">
                      <div class="at-bar at-bar--blue" [style.height.%]="barPct(m.avaliacoes)" [title]="m.mes + ': ' + m.avaliacoes + ' avaliações'">
                        <span class="at-bar-val">{{ m.avaliacoes }}</span>
                      </div>
                      <div class="at-bar at-bar--purple" [style.height.%]="barPct(m.questoes)" [title]="m.mes + ': ' + m.questoes + ' questões'">
                        <span class="at-bar-val">{{ m.questoes }}</span>
                      </div>
                    </div>
                    <span class="at-chart-label">{{ m.mes }}</span>
                  </div>
                }
              </div>
            </div>
            <div class="at-chart-legend">
              <span class="at-legend-item"><span class="at-legend-dot" style="background:#1463E8"></span>Avaliações</span>
              <span class="at-legend-item"><span class="at-legend-dot" style="background:#7C3AED"></span>Questões</span>
            </div>
          </div>
        </div>

        <!-- Ações Rápidas -->
        <div class="at-card">
          <div class="at-panel-header">
            <h2 class="at-panel-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1463E8" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              <span>Ações Rápidas</span>
            </h2>
          </div>
          <div class="at-panel-body">
            <div class="at-quick-grid">
              @if (auth.isAdmin()) {
                <a routerLink="/usuarios" [queryParams]="{ novo: 'true' }" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
                  </span>
                  <span>Cadastrar Usuário</span>
                </a>
                <a routerLink="/cursos" [queryParams]="{ novo: 'true' }" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
                  </span>
                  <span>Novo Curso</span>
                </a>
                <a routerLink="/disciplinas" [queryParams]="{ novo: 'true' }" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
                  </span>
                  <span>Nova Disciplina</span>
                </a>
                <a routerLink="/templates" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
                  </span>
                  <span>Gerenciar Templates</span>
                </a>
                <a routerLink="/avaliacoes" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  </span>
                  <span>Consultar Avaliações</span>
                </a>
                <a routerLink="/questoes" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  </span>
                  <span>Consultar Questões</span>
                </a>
              } @else {
                <a routerLink="/questoes" [queryParams]="{ novo: 'true' }" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  </span>
                  <span>Nova Questão</span>
                </a>
                <a routerLink="/avaliacoes" [queryParams]="{ novo: 'true' }" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
                  </span>
                  <span>Nova Avaliação</span>
                </a>
                <a routerLink="/cursos" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
                  </span>
                  <span>Explorar Cursos</span>
                </a>
                <a routerLink="/perfil" class="at-quick-tile">
                  <span class="at-quick-tile-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.8 3.6-6 8-6s8 2.2 8 6"/></svg>
                  </span>
                  <span>Meu Perfil</span>
                </a>
              }
            </div>
          </div>
        </div>

        <!-- Últimas Atividades -->
        <div class="at-card">
          <div class="at-panel-header">
            <h2 class="at-panel-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1463E8" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span>Últimas Atividades</span>
            </h2>
          </div>
          <div class="at-panel-body">
            @if (d.ultimasAtividades.length === 0) {
              <div class="at-empty-state" style="padding:24px 12px">
                <p style="margin:0;font-size:0.88rem;color:var(--ink-500)">As ações realizadas no sistema aparecerão registradas aqui em tempo real.</p>
              </div>
            } @else {
              <div class="at-activity-list">
                @for (act of d.ultimasAtividades.slice(0, 5); track act.id) {
                  <div class="at-activity-item">
                    <span class="at-activity-dot" [class]="'at-activity-dot at-activity-dot--' + act.tipo" aria-hidden="true">
                      @switch (act.tipo) {
                        @case ('USUARIO') {
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="8" r="4"/><path d="M5 20c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5"/></svg>
                        }
                        @case ('CURSO') {
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>
                        }
                        @case ('DISCIPLINA') {
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>
                        }
                        @case ('QUESTAO') {
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.6-2.3 2.2-2.3 2.2"/><line x1="12" y1="16.5" x2="12.01" y2="16.5"/></svg>
                        }
                        @case ('TEMPLATE') {
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="4" width="16" height="16" rx="2"/><line x1="4" y1="10" x2="20" y2="10"/></svg>
                        }
                        @default {
                          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        }
                      }
                    </span>
                    <div>
                      <div class="at-activity-title">{{ act.titulo }}</div>
                      <div class="at-activity-desc">{{ act.descricao }}</div>
                      <div class="at-activity-time">{{ tempoRelativo(act.criadoEm) }}</div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Bottom Card: Avaliações Recentes -->
      <section class="at-card at-table-card">
        <div class="at-panel-header">
          <h2 class="at-panel-title">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F59E0B" stroke-width="2.2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
            <span>Avaliações Recentes</span>
          </h2>
          <a routerLink="/avaliacoes" class="at-btn at-btn--primary at-btn--sm">Ver todas as avaliações</a>
        </div>

        <div class="at-table-wrap">
          <table class="at-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Curso</th>
                <th>Disciplina</th>
                <th>Tipo</th>
                <th>Data da Avaliação</th>
                <th>Pontuação</th>
                <th class="text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (av of d.avaliacoesRecentes; track av.id) {
                <tr>
                  <td class="at-cell-primary">{{ av.titulo }}</td>
                  <td>{{ av.cursoNome }}</td>
                  <td>{{ av.disciplinaNome }}</td>
                  <td>
                    <span class="at-badge" [class]="av.tipo === 'FINAL' ? 'at-badge at-badge--green' : (av.tipo === 'AV1' ? 'at-badge at-badge--slate' : 'at-badge at-badge--blue')">{{ av.tipo }}</span>
                  </td>
                  <td class="at-tabular">{{ av.dataAplicacao | date:'dd/MM/yyyy' }}</td>
                  <td class="at-tabular fw-semibold">{{ av.pontuacaoTotal | number:'1.1-2' }} pts</td>
                  <td class="text-end">
                    <div class="at-action-group">
                      <a routerLink="/avaliacoes" class="at-action-btn at-action-btn--view" title="Ver avaliações">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      </a>
                      <button type="button" class="at-action-btn at-action-btn--pdf" title="Baixar PDF" (click)="baixarPdf(av.id, av.titulo)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7">
                    <div class="at-empty-state">
                      <div class="at-empty-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      </div>
                      <h3 class="at-empty-title">Nenhuma avaliação criada ainda</h3>
                      <p class="at-empty-desc">Crie cursos, disciplinas e questões para montar sua primeira prova e gerar o PDF oficial.</p>
                      <a routerLink="/avaliacoes" [queryParams]="{ novo: 'true' }" class="at-btn at-btn--primary at-btn--sm">+ Criar Avaliação</a>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `
})
export class DashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly dashboardService = inject(DashboardService);
  private readonly avaliacaoService = inject(AvaliacaoService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly loadFailed = signal(false);
  readonly data = signal<DashboardData | null>(null);
  readonly hojeFormatado = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date());

  private readonly maxVal = computed(() => {
    const d = this.data();
    if (!d) return 4;
    const vals = d.visaoGeral.flatMap(v => [v.avaliacoes, v.questoes]);
    return Math.max(4, ...vals);
  });

  readonly yTicks = computed(() => {
    const m = this.maxVal();
    const top = Math.ceil(m / 4) * 4;
    return [top, Math.round(top * 0.75), Math.round(top * 0.5), Math.round(top * 0.25), 0];
  });

  ngOnInit(): void {
    this.carregar();
  }

  carregar(): void {
    this.loading.set(true);
    this.loadFailed.set(false);
    this.dashboardService.obterVisaoGeral().subscribe({
      next: res => {
        this.data.set(res);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.loadFailed.set(true);
        notifyApiError(this.toast, err, 'Erro ao carregar dados do dashboard.');
      }
    });
  }

  barPct(value: number): number {
    if (value <= 0) return 5;
    const top = this.yTicks()[0] || 4;
    return Math.max(12, Math.min(100, Math.round((value / top) * 100)));
  }

  tempoRelativo(iso: string): string {
    const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (diffMin < 1) return 'agora mesmo';
    if (diffMin < 60) return `há ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `há ${diffH} ${diffH === 1 ? 'hora' : 'horas'}`;
    const diffD = Math.floor(diffH / 24);
    return `há ${diffD} ${diffD === 1 ? 'dia' : 'dias'}`;
  }

  baixarPdf(id: number, titulo: string): void {
    this.avaliacaoService.baixarPdf(id).subscribe({
      next: blob => {
        triggerBlobDownload(blob, `${titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
        this.toast.success('PDF gerado com sucesso!');
      },
      error: (err: HttpErrorResponse) => notifyApiError(this.toast, err, 'Erro ao gerar o PDF da avaliação.')
    });
  }
}
