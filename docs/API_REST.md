# Referência da API REST — AvaliaTech

Base URL padrão em desenvolvimento: `http://localhost:8080/api`.

- **Autenticação:** todas as rotas exigem `Authorization: Bearer <jwt>`, exceto `POST /api/auth/login` e requisições `OPTIONS` (CORS).
- **Paginação padrão:** parâmetros `page` (padrão `0`, mínimo `0`), `size` (padrão `10`, limitado entre `1` e `100`), `sortBy` e `sortDir` (`asc` | `desc`). Qualquer valor de `sortBy` fora da whitelist do controller faz fallback seguro para `id`.
- **Envelope paginado (`PageResponse<T>`):** `{ content, page, size, totalElements, totalPages, first, last }`.

---

## 1. Autenticação (`/api/auth`)

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/api/auth/login` | Público | Autentica com `{ email, senha }` e retorna `{ token, tipo, expiraEmMs, usuario }`. |
| `GET` | `/api/auth/me` | Autenticado | Retorna os dados atualizados da sessão (`id`, `nome`, `email`, `perfil`, `cursoIds`, `disciplinaIds`). |

---

## 2. Dashboard (`/api/dashboard`)

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/api/dashboard` | Autenticado | Retorna contadores, série mensal dos últimos 6 meses (`visaoGeral`), até 8 `ultimasAtividades` e até 5 `avaliacoesRecentes`. Para `AUTOR`, filtra avaliações e atividades ao seu escopo. |

---

## 3. Usuários e Perfil (`/api/usuarios`)

**`sortBy` permitido:** `id`, `nome`, `email`, `perfil`, `ativo`, `criadoEm` (padrão `id asc`).

| Método | Rota | Acesso | Descrição / Filtros |
|---|---|---|---|
| `GET` | `/api/usuarios` | `ADMIN` | Lista paginada. Filtros: `perfil` (`ADMIN`/`AUTOR`), `q` (nome/e-mail). |
| `GET` | `/api/usuarios/resumo` | `ADMIN` | Contadores `{ total, admins, autores }`. |
| `GET` | `/api/usuarios/perfil` | Autenticado | Dados do usuário logado com cursos/disciplinas vinculados. |
| `PUT` | `/api/usuarios/perfil` | Autenticado | Atualiza nome, e-mail e (opcionalmente) senha do usuário logado (exige `senhaAtual` para `novaSenha`). |
| `GET` | `/api/usuarios/{id}` | `ADMIN` | Busca usuário por ID. |
| `POST` | `/api/usuarios` | `ADMIN` | Cria usuário (`201 Created`). |
| `PUT` | `/api/usuarios/{id}` | `ADMIN` | Atualiza dados, perfil, status `ativo`, senha opcional e vínculos. |
| `PATCH` | `/api/usuarios/{id}/redefinir-senha` | `ADMIN` | Redefine senha (`204 No Content`). |
| `DELETE` | `/api/usuarios/{id}` | `ADMIN` | Exclui usuário sem vínculos de questões/avaliações (`204 No Content`). |

---

## 4. Cursos (`/api/cursos`)

**`sortBy` permitido:** `id`, `nome`, `formato`, `ativo`, `criadoEm` (padrão `id asc`).

| Método | Rota | Acesso | Descrição / Filtros |
|---|---|---|---|
| `GET` | `/api/cursos` | Autenticado | Lista paginada. Filtros: `q`, `ativo`, `formato`. |
| `GET` | `/api/cursos/resumo` | Autenticado | Contadores `{ total, ativos, inativos }`. |
| `GET` | `/api/cursos/{id}` | Autenticado | Busca curso por ID (inclui contagem de disciplinas). |
| `POST` | `/api/cursos` | `ADMIN` | Cria curso (`201 Created`). |
| `PUT` | `/api/cursos/{id}` | `ADMIN` | Atualiza curso. |
| `DELETE` | `/api/cursos/{id}` | `ADMIN` | Exclui curso sem disciplinas, usuários ou avaliações vinculadas (`204`). |

