# Arquitetura do Sistema — AvaliaTech

O **AvaliaTech** é estruturado em duas aplicações independentes dentro do mesmo repositório, comunicando-se exclusivamente via HTTP/JSON (`http://localhost:4200` → `http://localhost:8080/api`):

```text
Angular 22 SPA (frontend/)  ── HTTP + Bearer JWT ──▶  Spring Boot 4.1 API (backend/)
   └─ Guards, Interceptors, Signals                      ├─ SecurityFilterChain (Stateless JWT)
   └─ Services + Reactive Forms                          ├─ Controllers (REST + Validation + Sort Whitelist)
                                                         ├─ Services (@Transactional + Regras de Negócio)
                                                         ├─ OpenPDF (PdfGeneratorService)
                                                         └─ Repositories (JPA) ──▶ H2 / PostgreSQL / MySQL
                                                                               └── uploads/templates/ (disco)
```

---

## 1. Backend (`backend/`)

- **Stack:** Java 25, Spring Boot `4.1.2`, Spring Web MVC, Spring Security, Spring Data JPA (Hibernate), Bean Validation, `jjwt 0.12.6`, `OpenPDF 2.0.3`, Lombok.
- **Pacote raiz:** `com.unifan.avaliatech` (`AvaliaTechApplication.java`).

### Camadas e Responsabilidades

| Pacote | Responsabilidade |
|---|---|
| `config/` | `CorsConfig` (origens permitidas via `avaliatech.cors.allowed-origins`) e `DataSeeder` (cria apenas 1 `ADMIN` inicial se a tabela `usuarios` estiver vazia). |
| `security/` | `SecurityConfig` (stateless, CSRF desabilitado para API token-based, `@EnableMethodSecurity`, JSON padronizado em 401/403), `JwtService` (HS-HMAC, claims `sub`, `uid`, `nome`, `perfil`), `JwtAuthenticationFilter` e `AuthenticatedUser`. |
| `controller/` | 8 controllers REST (`/api/auth`, `/api/dashboard`, `/api/usuarios`, `/api/cursos`, `/api/disciplinas`, `/api/questoes`, `/api/avaliacoes`, `/api/templates`). Aplicam `@Valid`, `@PreAuthorize`, limites de paginação (`size` 1..100) e **whitelist de `sortBy`** contra traversal de propriedades JPA. |
| `dto/` | Records imutáveis de entrada/saída agrupados por módulo + `PageResponse<T>` genérico. |
| `service/` | Regras de negócio, controle transacional (`@Transactional`), autorização por propriedade (`AUTOR` vs `ADMIN`), registro de atividades (`AtividadeService`) e geração de PDF (`PdfGeneratorService`). |
| `entity/` | 9 entidades JPA (`Usuario`, `Curso`, `Disciplina`, `Questao`, `Alternativa`, `Avaliacao`, `AvaliacaoQuestao`, `TemplateAvaliacao`, `AtividadeRecente`) e 7 enums de domínio. |
| `repository/` | 8 repositórios Spring Data JPA com consultas JPQL filtradas e projeções de timestamp para o dashboard. |
| `exception/` | `GlobalExceptionHandler` (`@RestControllerAdvice`) mapeando exceções de domínio, validação, JSON malformado, mismatch de tipo, limite de upload e erros inesperados para `ApiErrorResponse`. |

### Autenticação e Segurança JWT

1. O login em `POST /api/auth/login` valida credenciais (BCrypt) e status `ativo` do usuário, retornando um token JWT com expiração configurável (`avaliatech.jwt.expiration-ms`, padrão 24h).
2. `JwtAuthenticationFilter` extrai o token `Bearer`, valida assinatura e expiração e carrega o usuário preferencialmente pelo claim imutável **`uid`** (com fallback para `sub`/e-mail). Assim, a troca do próprio e-mail em `PUT /api/usuarios/perfil` não invalida o token vigente.
3. Usuários desativados (`ativo = false`) são rejeitados imediatamente pelo filtro mesmo com token dentro do prazo.
4. `spring.jpa.open-in-view=false` é mantido ativo para evitar lazy-loading fora da camada de serviço.

### Banco de Dados e Perfis

