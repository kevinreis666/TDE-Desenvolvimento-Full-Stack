import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';
import { LayoutComponent } from './shared/components/layout/layout.component';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/usuarios/usuarios.component').then(m => m.UsuariosComponent)
      },
      {
        path: 'cursos',
        loadComponent: () => import('./features/cursos/cursos.component').then(m => m.CursosComponent)
      },
      {
        path: 'disciplinas',
        loadComponent: () => import('./features/disciplinas/disciplinas.component').then(m => m.DisciplinasComponent)
      },
      {
        path: 'questoes',
        loadComponent: () => import('./features/questoes/questoes.component').then(m => m.QuestoesComponent)
      },
      {
        path: 'avaliacoes',
        loadComponent: () => import('./features/avaliacoes/avaliacoes.component').then(m => m.AvaliacoesComponent)
      },
      {
        path: 'templates',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/templates/templates.component').then(m => m.TemplatesComponent)
      },
      {
        path: 'perfil',
        loadComponent: () => import('./features/perfil/perfil.component').then(m => m.PerfilComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
