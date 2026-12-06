package com.unifan.avaliatech.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.unifan.avaliatech.entity.NivelDificuldade;
import com.unifan.avaliatech.entity.TipoAvaliacao;
import com.unifan.avaliatech.entity.TipoQuestao;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class AvaliacaoDtos {
    private AvaliacaoDtos() {}

    public record AvaliacaoQuestaoRequest(
            @NotNull(message = "Questão é obrigatória")
            Long questaoId,
            @NotNull(message = "Valor da questão é obrigatório")
            @DecimalMin(value = "0.1", message = "Valor da questão deve ser maior que zero")
            @DecimalMax(value = "999.99", message = "Valor da questão deve ser no máximo 999.99")
            @Digits(integer = 3, fraction = 2, message = "Valor da questão deve ter no máximo 2 casas decimais")
            BigDecimal valor
    ) {}

    public record AvaliacaoRequest(
            @NotBlank(message = "Título da avaliação é obrigatório")
            @Size(min = 3, max = 160, message = "Título deve ter entre 3 e 160 caracteres")
            String titulo,
            @NotBlank(message = "Semestre é obrigatório")
            @Size(max = 20, message = "Semestre deve ter no máximo 20 caracteres")
            String semestre,
            @NotBlank(message = "Docente é obrigatório")
            @Size(max = 120, message = "Docente deve ter no máximo 120 caracteres")
            String docente,
            @NotNull(message = "Data de aplicação é obrigatória")
            LocalDate dataAplicacao,
            @NotNull(message = "Tipo de avaliação é obrigatório")
            TipoAvaliacao tipo,
            @Size(max = 1500, message = "Instruções devem ter no máximo 1500 caracteres")
            String instrucoes,
            @NotNull(message = "Curso é obrigatório")
            Long cursoId,
            @NotNull(message = "Disciplina é obrigatória")
            Long disciplinaId,
            Long templateId,
            @NotEmpty(message = "Selecione ao menos uma questão para a avaliação")
            List<@NotNull(message = "Item de questão inválido") @Valid AvaliacaoQuestaoRequest> itens
    ) {}

    public record AvaliacaoItemResponse(
            Long id,
            Long questaoId,
            String enunciado,
            TipoQuestao tipo,
            NivelDificuldade dificuldade,
            BigDecimal valor,
            Integer ordem
    ) {}

    public record AvaliacaoResponse(
            Long id,
            String titulo,
            String semestre,
            String docente,
            LocalDate dataAplicacao,
            TipoAvaliacao tipo,
            String instrucoes,
            Long cursoId,
            String cursoNome,
            Long disciplinaId,
            String disciplinaNome,
            Long autorId,
            String autorNome,
            Long templateId,
            String templateNome,
            BigDecimal pontuacaoTotal,
            int totalQuestoes,
            List<AvaliacaoItemResponse> itens,
            LocalDateTime criadoEm
    ) {}
}
