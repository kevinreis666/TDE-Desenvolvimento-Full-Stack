package com.unifan.avaliatech.dto;

import java.time.LocalDateTime;

import com.unifan.avaliatech.entity.FormatoCurso;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class CursoDtos {
    private CursoDtos() {}

    public record CursoRequest(
            @NotBlank(message = "Nome do curso é obrigatório")
            @Size(min = 2, max = 120, message = "Nome do curso deve ter entre 2 e 120 caracteres")
            String nome,
            @Size(max = 500, message = "Descrição deve ter no máximo 500 caracteres")
            String descricao,
            @NotNull(message = "Formato do curso é obrigatório")
            FormatoCurso formato,
            Boolean ativo
    ) {}

    public record CursoResponse(
            Long id,
            String nome,
            String descricao,
            FormatoCurso formato,
            boolean ativo,
            long totalDisciplinas,
            LocalDateTime criadoEm
    ) {}

    public record CursoResumoResponse(
            long total,
            long ativos,
            long inativos
    ) {}
}
