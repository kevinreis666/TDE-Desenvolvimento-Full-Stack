---
name: tdd-avaliatech
description: >-
  Use when investigating or fixing any bug, error, regression, unexpected behavior,
  security flaw, or implementing a new feature or business rule in the AvaliaTech
  repository (backend Spring Boot or frontend Angular).
---

# TDD no AvaliaTech

## Princípio Central

**Nenhum bug é corrigido e nenhuma funcionalidade é entregue sem um teste automatizado que falhe antes pelo motivo esperado e passe depois da implementação — seguido de regressão e sincronização da documentação.**

Se você escreveu código de produção antes de ver o teste falhar, reverta a alteração de produção, valide a falha do teste primeiro (RED) e só então implemente a correção mínima (GREEN).

---

## Pré-requisito Obrigatório

Antes de alterar qualquer linha:
1. Consulte [AGENTS.md](../../../AGENTS.md) e o documento de área correspondente (`docs/REGRAS_DE_NEGOCIO.md`, `docs/API_REST.md`, `docs/ARQUITETURA.md` ou `docs/FRONTEND_DESIGN.md`).
2. Inspecione o código real envolvido — nunca assuma comportamento, assinaturas ou validações sem ler os arquivos.

---

## Fluxo Obrigatório para Bugs e Erros (7 Etapas)

Siga as 7 etapas nesta ordem exata, sem pular etapas mesmo sob urgência:

### 1. Identificação
- Analise o sintoma reportado, logs, status HTTP e código-fonte real (`controller/`, `service/`, `repository/`, `security/` ou `frontend/src/app/`).
- Verifique se o problema se repete em fluxos irmãos (ex.: `criar()` e `atualizar()`, ou endpoints paralelos) e identifique a **causa raiz** provável.

### 2. Reprodução
- Escreva um teste automatizado mínimo e determinístico que reproduza exatamente o defeito (incluindo casos de borda como espaços extras, maiúsculas/minúsculas, perfil `AUTOR` vs `ADMIN` ou payloads inválidos).
- No backend, prefira:
  - **Teste unitário** (JUnit 5 + Mockito) para regras isoladas de `service/` ou utilitários.
  - **Teste de integração** (`@SpringBootTest` + `MockMvc` com `@ActiveProfiles("test")`, como em `backend/src/test/java/com/unifan/avaliatech/AvaliaTechIntegrationTest.java`) para segurança JWT, validações HTTP, transações e consultas JPA. Prefira criar uma classe `*Test.java` focada (ou usar `@Order` maior que `2` se estender `AvaliaTechIntegrationTest`) para não quebrar a asserção de banco limpo do `@Order(1)`.

### 3. Falha (RED)
- Execute o novo teste **antes** de alterar código de produção:
  ```powershell
  Set-Location backend
  mvn test -Dtest=NomeDaClasseDeTeste#nomeDoMetodo
  ```
- **Confirme que ele falha pelo motivo esperado** (ex.: esperava `409 Conflict`, recebeu `201 Created` — e não falha por erro de compilação ou setup). Se o teste já passar, ele não reproduziu o bug.

### 4. Correção (GREEN)
- Implemente a **menor alteração necessária** para corrigir a causa raiz, seguindo a arquitetura do AvaliaTech (Controller → Service `@Transactional` → Repository; exceções padronizadas em `com.unifan.avaliatech.exception`).
- Não misture refatorações não solicitadas nem alterações fora de escopo nesta etapa.

### 5. Validação
- Execute novamente o teste criado na etapa 2:
  ```powershell
  Set-Location backend
  mvn test -Dtest=NomeDaClasseDeTeste#nomeDoMetodo
  ```
- Confirme aprovação verde (exit code `0`) sem suprimir asserções.

### 6. Regressão
- Execute toda a suíte relacionada para garantir que a correção não comprometeu outras regras:
  ```powershell
  Set-Location backend
  mvn test
  ```
- Se a alteração tocar contratos REST (DTOs/endpoints) ou código Angular, valide também o build do frontend:
  ```powershell
  Set-Location frontend
  npm run build
  ```
- **Nota sobre testes no Frontend:** `frontend/angular.json` atualmente não possui target `test` (`skipTests: true`). Nunca alegue que `ng test` passou. Para bugs de lógica pura no frontend, reproduza o cenário via teste automatizado (adicionando/configurando um runner se apropriado e documentando em `docs/FRONTEND_DESIGN.md`) ou verificação reproduzível antes da correção, seguida obrigatoriamente de `npm run build`.

### 7. Documentação
- Verifique explicitamente se a correção alterou ou esclareceu:
  - Regras de negócio ou permissões → atualize `docs/REGRAS_DE_NEGOCIO.md`.
  - Endpoints, filtros, `sortBy`, status HTTP ou DTOs → atualize `docs/API_REST.md`.
  - Arquitetura, segurança, banco, storage ou build → atualize `docs/ARQUITETURA.md` / `COMO_EXECUTAR.md`.
  - Rotas, guards, Signals, tokens CSS ou testes no Angular → atualize `docs/FRONTEND_DESIGN.md`.
  - Novos arquivos `.md` ou diretórios relevantes → atualize os mapas em `AGENTS.md`.
