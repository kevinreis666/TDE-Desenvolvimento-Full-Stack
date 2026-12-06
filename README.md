# AvaliaTech — Sistema de Gestão de Avaliações Acadêmicas

Sistema web full stack desenvolvido para a gestão acadêmica de avaliações da **UNIFAN (Centro Universitário Nobre)**, organizado em duas aplicações independentes integradas via API REST com autenticação JWT:

- **`backend/`** — API REST em **Java 25**, **Spring Boot 4.1.2**, Spring Security (JWT stateless), Spring Data JPA, Bean Validation e geração de provas em PDF com **OpenPDF 2.0.3**.
- **`frontend/`** — SPA em **Angular 22.3** e **TypeScript 6.0** com componentes standalone, Signals, Reactive Forms, guards e interceptors funcionais.

## Módulos Implementados

- **Autenticação e Perfil (`/login`, `/perfil`):** login com JWT, expiração automática no cliente e atualização de dados/senha pelo próprio usuário.
- **Dashboard (`/dashboard`):** indicadores gerais, gráfico evolutivo dos últimos 6 meses, ações rápidas, últimas atividades (com isolamento por perfil) e avaliações recentes.
- **Usuários (`/usuarios`, somente `ADMIN`):** CRUD completo, redefinição de senha e vínculo de autores a cursos e disciplinas.
- **Cursos (`/cursos`):** consulta para todos os perfis e gestão completa por `ADMIN` (com proteção de integridade referencial).
- **Disciplinas (`/disciplinas`):** vinculadas a cursos, com carga horária, turno e bloqueio de alteração/exclusão quando vinculadas.
- **Banco de Questões (`/questoes`):** questões `ABERTA` e `MULTIPLA_ESCOLHA`, filtros por disciplina/tipo/dificuldade/autoria e restrição de criação às disciplinas associadas ao `AUTOR`.
- **Avaliações e PDF (`/avaliacoes`):** montagem de provas (`AV1`, `AV2`, `FINAL`, `SEGUNDA_CHAMADA`, `SIMULADO`), cálculo automático de pontuação e exportação em PDF pronto para aplicação.
- **Templates (`/templates`, gestão `ADMIN`):** cadastro de cabeçalho/rodapé institucional e upload/download seguro de arquivos (imagens/documentos).

## Documentação

| Documento | Finalidade |
|---|---|
| [AGENTS.md](./AGENTS.md) | Guia central para agentes de desenvolvimento (mapas, regras e rotina de atualização). |
| [COMO_EXECUTAR.md](./COMO_EXECUTAR.md) | Passo a passo para executar backend, frontend, bancos (H2/PostgreSQL/MySQL), testes e build. |
| [docs/ARQUITETURA.md](./docs/ARQUITETURA.md) | Arquitetura das duas aplicações, camadas, banco de dados, segurança JWT e armazenamento de arquivos. |
| [docs/API_REST.md](./docs/API_REST.md) | Contratos dos endpoints REST, paginação, ordenação permitida, enums e respostas de erro. |
| [docs/REGRAS_DE_NEGOCIO.md](./docs/REGRAS_DE_NEGOCIO.md) | Contexto acadêmico UNIFAN, matriz de permissões (`ADMIN`/`AUTOR`) e regras de domínio (AV2). |
| [docs/FRONTEND_DESIGN.md](./docs/FRONTEND_DESIGN.md) | Arquitetura Angular 22, convenções de Signals, tokens visuais e componentes compartilhados. |
| [.agents/skills/tdd-avaliatech/SKILL.md](./.agents/skills/tdd-avaliatech/SKILL.md) | Skill de Test-Driven Development (TDD) para correção de bugs e novas funcionalidades. |

## Início Rápido

Consulte [COMO_EXECUTAR.md](./COMO_EXECUTAR.md) para pré-requisitos, variáveis de ambiente, perfis de banco (`H2`, `postgres`, `mysql`) e credencial inicial de bootstrap (`admin@avaliatech.edu.br`).
