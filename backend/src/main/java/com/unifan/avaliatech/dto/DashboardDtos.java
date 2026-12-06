package com.unifan.avaliatech.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.entity.TipoAvaliacao;

public final class DashboardDtos {
    private DashboardDtos() {}

    public record MensalPoint(
            String mes,
            long avaliacoes,
            long questoes
    ) {}

    public record AtividadeResponse(
            Long id,
            TipoAtividade tipo,
            String titulo,
            String descricao,
            LocalDateTime criadoEm
    ) {}

    public record AvaliacaoRecenteResponse(
            Long id,
            String titulo,
            String cursoNome,
            String disciplinaNome,
            TipoAvaliacao tipo,
            LocalDate dataAplicacao,
            BigDecimal pontuacaoTotal
    ) {}

    public record DashboardResponse(
            long totalUsuarios,
            long totalCursos,
            long totalDisciplinas,
            long totalAvaliacoes,
            long totalQuestoes,
            long totalTemplates,
            long cursosAtivos,
            List<MensalPoint> visaoGeral,
            List<AtividadeResponse> ultimasAtividades,
            List<AvaliacaoRecenteResponse> avaliacoesRecentes
    ) {}
}
