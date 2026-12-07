package com.unifan.avaliatech.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

import com.unifan.avaliatech.dto.UsuarioDtos.VinculoResumo;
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
            Long cursoId,
            List<Long> cursoIds
    ) {
        public List<Long> resolverCursoIds() {
            if (cursoIds != null && !cursoIds.isEmpty()) {
                return cursoIds.stream().filter(Objects::nonNull).distinct().toList();
            }
            if (cursoId != null) {
                return List.of(cursoId);
            }
            return List.of();
        }
    }

    public record DisciplinaResponse(
            Long id,
            String nome,
            String descricao,
            Integer cargaHoraria,
            TurnoDisciplina turno,
            List<VinculoResumo> cursos,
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