- Se nenhuma regra/contrato/estrutura mudou (apenas correção interna sem impacto documentável), registre brevemente essa checagem na resposta final.

---

## Fluxo TDD para Novas Funcionalidades

Aplique o mesmo ciclo ao criar novos recursos:

1. **Consultar contexto:** leia `AGENTS.md` e o documento técnico correspondente para manter consistência arquitetural.
2. **Especificar com testes (RED):** escreva testes para o caminho feliz, validações (`400`), conflitos (`409`) e controle de acesso (`401`/`403` entre `ADMIN` e `AUTOR`). Execute e confirme a falha esperada.
3. **Implementação mínima (GREEN):** implemente apenas o necessário para satisfazer os testes.
4. **Refatoração (REFACTOR):** elimine duplicações mantendo 100% dos testes verdes.
5. **Regressão completa:** rode `mvn test` (backend) e `npm run build` (frontend, quando aplicável).
6. **Documentação:** atualize os documentos em `docs/` e os mapas em `AGENTS.md` na mesma entrega.

---

## Exemplo Prático no AvaliaTech (Backend MockMvc)

Exemplo de teste de reprodução de regra de integridade/conflito seguindo o padrão real de `AvaliaTechIntegrationTest.java`:

```java
@Test
void deveRetornar409AoCriarUsuarioComEmailDuplicado() throws Exception {
    String adminToken = loginAndGetToken("admin@avaliatech.edu.br", "admin123");

    mockMvc.perform(post("/api/usuarios")
                    .header("Authorization", "Bearer " + adminToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {"nome":"Dup","email":"ADMIN@AVALIATECH.EDU.BR","senha":"password123","perfil":"AUTOR"}
                            """))
            .andExpect(status().isConflict());
}
```

Ordem de execução:
1. Escrever o teste → rodar `mvn test -Dtest=AvaliaTechIntegrationTest#deveRetornar409AoCriarUsuarioComEmailDuplicado` → confirmar falha (RED).
2. Implementar a validação mínima no `Service` → reexecutar o teste → confirmar aprovação (GREEN).
3. Rodar `mvn test` completo (regressão) → revisar e atualizar `docs/REGRAS_DE_NEGOCIO.md` / `docs/API_REST.md`.

---

## Racionalizações Comuns (Proibidas)

| Desculpa | Realidade |
|---|---|
| "É urgente / temos demo em 5 minutos, vou direto corrigir." | Correções apressadas sem teste introduzem regressões silenciosas. Um teste focado leva segundos e prova o comportamento. |
| "São só 2 linhas óbvias, não precisa de teste antes." | Correções "óbvias" frequentemente ignoram casos irmãos (`PUT` vs `POST`, `trim()`, case-insensitivity) que o teste expõe imediatamente. |
| "Escrevo o teste depois da correção." | Teste escrito depois nunca foi observado falhando — você não provou que ele detectaria o bug. |
| "Foi só um bugfix pequeno, não precisa mexer na documentação." | Se o bugfix impõe uma nova validação, código HTTP (`409`/`400`) ou restrição de domínio, a documentação fica desatualizada se não for sincronizada na Etapa 7. |
| "Já rodei o teste específico, não preciso da regressão completa." | Mudanças em `Service`, `SecurityConfig` ou `GlobalExceptionHandler` afetam múltiplos módulos; rode `mvn test` completo antes de encerrar. |
| "Vou rodar `ng test` no frontend para validar." | `frontend/angular.json` não tem target `test` configurado. Valide com `npm run build` e nunca reporte execução de testes inexistentes. |

---

## Sinais de Alerta (Pare e Corrija o Processo)

- Você editou um arquivo em `backend/src/main/` antes de rodar um teste falhando (RED).
- Você concluiu um bugfix sem verificar `docs/REGRAS_DE_NEGOCIO.md`, `docs/API_REST.md` ou `AGENTS.md`.
- Você está prestes a declarar "corrigido" sem ter executado `mvn test` (e `npm run build` se mexeu no frontend) **após** a última edição.
- Você ignorou o teste do cenário de permissão `AUTOR` vs `ADMIN` em um endpoint protegido.

---

## Resumo Rápido

| Etapa | Ação | Evidência Obrigatória |
|---|---|---|
| 1. Identificação | Ler `AGENTS.md`, `docs/` e código real | Causa raiz e pontos afetados identificados |
| 2. Reprodução | Criar teste automatizado para o bug | Teste cobre o caso falho e bordas |
| 3. Falha (RED) | Executar teste isolado antes da correção | Saída real falhando pelo motivo esperado |
| 4. Correção (GREEN) | Menor alteração possível na causa raiz | Diff mínimo e aderente à arquitetura |
| 5. Validação | Reexecutar teste isolado | Teste aprovado (exit 0) |
| 6. Regressão | `mvn test` (+ `npm run build` se frontend) | Suíte inteira verde sem regressões |
| 7. Documentação | Atualizar `docs/*.md` e `AGENTS.md` | Docs sincronizados ou checagem confirmada |