| Perfil Spring | Arquivo | Driver / Uso |
|---|---|---|
| Padrão (sem perfil) | `application.properties` | **H2 em arquivo** (`./data/avaliatech`, `MODE=PostgreSQL`, `AUTO_SERVER=TRUE`) — persiste dados localmente sem configuração extra. |
| `postgres` | `application-postgres.properties` | **PostgreSQL 16** (`docker-compose.yml` na raiz sobe o container `avaliatech-postgres` na porta `5432`). |
| `mysql` | `application-mysql.properties` | **MySQL 8+** (`localhost:3306/avaliatech`). |
| `test` | `src/test/resources/application-test.properties` | **H2 em memória** (`create-drop`) com diretório isolado `./target/test-uploads`. |

### Armazenamento de Arquivos e Geração de PDF

- **Templates (`TemplateService`):** grava anexos em `avaliatech.storage.templates-dir` (padrão `./uploads/templates`, máximo 10 MB por arquivo / 12 MB por requisição). Aceita apenas extensões `png`, `jpg`, `jpeg`, `gif`, `pdf`, `doc`, `docx`, gera nome interno via `UUID`, valida path traversal com `normalize().startsWith(storageDir)`, serve downloads com `Content-Disposition` UTF-8 (RFC 5987) e remove arquivos antigos apenas **após o commit da transação** (`TransactionSynchronization.afterCommit`).
- **PDF (`PdfGeneratorService`):** usa OpenPDF (`PageSize.A4`) para gerar a prova com logotipo opcional do template (quando o anexo é imagem), banner institucional, tabela de metadados (curso, disciplina, docente, semestre, data, valor total, campos de aluno/nota), instruções, questões numeradas (alternativas `A, B, C...` para múltipla escolha ou 4 linhas pautadas para abertas — sem expor o gabarito) e rodapé.

---

## 2. Frontend (`frontend/`)

- **Stack:** Angular `22.3.0`, TypeScript `6.0.2`, RxJS `7.8`, `@angular/build:application`, standalone components (sem `NgModule`).
- **Configuração de API:** `frontend/src/environments/environment.ts` define `apiUrl: 'http://localhost:8080/api'`.
- **Estrutura:**
  - `core/guards/` — `authGuard`, `adminGuard` e `guestGuard` (funcionais).
  - `core/interceptors/` — `authInterceptor` (injeta `Authorization: Bearer`) e `errorInterceptor` (trata `401` com logout/redirecionamento, `403` e erro de rede `status === 0`).
  - `core/services/` — 10 serviços HTTP/UI (`AuthService`, `DashboardService`, `UsuarioService`, `CursoService`, `DisciplinaService`, `QuestaoService`, `AvaliacaoService`, `TemplateService`, `ToastService`, `ConfirmService`).
  - `core/models/api.models.ts` — contratos TypeScript espelhando os DTOs do backend.
  - `core/utils/error-helper.ts` — extração de mensagens de erro (incluindo respostas `Blob` de endpoints PDF/arquivo).
  - `shared/components/` — `LayoutComponent` (sidebar + topbar + toast + modal), `PaginationComponent` e `ConfirmModalComponent`.
  - `features/` — 9 módulos carregados sob demanda (`loadComponent`) via `app.routes.ts`.

---

## 3. Verificação e Testes

| Escopo | Comando | O que valida |
|---|---|---|
| Backend (testes de integração) | `cd backend` → `mvn test` | `AvaliaTechIntegrationTest` (MockMvc + H2 em memória): bootstrap limpo, JWT, CRUD, regras AV2, integridade, segurança (`sortBy`, autoproteção, isolamento `AUTOR`), upload/download e PDF. |
| Frontend (build de produção) | `cd frontend` → `npm run build` | Compilação TypeScript estrita, templates Angular e budgets de bundle (`500kB` warning / `1MB` error). |

> **Nota sobre testes no Frontend:** o projeto Angular foi gerado com `skipTests: true` em `frontend/angular.json` e atualmente possui apenas os targets `build` e `serve` (não há target `test` configurado). Para comandos completos de execução local e Docker, consulte [COMO_EXECUTAR.md](../COMO_EXECUTAR.md).
