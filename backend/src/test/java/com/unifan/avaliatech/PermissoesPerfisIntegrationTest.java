package com.unifan.avaliatech;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class PermissoesPerfisIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String email, String senha) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","senha":"%s"}
                                """.formatted(email, senha)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("token").asString();
    }

    private long extractId(MvcResult res) throws Exception {
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    @Test
    void deveAplicarSeparacaoEstritaDePermissoesEntreAdminEAutor() throws Exception {
        String adminToken = loginAndGetToken("admin@avaliatech.edu.br", "admin123");

        // Admin configura estrutura institucional: 2 cursos, 2 disciplinas, 1 template e 2 autores
        long cursoA = extractId(mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Sistemas de Informação","descricao":"SI","formato":"PRESENCIAL","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        long cursoB = extractId(mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Ciência da Computação","descricao":"CC","formato":"PRESENCIAL","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        long discA = extractId(mockMvc.perform(post("/api/disciplinas")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Banco de Dados","descricao":"SQL","cargaHoraria":80,"turno":"NOTURNO","cursoId":%d}
                                """.formatted(cursoA)))
                .andExpect(status().isCreated())
                .andReturn());

        long discB = extractId(mockMvc.perform(post("/api/disciplinas")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Compiladores","descricao":"AST","cargaHoraria":80,"turno":"MATUTINO","cursoId":%d}
                                """.formatted(cursoB)))
                .andExpect(status().isCreated())
                .andReturn());

        long templateId = extractId(mockMvc.perform(post("/api/templates")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Template UNIFAN","instituicao":"UNIFAN","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Prof Ana",
                                  "email":"ana@avaliatech.edu.br",
                                  "senha":"prof123",
                                  "perfil":"AUTOR",
                                  "cursoIds":[%d],
                                  "disciplinaIds":[%d]
                                }
                                """.formatted(cursoA, discA)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Prof Bruno",
                                  "email":"bruno@avaliatech.edu.br",
                                  "senha":"prof123",
                                  "perfil":"AUTOR",
                                  "cursoIds":[%d],
                                  "disciplinaIds":[%d]
                                }
                                """.formatted(cursoB, discB)))
                .andExpect(status().isCreated());

        String anaToken = loginAndGetToken("ana@avaliatech.edu.br", "prof123");
        String brunoToken = loginAndGetToken("bruno@avaliatech.edu.br", "prof123");

        // 1. AUTOR bloqueado em gestão de Usuários, Cursos, Disciplinas e Templates (403)
        mockMvc.perform(get("/api/usuarios").header("Authorization", "Bearer " + anaToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + anaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Teste","formato":"EAD","ativo":true}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/disciplinas")
                        .header("Authorization", "Bearer " + anaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"IA","cargaHoraria":60,"turno":"NOTURNO","cursoId":%d}
                                """.formatted(cursoA)))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/templates")
                        .header("Authorization", "Bearer " + anaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Template Autor","ativo":true}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/templates/{id}", templateId).header("Authorization", "Bearer " + anaToken))
                .andExpect(status().isForbidden());

        // 2. ADMIN bloqueado para criar questões (somente AUTOR cria/edita/exclui questões)
        mockMvc.perform(post("/api/questoes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enunciado":"Admin tentando criar questão","tipo":"ABERTA","dificuldade":"FACIL","disciplinaId":%d}
                                """.formatted(discA)))
                .andExpect(status().isForbidden());

        // Autores criam questões em suas respectivas disciplinas vinculadas
        long questaoAna = extractId(mockMvc.perform(post("/api/questoes")
                        .header("Authorization", "Bearer " + anaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enunciado":"Explique normalização 3FN.","tipo":"ABERTA","dificuldade":"MEDIA","disciplinaId":%d}
                                """.formatted(discA)))
                .andExpect(status().isCreated())
                .andReturn());

        long questaoBruno = extractId(mockMvc.perform(post("/api/questoes")
                        .header("Authorization", "Bearer " + brunoToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enunciado":"O que faz o analisador léxico?","tipo":"ABERTA","dificuldade":"FACIL","disciplinaId":%d}
                                """.formatted(discB)))
                .andExpect(status().isCreated())
                .andReturn());

        // ADMIN bloqueado para editar/excluir questões existentes, mas pode consultar todas
        mockMvc.perform(get("/api/questoes").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));
        mockMvc.perform(get("/api/questoes/resumo").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2));

        // Isolamento de visualização de questões por disciplina vinculada ao AUTOR:
        // Ana (vinculada só a discA) vê apenas a questão da discA, não a do Bruno (discB)
        mockMvc.perform(get("/api/questoes").header("Authorization", "Bearer " + anaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(questaoAna));
        mockMvc.perform(get("/api/questoes").param("disciplinaId", String.valueOf(discB))
                        .header("Authorization", "Bearer " + anaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/questoes/resumo").header("Authorization", "Bearer " + anaToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1));
        mockMvc.perform(get("/api/questoes/{id}", questaoBruno).header("Authorization", "Bearer " + anaToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/questoes/{id}", questaoAna).header("Authorization", "Bearer " + anaToken))
                .andExpect(status().isOk());

        // Autor sem nenhuma disciplina vinculada recebe lista vazia e resumo zerado (sem erro SQL)
        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Prof Sem Vinculo",
                                  "email":"semvinculo@avaliatech.edu.br",
                                  "senha":"prof123",
                                  "perfil":"AUTOR",
                                  "cursoIds":[],
                                  "disciplinaIds":[]
                                }
                                """))
                .andExpect(status().isCreated());
        String semVinculoToken = loginAndGetToken("semvinculo@avaliatech.edu.br", "prof123");
        mockMvc.perform(get("/api/questoes").header("Authorization", "Bearer " + semVinculoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
        mockMvc.perform(get("/api/questoes/resumo").header("Authorization", "Bearer " + semVinculoToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));

        mockMvc.perform(put("/api/questoes/{id}", questaoAna)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enunciado":"Admin editando questão","tipo":"ABERTA","dificuldade":"FACIL","disciplinaId":%d}
                                """.formatted(discA)))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/questoes/{id}", questaoAna).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // 3. AUTOR NÃO pode criar avaliação em disciplina à qual não está vinculado (403)
        mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + anaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"Tentativa sem vínculo",
                                  "semestre":"2026.2",
                                  "docente":"Prof Ana",
                                  "dataAplicacao":"2026-12-15",
                                  "tipo":"AV1",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoB, discB, questaoBruno)))
                .andExpect(status().isForbidden());

        // 4. ADMIN bloqueado para criar avaliações (somente AUTOR cria/edita/exclui avaliações)
        mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"Admin tentando criar prova",
                                  "semestre":"2026.2",
                                  "docente":"Admin",
                                  "dataAplicacao":"2026-12-15",
                                  "tipo":"AV1",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoA, discA, questaoAna)))
                .andExpect(status().isForbidden());

        // 5. AUTOR cria avaliação na disciplina vinculada com sucesso
        long avAna = extractId(mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + anaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"AV2 - Banco de Dados",
                                  "semestre":"2026.2",
                                  "docente":"Prof Ana",
                                  "dataAplicacao":"2026-12-15",
                                  "tipo":"AV2",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "templateId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoA, discA, templateId, questaoAna)))
                .andExpect(status().isCreated())
                .andReturn());

        // ADMIN consulta todas as avaliações (inclusive detalhes e PDF), mas NÃO pode editar nem excluir
        mockMvc.perform(get("/api/avaliacoes").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));
        mockMvc.perform(get("/api/avaliacoes/{id}", avAna).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/avaliacoes/{id}/pdf", avAna).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(put("/api/avaliacoes/{id}", avAna)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"Admin editando prova",
                                  "semestre":"2026.2",
                                  "docente":"Admin",
                                  "dataAplicacao":"2026-12-15",
                                  "tipo":"AV2",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoA, discA, questaoAna)))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/avaliacoes/{id}", avAna).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // Outro AUTOR (Bruno) não pode acessar nem gerar PDF da avaliação da Ana
        mockMvc.perform(get("/api/avaliacoes/{id}", avAna).header("Authorization", "Bearer " + brunoToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/avaliacoes/{id}/pdf", avAna).header("Authorization", "Bearer " + brunoToken))
                .andExpect(status().isForbidden());
    }
}