---

## 5. Disciplinas (`/api/disciplinas`)

**`sortBy` permitido:** `id`, `nome`, `cargaHoraria`, `turno`, `criadoEm` (padrão `id asc`).

| Método | Rota | Acesso | Descrição / Filtros |
|---|---|---|---|
| `GET` | `/api/disciplinas` | Autenticado | Lista paginada. Filtros: `cursoId`, `turno`, `q`. |
| `GET` | `/api/disciplinas/resumo` | Autenticado | Contadores `{ total, noturno, vespertino, outros }`. |
| `GET` | `/api/disciplinas/{id}` | Autenticado | Busca disciplina por ID. |
| `POST` | `/api/disciplinas` | `ADMIN` | Cria disciplina vinculada a um ou mais cursos (`cursoIds: [1, 2, ...]`, com compatibilidade para `cursoId`) (`201 Created`). |
| `PUT` | `/api/disciplinas/{id}` | `ADMIN` | Atualiza disciplina e seus vínculos de cursos (`cursoIds`); permite adicionar cursos e bloqueia desvincular curso que já possua avaliações da disciplina (`409`). |
| `DELETE` | `/api/disciplinas/{id}` | `ADMIN` | Exclui disciplina sem questões, avaliações ou usuários vinculados (`204`). |

---

## 6. Questões (`/api/questoes`)

**`sortBy` permitido:** `id`, `tipo`, `dificuldade`, `criadoEm` (padrão `id desc`).

| Método | Rota | Acesso | Descrição / Filtros |
|---|---|---|---|
| `GET` | `/api/questoes` | Autenticado | Lista paginada. Filtros: `disciplinaId`, `tipo`, `dificuldade`, `q`, `somenteMinhas` (`boolean`). `ADMIN` vê todas; `AUTOR` vê somente questões das disciplinas vinculadas ao seu cadastro. |
| `GET` | `/api/questoes/resumo` | Autenticado | Contadores `{ total, abertas, multiplaEscolha }` (globais para `ADMIN`; filtrados pelas disciplinas vinculadas para `AUTOR`). |
| `GET` | `/api/questoes/{id}` | Autenticado | Retorna questão com alternativas e flag `utilizadaEmAvaliacao` (`403` se `AUTOR` não estiver vinculado à disciplina da questão). |
| `POST` | `/api/questoes` | `AUTOR` | Cria questão (`201 Created`). Exige vínculo prévio com a disciplina (`403` para `ADMIN`). |
| `PUT` | `/api/questoes/{id}` | `AUTOR` (própria) | Atualiza questão própria (bloqueia troca de disciplina se já estiver em avaliação). |
| `DELETE` | `/api/questoes/{id}` | `AUTOR` (própria) | Exclui questão própria não vinculada a avaliações (`204`). |

---

## 7. Avaliações e PDF (`/api/avaliacoes`)

**`sortBy` permitido:** `id`, `titulo`, `semestre`, `docente`, `dataAplicacao`, `tipo`, `criadoEm` (padrão `id desc`).

| Método | Rota | Acesso | Descrição / Filtros |
|---|---|---|---|
| `GET` | `/api/avaliacoes` | Autenticado | Lista paginada. Filtros: `cursoId`, `disciplinaId`, `tipo`, `q`. `ADMIN` consulta todas; `AUTOR` vê apenas as próprias. |
| `GET` | `/api/avaliacoes/{id}` | `ADMIN` ou autor | Detalha avaliação, itens ordenados e `pontuacaoTotal`. |
| `POST` | `/api/avaliacoes` | `AUTOR` | Cria avaliação (`201 Created`). Exige vínculo prévio do `AUTOR` com a disciplina (`403` para `ADMIN`). |
| `PUT` | `/api/avaliacoes/{id}` | `AUTOR` (própria) | Atualiza avaliação própria e sua lista de itens/valores (exige vínculo com a disciplina). |
| `DELETE` | `/api/avaliacoes/{id}` | `AUTOR` (própria) | Exclui avaliação própria (`204`). |
| `GET` | `/api/avaliacoes/{id}/pdf` | `ADMIN` ou autor | Gera e retorna o arquivo `application/pdf` com `Content-Disposition: attachment` UTF-8. |

