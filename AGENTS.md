# AGENTS.md — Guia Central do Projeto AvaliaTech

Guia enxuto de referência obrigatória para agentes atuando neste repositório. Para detalhes aprofundados, consulte os documentos listados no **Mapa da Documentação**.

---

## 1. Objetivo do Projeto

O **AvaliaTech** é um sistema web full stack de **Gestão de Avaliações Acadêmicas** que centraliza o cadastro institucional de usuários, cursos, disciplinas, banco de questões, templates de prova e montagem de avaliações com exportação em **PDF** pronto para aplicação.

Ele resolve a fragmentação na criação de provas acadêmicas: garante controle de acesso por perfil (`ADMIN` e `AUTOR`), integridade entre cursos/disciplinas/questões/avaliações, padronização visual de provas via templates e autenticação stateless via JWT.

---

## 2. Contexto do Domínio Real (UNIFAN)

> **Nota de escopo:** este projeto **não é uma loja/e-commerce**; trata-se de uma plataforma acadêmica da **UNIFAN (Centro Universitário Nobre)** desenvolvida para a disciplina de Desenvolvimento Full Stack (TDE).

- **Identidade:** AvaliaTech (`#0B1B3A` navy, `#1463E8` brand blue, tipografia `Plus Jakarta Sans` + `DM Sans`).
- **Perfis de usuário:**
  - `ADMIN`: gestão exclusiva de usuários, cursos, disciplinas e templates; consulta global de avaliações (e PDFs), banco de questões e dashboard.
  - `AUTOR` (docente): consulta cursos/disciplinas/templates, cria/organiza questões e avaliações apenas nas disciplinas às quais está associado, define pontuações e gera provas em PDF das próprias avaliações.
- **Inicialização limpa (`DataSeeder`):** o banco inicia sem dados fictícios, criando apenas 1 `ADMIN` inicial quando a tabela `usuarios` está vazia (`admin@avaliatech.edu.br` / `admin123`, sobrescrevível por variáveis de ambiente).
- **Regras completas de domínio (AV2):** ver [docs/REGRAS_DE_NEGOCIO.md](./docs/REGRAS_DE_NEGOCIO.md).

---

## 3. Mapa de Arquivos

```text
TDE-Desenvolvimento-Full-Stack/
├── AGENTS.md                        # Este guia central para agentes
├── README.md                        # Visão geral do projeto e links principais
├── COMO_EXECUTAR.md                 # Execução local, bancos (H2/Postgres/MySQL), testes e build
├── iniciar-avaliatech.bat           # Script Windows para iniciar backend + frontend e abrir o navegador
├── docker-compose.yml               # Container PostgreSQL 16 opcional
├── docs/                            # Documentação técnica detalhada por assunto
│   ├── ARQUITETURA.md               # Topologia, camadas, JWT, bancos, storage e PDF
│   ├── API_REST.md                  # Contratos REST, paginação, sortBy whitelists e erros
│   ├── REGRAS_DE_NEGOCIO.md         # Domínio UNIFAN, permissões e regras AV2
│   └── FRONTEND_DESIGN.md           # Angular 22, Signals, tokens visuais e componentes
├── .agents/
│   └── skills/
│       └── tdd-avaliatech/
│           └── SKILL.md             # Skill obrigatória de TDD para bugs e novas features
├── backend/                         # API REST (Java 25 + Spring Boot 4.1.2 + JPA + JWT + OpenPDF)
│   ├── pom.xml                      # Dependências e build Maven
│   └── src/
│       ├── main/java/com/unifan/avaliatech/
│       │   ├── AvaliaTechApplication.java
│       │   ├── config/              # CorsConfig, DataSeeder (bootstrap admin)
│       │   ├── security/            # SecurityConfig, JwtService, JwtAuthenticationFilter, AuthenticatedUser
│       │   ├── controller/          # 8 controllers REST (Auth, Dashboard, Usuario, Curso, Disciplina, Questao, Avaliacao, Template)
│       │   ├── dto/                 # Records de request/response + PageResponse
│       │   ├── service/             # Regras de negócio, AtividadeService e PdfGeneratorService
│       │   ├── entity/              # 9 entidades JPA e 7 enums de domínio
│       │   ├── repository/          # 8 repositórios Spring Data JPA
│       │   └── exception/           # GlobalExceptionHandler + exceções de domínio + ApiErrorResponse
│       ├── main/resources/          # application.properties (H2 arquivo), -postgres e -mysql
│       └── test/                    # AvaliaTechIntegrationTest (MockMvc) + application-test.properties
└── frontend/                        # SPA (Angular 22.3 + TypeScript 6.0 + Standalone + Signals)
    ├── angular.json / package.json  # Configuração Angular CLI e scripts npm
    ├── README.md                    # Referência rápida de comandos do frontend
    └── src/
        ├── index.html / styles.css  # Fontes Google e tokens CSS do design system
        ├── environments/            # URL da API (environment.ts)
        └── app/
            ├── app.routes.ts        # Rotas lazy-loaded e guards
            ├── core/                # guards/, interceptors/, models/api.models.ts, services/ (10), utils/error-helper.ts
            ├── shared/components/   # layout/, pagination/, confirm-modal/
            └── features/            # 9 módulos: auth/login, dashboard, usuarios, cursos, disciplinas, questoes, avaliacoes, templates, perfil
```

---

## 4. Mapa da Documentação

