package com.unifan.avaliatech;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class AvaliaTechIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAndGetToken(String email, String senha) throws Exception {
        String payload = """
                {"email":"%s","senha":"%s"}
                """.formatted(email, senha);
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.get("token").asString();
    }

    private long extractId(MvcResult res) throws Exception {
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("id").asLong();
    }

    @Test
    @Order(1)
    void sistemaIniciaSemDadosFicticiosEExigeJwt() throws Exception {
        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/cursos"))
                .andExpect(status().isUnauthorized());

        String adminToken = loginAndGetToken("admin@avaliatech.edu.br", "admin123");

        // Banco inicia limpo: 1 admin bootstrap e zero dados fictícios
        mockMvc.perform(get("/api/dashboard").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsuarios").value(1))
                .andExpect(jsonPath("$.totalCursos").value(0))
                .andExpect(jsonPath("$.totalDisciplinas").value(0))
                .andExpect(jsonPath("$.totalQuestoes").value(0))
                .andExpect(jsonPath("$.totalAvaliacoes").value(0))
                .andExpect(jsonPath("$.totalTemplates").value(0));
    }

    @Test
    @Order(2)
    void fluxoCompletoDeCrudRegrasAv2SegurancaEPdf() throws Exception {
        String adminToken = loginAndGetToken("admin@avaliatech.edu.br", "admin123");

        // 1. Admin cria 2 cursos
        long cursoA = extractId(mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Engenharia de Software","descricao":"Curso de ES","formato":"PRESENCIAL","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        long cursoB = extractId(mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Redes","descricao":"Curso de Redes","formato":"EAD","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        // 2. Admin cria 2 disciplinas (uma associada ao autor, outra não)
        long discVinculada = extractId(mockMvc.perform(post("/api/disciplinas")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"POO","descricao":"Java","cargaHoraria":80,"turno":"NOTURNO","cursoId":%d}
                                """.formatted(cursoA)))
                .andExpect(status().isCreated())
                .andReturn());

        long discNaoVinculada = extractId(mockMvc.perform(post("/api/disciplinas")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Roteamento","descricao":"TCP/IP","cargaHoraria":60,"turno":"VESPERTINO","cursoId":%d}
                                """.formatted(cursoB)))
                .andExpect(status().isCreated())
                .andReturn());

        // 3. Admin cria usuário AUTOR vinculado apenas à disciplina POO
        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Maria Professora",
                                  "email":"maria@avaliatech.edu.br",
                                  "senha":"prof123",
                                  "perfil":"AUTOR",
                                  "cursoIds":[%d],
                                  "disciplinaIds":[%d]
                                }
                                """.formatted(cursoA, discVinculada)))
                .andExpect(status().isCreated());

        // Email duplicado retorna 409 Conflict
        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Dup","email":"maria@avaliatech.edu.br","senha":"password123","perfil":"AUTOR"}
                                """))
                .andExpect(status().isConflict());

        // 4. Admin cria Template e testa upload/download UTF-8 + extensão proibida
        long templateId = extractId(mockMvc.perform(post("/api/templates")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Modelo Oficial","instituicao":"UNIFAN","cabecalho":"Avaliação","rodape":"Boa prova","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        MockMultipartFile exeFile = new MockMultipartFile("arquivo", "script.exe", "application/octet-stream", "MZ".getBytes());
        mockMvc.perform(multipart("/api/templates/{id}/arquivo", templateId)
                        .file(exeFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        MockMultipartFile pngFile = new MockMultipartFile("arquivo", "Cabeçalho_Avaliação.png", "image/png", new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47});
        mockMvc.perform(multipart("/api/templates/{id}/arquivo", templateId)
                        .file(pngFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.possuiArquivo").value(true));

        mockMvc.perform(get("/api/templates/{id}/arquivo", templateId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", Matchers.containsString("UTF-8''")));

        mockMvc.perform(delete("/api/templates/{id}/arquivo", templateId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.possuiArquivo").value(false));

        // 5. Login como AUTOR e validação de permissões
        String autorToken = loginAndGetToken("maria@avaliatech.edu.br", "prof123");

        mockMvc.perform(get("/api/usuarios").header("Authorization", "Bearer " + autorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + autorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Direito","descricao":"Curso","formato":"PRESENCIAL","ativo":true}
                                """))
                .andExpect(status().isForbidden());

        // Autor NÃO pode criar questão em disciplina não vinculada
        mockMvc.perform(post("/api/questoes")
                        .header("Authorization", "Bearer " + autorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enunciado":"O que é TCP?","tipo":"ABERTA","dificuldade":"FACIL","disciplinaId":%d}
                                """.formatted(discNaoVinculada)))
                .andExpect(status().isForbidden());

        // Autor PODE criar questão na disciplina vinculada
        long questaoAutorId = extractId(mockMvc.perform(post("/api/questoes")
                        .header("Authorization", "Bearer " + autorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "enunciado":"Qual princípio garante responsabilidade única?",
                                  "tipo":"MULTIPLA_ESCOLHA",
                                  "dificuldade":"FACIL",
                                  "disciplinaId":%d,
                                  "alternativas":[
                                    {"texto":"SRP","correta":true},
                                    {"texto":"OCP","correta":false}
                                  ]
                                }
                                """.formatted(discVinculada)))
                .andExpect(status().isCreated())
                .andReturn());

        // Autor cria avaliação própria e segundo Autor cria avaliação separada (Admin é somente consulta em provas)
        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Carlos Professor",
                                  "email":"carlos@avaliatech.edu.br",
                                  "senha":"prof123",
                                  "perfil":"AUTOR",
                                  "cursoIds":[%d],
                                  "disciplinaIds":[%d]
                                }
                                """.formatted(cursoA, discVinculada)))
                .andExpect(status().isCreated());
        String outroAutorToken = loginAndGetToken("carlos@avaliatech.edu.br", "prof123");

        long avAutorId = extractId(mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + autorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"AV2 - POO",
                                  "semestre":"2026.2",
                                  "docente":"Maria Professora",
                                  "dataAplicacao":"2026-12-10",
                                  "tipo":"AV2",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "templateId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoA, discVinculada, templateId, questaoAutorId)))
                .andExpect(status().isCreated())
                .andReturn());

        long avOutroAutorId = extractId(mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + outroAutorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"AV1 - Carlos",
                                  "semestre":"2026.2",
                                  "docente":"Carlos Professor",
                                  "dataAplicacao":"2026-12-11",
                                  "tipo":"AV1",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoA, discVinculada, questaoAutorId)))
                .andExpect(status().isCreated())
                .andReturn());

        // 6. Integridade: não pode excluir curso/questão vinculados nem mudar disciplina/curso
        mockMvc.perform(delete("/api/cursos/{id}", cursoA).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());
        mockMvc.perform(delete("/api/questoes/{id}", questaoAutorId).header("Authorization", "Bearer " + autorToken))
                .andExpect(status().isConflict());
        mockMvc.perform(put("/api/questoes/{id}", questaoAutorId)
                        .header("Authorization", "Bearer " + autorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enunciado":"Alterando disciplina","tipo":"ABERTA","dificuldade":"FACIL","disciplinaId":%d}
                                """.formatted(discNaoVinculada)))
                .andExpect(status().isConflict());
        mockMvc.perform(put("/api/disciplinas/{id}", discVinculada)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"POO","descricao":"Java","cargaHoraria":80,"turno":"NOTURNO","cursoId":%d}
                                """.formatted(cursoB)))
                .andExpect(status().isConflict());

        // 7. Isolamento de PDF e Dashboard para AUTOR
        mockMvc.perform(get("/api/avaliacoes/{id}/pdf", avOutroAutorId).header("Authorization", "Bearer " + autorToken))
                .andExpect(status().isForbidden());

        MvcResult pdfResult = mockMvc.perform(get("/api/avaliacoes/{id}/pdf", avAutorId)
                        .header("Authorization", "Bearer " + autorToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andReturn();
        byte[] pdfBytes = pdfResult.getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(500);
        assertThat(new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        MvcResult autorDash = mockMvc.perform(get("/api/dashboard").header("Authorization", "Bearer " + autorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAvaliacoes").value(1))
                .andReturn();
        for (JsonNode act : objectMapper.readTree(autorDash.getResponse().getContentAsString()).get("ultimasAtividades")) {
            assertThat(act.get("tipo").asString()).isNotIn("USUARIO", "TEMPLATE");
        }

        // 8. Segurança: sortBy traversal, autoproteção de admin e troca de próprio e-mail mantendo JWT
        mockMvc.perform(get("/api/questoes?sortBy=autor.senha").header("Authorization", "Bearer " + autorToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/cursos/invalido").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/api/usuarios/1")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Administrador","email":"admin@avaliatech.edu.br","perfil":"AUTOR","ativo":true}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/usuarios/perfil")
                        .header("Authorization", "Bearer " + autorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Maria Professora","email":"maria@avaliatech.edu.br","novaSenha":"novaSenha123"}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/usuarios/perfil")
                        .header("Authorization", "Bearer " + autorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Maria Professora","email":"maria.nova@avaliatech.edu.br"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + autorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("maria.nova@avaliatech.edu.br"));
    }
}
