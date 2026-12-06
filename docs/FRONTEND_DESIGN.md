# Frontend e Design System — AvaliaTech

A aplicação web em `frontend/` é uma SPA **Angular 22.3** com componentes standalone, Signals, Reactive Forms e roteamento lazy-loaded.

---

## 1. Rotas, Guards e Interceptors

Definidos em `frontend/src/app/app.routes.ts` e `frontend/src/app/app.config.ts`:

| Rota | Guard | Componente (lazy) |
|---|---|---|
| `/login` | `guestGuard` | `LoginComponent` |
| `/dashboard` | `authGuard` | `DashboardComponent` |
| `/usuarios` | `authGuard` + `adminGuard` | `UsuariosComponent` |
| `/cursos` | `authGuard` | `CursosComponent` |
| `/disciplinas` | `authGuard` | `DisciplinasComponent` |
| `/questoes` | `authGuard` | `QuestoesComponent` |
| `/avaliacoes` | `authGuard` | `AvaliacoesComponent` |
| `/templates` | `authGuard` + `adminGuard` | `TemplatesComponent` |
| `/perfil` | `authGuard` | `PerfilComponent` |

- **`authInterceptor`:** anexa `Authorization: Bearer <token>` a partir de `AuthService.getToken()`.
- **`errorInterceptor`:** desloga e redireciona em `401` (exceto no `/auth/login`), exibe toast em `403` e informa erro de conectividade quando `status === 0`.

---

## 2. Convenções de Angular 22 e Signals

- **Sem curto-circuito em `computed()`:** leia todos os signals incondicionalmente antes de combinar booleanos. Exemplo real em `AuthService.isAuthenticated`:
  ```ts
  readonly isAuthenticated = computed(() => {
    const token = this.tokenSignal();
    const user = this.userSignal();
    const exp = this.expSignal();
    return Boolean(token && user && (!exp || Date.now() < exp));
  });
  ```
  *(Curto-circuitar `a() && b()` dentro de `computed()` impede o rastreamento de `b` quando `a` inicia falsy, congelando o valor computado.)*
- **Nunca mutar signals dentro de `computed()`:** limpeza de sessão expirada pertence a métodos imperativos (`hasValidSession()`, `getToken()`, `logout()`), nunca a `computed()`.
- **Erros em downloads binários (`Blob`):** use `extractErrorMessage` / `extractBlobErrorMessage` (`core/utils/error-helper.ts`) para converter respostas `application/json` encapsuladas em `Blob` (ex.: erro `403`/`404` ao baixar PDF ou anexo de template).

---

## 3. Identidade Visual e Tokens (`frontend/src/styles.css`)

### Tipografia (`frontend/src/index.html`)
- **Display / títulos / KPIs:** `Plus Jakarta Sans` (pesos `600`, `700`, `800`) via `--font-display`.
- **Corpo / tabelas / formulários:** `DM Sans` (pesos `400`, `500`, `600`, `700`) via `--font-body`.
- **Números alinhados:** classe utilitária `.at-tabular` (`font-variant-numeric: tabular-nums`).

### Paleta Principal (`:root`)

| Token | Hex | Uso |
|---|---|---|
| `--navy-900` / `--navy-950` | `#0B1B3A` / `#06132B` | Sidebar, painel de marca no login, cabeçalhos institucionais |
| `--brand-600` / `--brand-500` | `#1463E8` / `#3185F5` | Ações primárias, links, foco (`:focus-visible`), estados ativos |
| `--surface-page` / `--surface-card` | `#F5F8FE` / `#FFFFFF` | Fundo da aplicação e superfícies de cards/modais |
| `--ink-900` / `--ink-700` / `--ink-500` | `#17233D` / `#3B4A68` / `#718096` | Hierarquia tipográfica |
| `--green-600` / `--red-600` / `--amber-600` / `--purple-600` | `#22C55E` / `#EF4444` / `#F59E0B` / `#7C3AED` | Feedback semântico, badges de status e destaques |

---

## 4. Componentes Compartilhados

- **`LayoutComponent` (`shared/components/layout/`):** shell autenticado com sidebar responsiva (oculta itens exclusivos de `ADMIN` para `AUTOR`), topbar com dados do usuário, container global de toasts e `ConfirmModalComponent`.
- **`PaginationComponent` (`shared/components/pagination/`):** navegação de páginas integrada ao `PageResponse<T>`.
- **`ConfirmModalComponent` + `ConfirmService`:** diálogo modal acessível para confirmações destrutivas (exclusões, remoção de arquivos).
- **`ToastService`:** notificações temporárias (`success`, `error`, `info`).

### Padrões de UX e Acessibilidade
- Estados vazios claros com call-to-action para orientar o primeiro cadastro no banco limpo.
- Skeletons (`.at-skeleton`) e spinners (`.at-spinner`) em carregamentos e submissões.
- Contorno visível em `:focus-visible` (`2px solid var(--brand-600)`) em controles interativos.

---

## 5. Build e Limitações Atuais de Testes no Frontend

- **Validação obrigatória após alterações:** `cd frontend` → `npm run build` (deve finalizar com 0 erros e dentro dos budgets do `angular.json`).
- **Testes unitários no Angular:** `frontend/angular.json` foi criado com `skipTests: true` e define apenas os builders `build` e `serve` (o script `npm test` / `ng test` ainda não possui target `test` configurado). Caso adicione testes unitários no frontend, configure o target `test` em `angular.json` e atualize este documento.