| Arquivo | Finalidade | Quando consultar |
|---|---|---|
| [AGENTS.md](./AGENTS.md) | Guia central, mapas e regras para agentes. | Sempre, antes de qualquer tarefa. |
| [README.md](./README.md) | Resumo executivo do projeto e módulos. | Visão inicial rápida do repositório. |
| [COMO_EXECUTAR.md](./COMO_EXECUTAR.md) | Pré-requisitos, execução, perfis de banco, credencial inicial e comandos de teste/build. | Ao subir serviços ou trocar banco de dados. |
| [docs/ARQUITETURA.md](./docs/ARQUITETURA.md) | Arquitetura backend/frontend, JWT, banco, upload de templates e geração de PDF. | Antes de alterações estruturais ou de segurança. |
| [docs/API_REST.md](./docs/API_REST.md) | Todos os endpoints, filtros, paginação, whitelists de `sortBy`, enums e códigos de erro. | Ao alterar/consumir endpoints ou DTOs. |
| [docs/REGRAS_DE_NEGOCIO.md](./docs/REGRAS_DE_NEGOCIO.md) | Domínio UNIFAN, matriz `ADMIN`/`AUTOR` e regras AV2 por módulo. | Antes de mexer em validações, permissões ou services. |
| [docs/FRONTEND_DESIGN.md](./docs/FRONTEND_DESIGN.md) | Rotas, guards, interceptors, convenções de Signals, tokens CSS e componentes compartilhados. | Antes de alterar telas, estilos ou estado Angular. |
| [frontend/README.md](./frontend/README.md) | Comandos rápidos do pacote Angular. | Referência local dentro de `frontend/`. |
| [.agents/skills/tdd-avaliatech/SKILL.md](./.agents/skills/tdd-avaliatech/SKILL.md) | Fluxo obrigatório de TDD (7 etapas para bugs + TDD para features). | Em **toda** correção de bug/erro ou nova funcionalidade. |

---

## 5. Regras Gerais para os Agentes

1. **Ler antes de agir:** consulte este `AGENTS.md` e o documento específico da área antes de modificar qualquer arquivo.
2. **Não assumir sem verificar:** nunca invente rotas, campos, enums, comandos ou regras; inspecione o código existente primeiro.
3. **Simplicidade e aderência arquitetural:** priorize soluções enxutas, legíveis e compatíveis com os padrões atuais (Controllers → Services → Repositories no backend; Standalone + Signals + Services no frontend).
4. **TDD obrigatório em bugs e erros:** nunca aplique correções sem antes compreender, reproduzir em teste e confirmar a falha esperada. Siga integralmente a skill [.agents/skills/tdd-avaliatech/SKILL.md](./.agents/skills/tdd-avaliatech/SKILL.md).
5. **Validação antes de concluir:** nenhuma tarefa está pronta sem evidência real de execução (`cd backend` → `mvn test`; `cd frontend` → `npm run build` quando houver mudança no frontend).
6. **Sincronização de documentação e mapas:** mantenha código, documentação e os mapas deste arquivo sempre alinhados.
7. **Sem bloat nem duplicação:** evite criar arquivos desnecessários, abstrações especulativas ou responsabilidades duplicadas.

---

## 6. Regras de Desenvolvimento

- **Backend:**
  - Mantenha `spring.jpa.open-in-view=false` e gerencie transações (`@Transactional`) exclusivamente na camada `service/`.
  - Todo endpoint paginado deve limitar `size` (`1..100`) e validar `sortBy` contra uma whitelist explícita (`Set<String>`).
  - Respeite rigorosamente o isolamento de `AUTOR` (questões, avaliações, PDF e atividades do dashboard) e a proteção contra autodesativação/autoexclusão do `ADMIN`.
  - Nunca reintroduza dados fictícios no `DataSeeder.java`.
- **Frontend:**
  - Leia todos os signals incondicionalmente dentro de `computed()` (nunca use curto-circuito `a() && b()` que omita dependências reativas) e nunca faça escrita em signal dentro de `computed()`.
  - Reutilize `LayoutComponent`, `PaginationComponent`, `ConfirmModalComponent`, `ToastService` e `error-helper.ts` (inclusive para erros em respostas `Blob`).
  - Preserve os tokens CSS de `frontend/src/styles.css` e o contraste acessível (`:focus-visible`).
- **Git e ambiente:**
  - Nunca versione artefatos de runtime (`backend/data/`, `backend/uploads/`, `backend/target/`, `frontend/dist/`, `frontend/node_modules/`).

---

## 7. Manutenção Contínua da Documentação

- **Ao criar, alterar ou remover funcionalidade, endpoint ou regra de negócio:** atualize na mesma entrega o documento correspondente em `docs/` (e `README.md` / `COMO_EXECUTAR.md`, se aplicável).
- **Ao criar um novo arquivo `.md`:** registre-o imediatamente na tabela **Mapa da Documentação** (e no **Mapa de Arquivos**, se relevante) deste `AGENTS.md`.
- **Ao renomear ou remover arquivos/funcionalidades:** remova ou atualize todas as referências obsoletas na documentação.
- **Sem duplicação:** cada informação técnica deve viver em **um único documento fonte**; outros arquivos devem apenas referenciá-lo via link.
- **Mantenha este `AGENTS.md` enxuto:** não mova especificações longas para cá — crie ou atualize um documento focado em `docs/` e aponte para ele.
