package com.unifan.avaliatech.dto;

import java.time.LocalDateTime;

import com.unifan.avaliatech.entity.TurnoDisciplina;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class DisciplinaDtos {
    private DisciplinaDtos() {}

    public record DisciplinaRequest(
            @NotBlank(message = "Nome da disciplina é obrigatório")
            @Size(min = 2, max = 120, message = "Nome da disciplina deve ter entre 2 e 120 caracteres")
            String nome,
            @Size(max = 500, message = "Descrição deve ter no máximo 500 caracteres")
            String descricao,
            @NotNull(message = "Carga horária é obrigatória")
            @Min(value = 1, message = "Carga horária deve ser maior que zero")
            Integer cargaHoraria,
            @NotNull(message = "Turno é obrigatório")
            TurnoDisciplina turno,
            @NotNull(message = "Curso é obrigatório")
            Long cursoId
    ) {}

    public record DisciplinaResponse(
            Long id,
            String nome,
            String descricao,
            Integer cargaHoraria,
            TurnoDisciplina turno,
            Long cursoId,
            String cursoNome,
            LocalDateTime criadoEm
    ) {}

    public record DisciplinaResumoResponse(
            long total,
            long noturno,
            long vespertino,
            long outrosTurnos
    ) {}
}
