package com.unifan.avaliatech.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.unifan.avaliatech.entity.NivelDificuldade;
import com.unifan.avaliatech.entity.TipoQuestao;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class QuestaoDtos {
    private QuestaoDtos() {}

    public record AlternativaRequest(
            @NotBlank(message = "Texto da alternativa é obrigatório")
            @Size(max = 1000, message = "Texto da alternativa deve ter no máximo 1000 caracteres")
            String texto,
            boolean correta
    ) {}

    public record AlternativaResponse(
            Long id,
            String texto,
            boolean correta,
            Integer ordem
    ) {}

    public record QuestaoRequest(
            @NotBlank(message = "Enunciado é obrigatório")
            @Size(min = 5, max = 3000, message = "Enunciado deve ter entre 5 e 3000 caracteres")
            String enunciado,
            @NotNull(message = "Tipo da questão é obrigatório")
            TipoQuestao tipo,
            @NotNull(message = "Nível de dificuldade é obrigatório")
            NivelDificuldade dificuldade,
            @Size(max = 2000, message = "Resposta esperada deve ter no máximo 2000 caracteres")
            String respostaEsperada,
            @NotNull(message = "Disciplina é obrigatória")
            Long disciplinaId,
            List<@NotNull(message = "Alternativa inválida") @Valid AlternativaRequest> alternativas
    ) {}

    public record QuestaoResponse(
            Long id,
            String enunciado,
            TipoQuestao tipo,
            NivelDificuldade dificuldade,
            String respostaEsperada,
            Long disciplinaId,
            String disciplinaNome,
            Long cursoId,
            String cursoNome,
            Long autorId,
            String autorNome,
            List<AlternativaResponse> alternativas,
            boolean utilizadaEmAvaliacao,
            LocalDateTime criadoEm
    ) {}

    public record QuestaoResumoResponse(
            long total,
            long abertas,
            long multiplaEscolha
    ) {}
}
