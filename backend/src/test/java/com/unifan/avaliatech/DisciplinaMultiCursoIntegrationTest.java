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
class DisciplinaMultiCursoIntegrationTest {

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
    void devePermitirVincularDisciplinaAMultiplosCursosComIntegridade() throws Exception {
        String adminToken = loginAndGetToken("admin@avaliatech.edu.br", "admin123");

        // 1. Admin cria 3 cursos
        long cursoSI = extractId(mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Sistemas de Informação","formato":"PRESENCIAL","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        long cursoADS = extractId(mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Análise e Desenvolvimento de Sistemas","formato":"EAD","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        long cursoEng = extractId(mockMvc.perform(post("/api/cursos")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"nome":"Engenharia de Computação","formato":"PRESENCIAL","ativo":true}
                                """))
                .andExpect(status().isCreated())
                .andReturn());

        // 2. Admin cria disciplina Banco de Dados vinculada a 2 cursos (SI e ADS)
        long discBD = extractId(mockMvc.perform(post("/api/disciplinas")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Banco de Dados",
                                  "descricao":"Modelagem e SQL",
                                  "cargaHoraria":80,
                                  "turno":"NOTURNO",
                                  "cursoIds":[%d, %d]
                                }
                                """.formatted(cursoSI, cursoADS)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cursos.length()").value(2))
                .andReturn());

        // 3. Listagem sem filtro não duplica disciplina; filtro por curso funciona para ambos
        mockMvc.perform(get("/api/disciplinas").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/disciplinas").param("cursoId", String.valueOf(cursoSI))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/disciplinas").param("cursoId", String.valueOf(cursoADS))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/disciplinas").param("cursoId", String.valueOf(cursoEng))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));

        // Contagem de disciplinas em cada curso
        mockMvc.perform(get("/api/cursos/{id}", cursoSI).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDisciplinas").value(1));
        mockMvc.perform(get("/api/cursos/{id}", cursoADS).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDisciplinas").value(1));
        mockMvc.perform(get("/api/cursos/{id}", cursoEng).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalDisciplinas").value(0));

        // 4. Professor vinculado à disciplina cria questão e avaliações em SI e em ADS (mas não em Eng)
        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Prof Banco",
                                  "email":"banco@avaliatech.edu.br",
                                  "senha":"prof123",
                                  "perfil":"AUTOR",
                                  "cursoIds":[%d, %d],
                                  "disciplinaIds":[%d]
                                }
                                """.formatted(cursoSI, cursoADS, discBD)))
                .andExpect(status().isCreated());
        String profToken = loginAndGetToken("banco@avaliatech.edu.br", "prof123");

        long questaoId = extractId(mockMvc.perform(post("/api/questoes")
                        .header("Authorization", "Bearer " + profToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enunciado":"O que é chave estrangeira?","tipo":"ABERTA","dificuldade":"FACIL","disciplinaId":%d}
                                """.formatted(discBD)))
                .andExpect(status().isCreated())
                .andReturn());

        // Avaliação em SI -> 201
        mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + profToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"AV1 BD - SI",
                                  "semestre":"2026.2",
                                  "docente":"Prof Banco",
                                  "dataAplicacao":"2026-12-15",
                                  "tipo":"AV1",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoSI, discBD, questaoId)))
                .andExpect(status().isCreated());

        // Avaliação em ADS -> 201
        mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + profToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"AV1 BD - ADS",
                                  "semestre":"2026.2",
                                  "docente":"Prof Banco",
                                  "dataAplicacao":"2026-12-16",
                                  "tipo":"AV1",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoADS, discBD, questaoId)))
                .andExpect(status().isCreated());

        // Avaliação em Eng (curso não vinculado à disciplina) -> 400
        mockMvc.perform(post("/api/avaliacoes")
                        .header("Authorization", "Bearer " + profToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titulo":"AV1 BD - Eng",
                                  "semestre":"2026.2",
                                  "docente":"Prof Banco",
                                  "dataAplicacao":"2026-12-17",
                                  "tipo":"AV1",
                                  "cursoId":%d,
                                  "disciplinaId":%d,
                                  "itens":[{"questaoId":%d,"valor":10.0}]
                                }
                                """.formatted(cursoEng, discBD, questaoId)))
                .andExpect(status().isBadRequest());

        // 5. Admin PODE adicionar Eng à disciplina mesmo já havendo avaliações em SI e ADS
        mockMvc.perform(put("/api/disciplinas/{id}", discBD)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Banco de Dados",
                                  "descricao":"Modelagem e SQL",
                                  "cargaHoraria":80,
                                  "turno":"NOTURNO",
                                  "cursoIds":[%d, %d, %d]
                                }
                                """.formatted(cursoSI, cursoADS, cursoEng)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cursos.length()").value(3));

        // 6. Admin NÃO pode remover SI pois há avaliação de BD vinculada a SI (409 Conflict)
        mockMvc.perform(put("/api/disciplinas/{id}", discBD)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Banco de Dados",
                                  "descricao":"Modelagem e SQL",
                                  "cargaHoraria":80,
                                  "turno":"NOTURNO",
                                  "cursoIds":[%d, %d]
                                }
                                """.formatted(cursoADS, cursoEng)))
                .andExpect(status().isConflict());

        // 7. Admin PODE remover Eng pois não há avaliação de BD em Eng
        mockMvc.perform(put("/api/disciplinas/{id}", discBD)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome":"Banco de Dados",
                                  "descricao":"Modelagem e SQL",
                                  "cargaHoraria":80,
                                  "turno":"NOTURNO",
                                  "cursoIds":[%d, %d]
                                }
                                """.formatted(cursoSI, cursoADS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cursos.length()").value(2));

        // 8. Integridade: não pode excluir cursoADS pois Banco de Dados está vinculada a ele (409)
        mockMvc.perform(delete("/api/cursos/{id}", cursoADS).header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict());
    }
}
