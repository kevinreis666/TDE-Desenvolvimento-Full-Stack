# Regras de Negócio e Domínio — AvaliaTech (UNIFAN)

## 1. Contexto Institucional e Domínio

O **AvaliaTech** é uma plataforma acadêmica desenvolvida para a **UNIFAN (Centro Universitário Nobre)** no contexto da disciplina de Desenvolvimento Full Stack (TDE). Seu propósito é centralizar o ciclo de elaboração de provas universitárias — desde a estrutura de cursos e disciplinas até o banco de questões, montagem de avaliações com templates institucionais e exportação em PDF pronto para aplicação.

> **Base limpa na inicialização (`DataSeeder`):** o sistema inicia propositalmente **sem dados fictícios** (0 cursos, 0 disciplinas, 0 questões, 0 avaliações e 0 templates). Quando a tabela `usuarios` está vazia, apenas 1 administrador inicial é criado (`ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_SENHA`, padrão `admin@avaliatech.edu.br` / `admin123`) para viabilizar o primeiro acesso.

---

## 2. Matriz de Permissões (`ADMIN` vs `AUTOR`)

| Módulo / Ação | `ADMIN` | `AUTOR` (Docente) |
|---|---|---|
| Login e edição do próprio perfil | Sim | Sim |
| Dashboard | Visão global de todo o sistema | Avaliações próprias; atividades sem vazamento de `USUARIO`/`TEMPLATE` ou de terceiros |
| Usuários (listar, criar, editar, redefinir senha, excluir) | Sim | Não (`403`) |
| Cursos (consultar/listar) | Sim | Sim |
| Cursos (criar, editar, excluir) | Sim | Não (`403`) |
| Disciplinas (consultar/listar) | Sim | Sim |
| Disciplinas (criar, editar, excluir) | Sim | Não (`403`) |
| Questões (consultar/listar banco) | Todas as disciplinas | Somente disciplinas às quais está associado |
| Questões (criar) | Não (`403`) | Somente disciplinas às quais está associado |
| Questões (editar/excluir) | Não (`403`) | Somente questões de sua própria autoria |
| Avaliações (consultar/listar/PDF) | Todas as avaliações (somente consulta) | Somente avaliações criadas por ele |
| Avaliações (criar/editar/excluir) | Não (`403`) | Somente em disciplinas vinculadas / próprias avaliações |
| Templates (listar, consultar, baixar arquivo) | Sim | Sim |
| Templates (criar, editar, enviar/remover arquivo, excluir) | Sim | Não (`403`) |

---

## 3. Regras por Módulo

### 3.1 Autenticação e Meu Perfil (`AuthService`, `UsuarioService`)
- E-mails são normalizados (`trim().toLowerCase()`) e devem ser únicos no sistema (`409 Conflict` em caso de duplicidade).
- Usuários com `ativo = false` não conseguem fazer login nem reutilizar JWT prévio.
- Na atualização do próprio perfil (`PUT /api/usuarios/perfil`), definir `novaSenha` exige informar `senhaAtual` válida (`400 Bad Request` caso contrário).
- Alterar o próprio e-mail não quebra o JWT atual, pois o filtro autentica pelo `uid` imutável do token.

### 3.2 Gestão de Usuários (`UsuarioService`)
- Um administrador logado **não pode** excluir a própria conta, desativar a própria conta nem rebaixar seu próprio perfil para `AUTOR`.
- O sistema **deve manter ao menos 1 administrador ativo**; tentativas de desativar ou rebaixar o último `ADMIN` ativo retornam `400 Bad Request`.
- Não é possível excluir usuário que possua questões ou avaliações criadas por ele (`409 Conflict`).

### 3.3 Cursos e Disciplinas (`CursoService`, `DisciplinaService`)
- Um curso não pode ser excluído se houver disciplinas, usuários ou avaliações vinculados a ele (`409 Conflict`).
- Uma disciplina pode estar vinculada a **um ou mais cursos** (relacionamento N:N em `disciplina_curso`, mínimo 1 curso obrigatório) e não pode ser excluída se houver questões, avaliações ou usuários vinculados (`409 Conflict`).
- É permitido adicionar novos cursos a uma disciplina mesmo quando ela já possui avaliações; porém, não é permitido **desvincular** um curso de uma disciplina caso já existam avaliações vinculadas àquele par `(disciplina, curso)` (`409 Conflict`).

### 3.4 Banco de Questões (`QuestaoService`)
- **Vínculo obrigatório para `AUTOR`:** um usuário `AUTOR` só pode visualizar, criar ou mover questões nas disciplinas associadas ao seu cadastro (`403 Forbidden` em acesso direto por ID ou criação fora do vínculo; listagem e resumo filtrados automaticamente às disciplinas vinculadas).
- **Múltipla escolha (`MULTIPLA_ESCOLHA`):** deve ter no mínimo **2 alternativas** e **exatamente 1 alternativa marcada como correta**; `respostaEsperada` é limpa automaticamente.
- **Questão aberta (`ABERTA`):** alternativas são limpas e `respostaEsperada` (opcional) é armazenada para referência docente.
- **Integridade com avaliações:** questões já utilizadas em avaliações **não podem ser excluídas** e **não podem mudar de disciplina** (`409 Conflict`).

### 3.5 Avaliações e PDF (`AvaliacaoService`, `PdfGeneratorService`)
- Apenas usuários `AUTOR` podem criar, editar e excluir avaliações (`403 Forbidden` para `ADMIN`); o `ADMIN` possui acesso de consulta global (listagem, detalhes e PDF).
- **Vínculo obrigatório para `AUTOR`:** o docente só pode criar ou editar avaliações em disciplinas às quais está associado (`403 Forbidden`).
- A disciplina da avaliação deve pertencer ao curso selecionado (`400 Bad Request`).
- Não é permitido vincular um **curso inativo** ou **template inativo** na criação ou ao alterar a seleção (mantém compatibilidade ao editar uma avaliação já ligada àquele mesmo curso/template).
- Todas as questões da avaliação devem pertencer à mesma disciplina da avaliação, sem repetição de `questaoId` (`400 Bad Request`).
- `pontuacaoTotal` é a soma dos valores (`BigDecimal`) dos itens (`AvaliacaoQuestao`), ordenados sequencialmente (`1..N`).
- O PDF é gerado em modo de aplicação ao aluno (não exibe marcação de alternativa correta nem `respostaEsperada`), incorporando imagem do template quando o anexo é PNG/JPG/GIF.

### 3.6 Templates (`TemplateService`)
- Quando `instituicao` não é informada, assume o padrão `"UNIFAN - Centro Universitário Nobre"`.
- Apenas extensões `png`, `jpg`, `jpeg`, `gif`, `pdf`, `doc` e `docx` são aceitas no upload (até 10 MB).
- Não é possível excluir um template vinculado a avaliações existentes (`409 Conflict`).

### 3.7 Dashboard e Atividades (`DashboardService`, `AtividadeService`)
- O gráfico `visaoGeral` agrega somente timestamps dos últimos 6 meses (sem varredura completa das tabelas).
- Para usuários `AUTOR`, `ultimasAtividades` nunca expõe eventos de `USUARIO` ou `TEMPLATE`, restringindo-se a eventos públicos/acadêmicos compatíveis e às ações do próprio autor.