---

## 8. Templates (`/api/templates`)

**`sortBy` permitido:** `id`, `nome`, `ativo`, `criadoEm` (padrão `id asc`).

| Método | Rota | Acesso | Descrição / Filtros |
|---|---|---|---|
| `GET` | `/api/templates` | Autenticado | Lista paginada. Filtros: `ativo`, `q`. |
| `GET` | `/api/templates/{id}` | Autenticado | Detalha template e metadados do arquivo anexado. |
| `POST` | `/api/templates` | `ADMIN` | Cria template (`201 Created`). |
| `PUT` | `/api/templates/{id}` | `ADMIN` | Atualiza dados do template. |
| `POST` | `/api/templates/{id}/arquivo` | `ADMIN` | Upload `multipart/form-data` (campo `arquivo`, máx. 10 MB; `png/jpg/jpeg/gif/pdf/doc/docx`). |
| `GET` | `/api/templates/{id}/arquivo` | Autenticado | Download do arquivo anexado com `Content-Disposition` UTF-8. |
| `DELETE` | `/api/templates/{id}/arquivo` | `ADMIN` | Remove o anexo do template e agenda remoção física pós-commit. |
| `DELETE` | `/api/templates/{id}` | `ADMIN` | Exclui template sem avaliações vinculadas (`204`). |

---

## 9. Enums de Domínio

- **`PerfilUsuario`:** `ADMIN`, `AUTOR`
- **`FormatoCurso`:** `PRESENCIAL`, `EAD`, `SEMI_PRESENCIAL`
- **`TurnoDisciplina`:** `MATUTINO`, `VESPERTINO`, `NOTURNO`, `INTEGRAL`
- **`TipoQuestao`:** `ABERTA`, `MULTIPLA_ESCOLHA`
- **`NivelDificuldade`:** `FACIL`, `MEDIA`, `DIFICIL`
- **`TipoAvaliacao`:** `AV1`, `AV2`, `FINAL`, `SEGUNDA_CHAMADA`, `SIMULADO`
- **`TipoAtividade`:** `USUARIO`, `CURSO`, `DISCIPLINA`, `QUESTAO`, `AVALIACAO`, `TEMPLATE`

---

## 10. Padrão de Erros (`ApiErrorResponse`)

Tratados centralmente por `GlobalExceptionHandler` e pelos handlers do `SecurityConfig`:

```json
{
  "timestamp": "2026-12-06T00:00:00",
  "status": 400,
  "error": "Erro de validação",
  "message": "Mensagem legível para o usuário",
  "fieldErrors": { "campo": "Detalhe do campo (opcional)" }
}
```

| HTTP | Causas |
|---|---|
| `400 Bad Request` | `BusinessException`, `@Valid` (`MethodArgumentNotValidException`), JSON inválido, tipo de parâmetro inválido na URL, arquivo > 10 MB. |
| `401 Unauthorized` | Credenciais inválidas (`BadCredentialsException`), usuário inativo, token JWT ausente/inválido/expirado. |
| `403 Forbidden` | Falta de permissão de perfil (`@PreAuthorize`) ou violação de propriedade/vínculo (`ForbiddenOperationException`). |
| `404 Not Found` | `ResourceNotFoundException` (ID inexistente ou template sem anexo). |
| `409 Conflict` | `ConflictException` (e-mail duplicado, exclusão ou alteração bloqueada por vínculos) ou `DataIntegrityViolationException`. |
| `500 Internal Server Error` | Exceções inesperadas (registradas via SLF4J sem expor stack trace ao cliente). |
