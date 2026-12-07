package com.unifan.avaliatech.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.DashboardDtos.AtividadeResponse;
import com.unifan.avaliatech.dto.DashboardDtos.AvaliacaoRecenteResponse;
import com.unifan.avaliatech.dto.DashboardDtos.DashboardResponse;
import com.unifan.avaliatech.dto.DashboardDtos.MensalPoint;
import com.unifan.avaliatech.entity.AtividadeRecente;
import com.unifan.avaliatech.entity.Avaliacao;
import com.unifan.avaliatech.entity.AvaliacaoQuestao;
import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.repository.AtividadeRecenteRepository;
import com.unifan.avaliatech.repository.AvaliacaoRepository;
import com.unifan.avaliatech.repository.CursoRepository;
import com.unifan.avaliatech.repository.DisciplinaRepository;
import com.unifan.avaliatech.repository.QuestaoRepository;
import com.unifan.avaliatech.repository.TemplateAvaliacaoRepository;
import com.unifan.avaliatech.repository.UsuarioRepository;
import com.unifan.avaliatech.security.AuthenticatedUser;

@Service
public class DashboardService {

    private final UsuarioRepository usuarioRepository;
    private final CursoRepository cursoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final QuestaoRepository questaoRepository;
    private final TemplateAvaliacaoRepository templateRepository;
    private final AtividadeRecenteRepository atividadeRepository;

    public DashboardService(UsuarioRepository usuarioRepository,
                            CursoRepository cursoRepository,
                            DisciplinaRepository disciplinaRepository,
                            AvaliacaoRepository avaliacaoRepository,
                            QuestaoRepository questaoRepository,
                            TemplateAvaliacaoRepository templateRepository,
                            AtividadeRecenteRepository atividadeRepository) {
        this.usuarioRepository = usuarioRepository;
        this.cursoRepository = cursoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.questaoRepository = questaoRepository;
        this.templateRepository = templateRepository;
        this.atividadeRepository = atividadeRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse obterVisaoGeral(AuthenticatedUser currentUser) {
        long totalUsuarios = usuarioRepository.count();
        long totalCursos = cursoRepository.count();
        long cursosAtivos = cursoRepository.countByAtivo(true);
        long totalDisciplinas = disciplinaRepository.count();
        Set<Long> disciplinasPermitidas = currentUser.isAdmin()
                ? Set.of()
                : usuarioRepository.findWithVinculosById(currentUser.id())
                        .map(u -> u.getDisciplinas().stream().map(Disciplina::getId).collect(Collectors.toSet()))
                        .orElse(Set.of());
        long totalQuestoes = currentUser.isAdmin()
                ? questaoRepository.count()
                : (disciplinasPermitidas.isEmpty() ? 0L : questaoRepository.countByDisciplinaIdIn(disciplinasPermitidas));
        long totalTemplates = templateRepository.count();
        long totalAvaliacoes = currentUser.isAdmin()
                ? avaliacaoRepository.count()
                : avaliacaoRepository.countByAutorId(currentUser.id());

        // Consulta somente timestamps dos últimos 6 meses (sem full-table scan)
        YearMonth atual = YearMonth.now();
        LocalDateTime inicioJanela = atual.minusMonths(5).atDay(1).atStartOfDay();

        List<LocalDateTime> datasAvaliacoes = currentUser.isAdmin()
                ? avaliacaoRepository.findCriadoEmDesde(inicioJanela)
                : avaliacaoRepository.findCriadoEmDesdePorAutor(currentUser.id(), inicioJanela);
        List<LocalDateTime> datasQuestoes = currentUser.isAdmin()
                ? questaoRepository.findCriadoEmDesde(inicioJanela)
                : (disciplinasPermitidas.isEmpty()
                        ? List.of()
                        : questaoRepository.findCriadoEmDesdePorDisciplinas(inicioJanela, disciplinasPermitidas));

        Locale ptBr = Locale.of("pt", "BR");
        List<MensalPoint> visaoGeral = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = atual.minusMonths(i);
            long avCount = datasAvaliacoes.stream().filter(dt -> YearMonth.from(dt).equals(ym)).count();
            long qCount = datasQuestoes.stream().filter(dt -> YearMonth.from(dt).equals(ym)).count();
            String mesLabel = ym.getMonth().getDisplayName(TextStyle.SHORT, ptBr).replace(".", "");
            mesLabel = Character.toUpperCase(mesLabel.charAt(0)) + mesLabel.substring(1);
            visaoGeral.add(new MensalPoint(mesLabel, avCount, qCount));
        }

        // Atividades filtradas por perfil para evitar vazamento de dados restritos ao AUTOR
        List<AtividadeRecente> atividadesEntidades = currentUser.isAdmin()
                ? atividadeRepository.findTop8ByOrderByCriadoEmDesc()
                : atividadeRepository.findRecentesParaAutor(currentUser.id(), PageRequest.of(0, 8));

        List<AtividadeResponse> atividades = atividadesEntidades.stream()
                .map(a -> new AtividadeResponse(a.getId(), a.getTipo(), a.getTitulo(), a.getDescricao(), a.getCriadoEm()))
                .toList();

        List<Avaliacao> recentesEntidades = currentUser.isAdmin()
                ? avaliacaoRepository.findTop5ByOrderByCriadoEmDesc()
                : avaliacaoRepository.findTop5ByAutorIdOrderByCriadoEmDesc(currentUser.id());

        List<AvaliacaoRecenteResponse> avaliacoesRecentes = recentesEntidades.stream()
                .map(a -> new AvaliacaoRecenteResponse(
                        a.getId(),
                        a.getTitulo(),
                        a.getCurso().getNome(),
                        a.getDisciplina().getNome(),
                        a.getTipo(),
                        a.getDataAplicacao(),
                        a.getItens().stream().map(AvaliacaoQuestao::getValor).reduce(BigDecimal.ZERO, BigDecimal::add)
                ))
                .toList();

        return new DashboardResponse(
                totalUsuarios,
                totalCursos,
                totalDisciplinas,
                totalAvaliacoes,
                totalQuestoes,
                totalTemplates,
                cursosAtivos,
                visaoGeral,
                atividades,
                avaliacoesRecentes
        );
    }
}
