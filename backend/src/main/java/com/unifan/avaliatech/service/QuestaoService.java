package com.unifan.avaliatech.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.dto.QuestaoDtos.AlternativaRequest;
import com.unifan.avaliatech.dto.QuestaoDtos.AlternativaResponse;
import com.unifan.avaliatech.dto.QuestaoDtos.QuestaoRequest;
import com.unifan.avaliatech.dto.QuestaoDtos.QuestaoResponse;
import com.unifan.avaliatech.dto.QuestaoDtos.QuestaoResumoResponse;
import com.unifan.avaliatech.entity.Alternativa;
import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.NivelDificuldade;
import com.unifan.avaliatech.entity.Questao;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.entity.TipoQuestao;
import com.unifan.avaliatech.entity.Usuario;
import com.unifan.avaliatech.exception.BusinessException;
import com.unifan.avaliatech.exception.ConflictException;
import com.unifan.avaliatech.exception.ForbiddenOperationException;
import com.unifan.avaliatech.exception.ResourceNotFoundException;
import com.unifan.avaliatech.repository.AvaliacaoQuestaoRepository;
import com.unifan.avaliatech.repository.QuestaoRepository;
import com.unifan.avaliatech.repository.UsuarioRepository;
import com.unifan.avaliatech.security.AuthenticatedUser;

@Service
public class QuestaoService {

    private final QuestaoRepository questaoRepository;
    private final DisciplinaService disciplinaService;
    private final UsuarioRepository usuarioRepository;
    private final AvaliacaoQuestaoRepository avaliacaoQuestaoRepository;
    private final AtividadeService atividadeService;

    public QuestaoService(QuestaoRepository questaoRepository,
                          DisciplinaService disciplinaService,
                          UsuarioRepository usuarioRepository,
                          AvaliacaoQuestaoRepository avaliacaoQuestaoRepository,
                          AtividadeService atividadeService) {
        this.questaoRepository = questaoRepository;
        this.disciplinaService = disciplinaService;
        this.usuarioRepository = usuarioRepository;
        this.avaliacaoQuestaoRepository = avaliacaoQuestaoRepository;
        this.atividadeService = atividadeService;
    }

    @Transactional(readOnly = true)
    public PageResponse<QuestaoResponse> listar(Long disciplinaId,
                                                TipoQuestao tipo,
                                                NivelDificuldade dificuldade,
                                                String q,
                                                boolean somenteMinhas,
                                                Pageable pageable,
                                                AuthenticatedUser currentUser) {
        Long autorFiltro = somenteMinhas ? currentUser.id() : null;
        if (!currentUser.isAdmin()) {
            Set<Long> permitidas = obterDisciplinasVinculadas(currentUser.id());
            if (permitidas.isEmpty() || (disciplinaId != null && !permitidas.contains(disciplinaId))) {
                return PageResponse.from(Page.empty(pageable));
            }
            Page<QuestaoResponse> page = questaoRepository
                    .buscarComFiltrosPorDisciplinas(permitidas, disciplinaId, tipo, dificuldade, autorFiltro, q, pageable)
                    .map(this::toResponse);
            return PageResponse.from(page);
        }
        Page<QuestaoResponse> page = questaoRepository
                .buscarComFiltros(disciplinaId, tipo, dificuldade, autorFiltro, q, pageable)
                .map(this::toResponse);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public QuestaoResumoResponse resumo(AuthenticatedUser currentUser) {
        if (!currentUser.isAdmin()) {
            Set<Long> permitidas = obterDisciplinasVinculadas(currentUser.id());
            if (permitidas.isEmpty()) {
                return new QuestaoResumoResponse(0, 0, 0);
            }
            long total = questaoRepository.countByDisciplinaIdIn(permitidas);
            long abertas = questaoRepository.countByTipoAndDisciplinaIdIn(TipoQuestao.ABERTA, permitidas);
            long multipla = questaoRepository.countByTipoAndDisciplinaIdIn(TipoQuestao.MULTIPLA_ESCOLHA, permitidas);
            return new QuestaoResumoResponse(total, abertas, multipla);
        }
        long total = questaoRepository.count();
        long abertas = questaoRepository.countByTipo(TipoQuestao.ABERTA);
        long multipla = questaoRepository.countByTipo(TipoQuestao.MULTIPLA_ESCOLHA);
        return new QuestaoResumoResponse(total, abertas, multipla);
    }

    @Transactional(readOnly = true)
    public QuestaoResponse buscarPorId(Long id, AuthenticatedUser currentUser) {
        Questao questao = questaoRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Questão não encontrada com ID " + id + "."));
        if (!currentUser.isAdmin()) {
            Set<Long> permitidas = obterDisciplinasVinculadas(currentUser.id());
            if (!permitidas.contains(questao.getDisciplina().getId())) {
                throw new ForbiddenOperationException("Você só pode visualizar questões das disciplinas às quais está associado.");
            }
        }
        return toResponse(questao);
    }

    private Set<Long> obterDisciplinasVinculadas(Long usuarioId) {
        Usuario autor = usuarioRepository.findWithVinculosById(usuarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));
        return autor.getDisciplinas().stream()
                .map(Disciplina::getId)
                .collect(Collectors.toSet());
    }

    @Transactional
    public QuestaoResponse criar(QuestaoRequest request, AuthenticatedUser currentUser) {
        Disciplina disciplina = disciplinaService.buscarEntidade(request.disciplinaId());
        Usuario autor = usuarioRepository.findWithVinculosById(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));

        // Regra AV2: O autor precisa estar associado à disciplina para criar questões
        if (!currentUser.isAdmin()) {
            boolean vinculado = autor.getDisciplinas().stream()
                    .anyMatch(d -> d.getId().equals(disciplina.getId()));
            if (!vinculado) {
                throw new ForbiddenOperationException(
                        "Você precisa estar associado à disciplina \"" + disciplina.getNome() + "\" para criar questões nela.");
            }
        }

        validarAlternativas(request);

        Questao questao = new Questao();
        questao.setEnunciado(request.enunciado().trim());
        questao.setTipo(request.tipo());
        questao.setDificuldade(request.dificuldade());
        questao.setDisciplina(disciplina);
        questao.setAutor(autor);
        preencherAlternativasEResposta(questao, request);

        Questao salva = questaoRepository.save(questao);
        atividadeService.registrar(
                TipoAtividade.QUESTAO,
                "Nova questão cadastrada",
                (salva.getTipo() == TipoQuestao.MULTIPLA_ESCOLHA ? "Questão de múltipla escolha" : "Questão aberta")
                        + " · " + disciplina.getNome(),
                autor.getId()
        );
        return toResponse(salva);
    }

    @Transactional
    public QuestaoResponse atualizar(Long id, QuestaoRequest request, AuthenticatedUser currentUser) {
        Questao questao = questaoRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Questão não encontrada com ID " + id + "."));

        if (!currentUser.isAdmin() && !questao.getAutor().getId().equals(currentUser.id())) {
            throw new ForbiddenOperationException("Você só pode editar suas próprias questões.");
        }

        if (!questao.getDisciplina().getId().equals(request.disciplinaId())
                && avaliacaoQuestaoRepository.existsByQuestaoId(id)) {
            throw new ConflictException("Não é possível alterar a disciplina de uma questão que já está vinculada a uma avaliação.");
        }

        Disciplina disciplina = disciplinaService.buscarEntidade(request.disciplinaId());
        if (!currentUser.isAdmin()) {
            Usuario autor = usuarioRepository.findWithVinculosById(currentUser.id())
                    .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));
            boolean vinculado = autor.getDisciplinas().stream()
                    .anyMatch(d -> d.getId().equals(disciplina.getId()));
            if (!vinculado) {
                throw new ForbiddenOperationException("Você não está associado à disciplina selecionada.");
            }
        }

        validarAlternativas(request);

        questao.setEnunciado(request.enunciado().trim());
        questao.setTipo(request.tipo());
        questao.setDificuldade(request.dificuldade());
        questao.setDisciplina(disciplina);
        preencherAlternativasEResposta(questao, request);

        Questao salva = questaoRepository.save(questao);
        atividadeService.registrar(TipoAtividade.QUESTAO, "Questão atualizada", disciplina.getNome(), salva.getAutor().getId());
        return toResponse(salva);
    }

    @Transactional
    public void excluir(Long id, AuthenticatedUser currentUser) {
        Questao questao = questaoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Questão não encontrada com ID " + id + "."));

        if (!currentUser.isAdmin() && !questao.getAutor().getId().equals(currentUser.id())) {
            throw new ForbiddenOperationException("Você só pode excluir suas próprias questões.");
        }

        // Regra AV2: Questões utilizadas em avaliações não podem ser excluídas
        if (avaliacaoQuestaoRepository.existsByQuestaoId(id)) {
            throw new ConflictException("Esta questão está vinculada a uma ou mais avaliações e não pode ser excluída.");
        }

        questaoRepository.delete(questao);
    }

    private void validarAlternativas(QuestaoRequest request) {
        if (request.tipo() == TipoQuestao.MULTIPLA_ESCOLHA) {
            List<AlternativaRequest> alts = request.alternativas();
            if (alts == null || alts.size() < 2) {
                throw new BusinessException("Questões de múltipla escolha devem possuir pelo menos 2 alternativas.");
            }
            long corretas = alts.stream().filter(AlternativaRequest::correta).count();
            if (corretas != 1) {
                throw new BusinessException("Selecione exatamente 1 alternativa correta para a questão de múltipla escolha.");
            }
        }
    }

    private void preencherAlternativasEResposta(Questao questao, QuestaoRequest request) {
        questao.getAlternativas().clear();
        if (request.tipo() == TipoQuestao.MULTIPLA_ESCOLHA) {
            questao.setRespostaEsperada(null);
            int ordem = 1;
            for (AlternativaRequest altReq : request.alternativas()) {
                Alternativa alt = new Alternativa();
                alt.setTexto(altReq.texto().trim());
                alt.setCorreta(altReq.correta());
                alt.setOrdem(ordem++);
                alt.setQuestao(questao);
                questao.getAlternativas().add(alt);
            }
        } else {
            questao.setRespostaEsperada(
                    request.respostaEsperada() != null && !request.respostaEsperada().isBlank()
                            ? request.respostaEsperada().trim()
                            : null
            );
        }
    }

    private QuestaoResponse toResponse(Questao q) {
        List<AlternativaResponse> alts = new ArrayList<>();
        if (q.getAlternativas() != null) {
            for (Alternativa a : q.getAlternativas()) {
                alts.add(new AlternativaResponse(a.getId(), a.getTexto(), a.isCorreta(), a.getOrdem()));
            }
        }
        List<Curso> cursosDisciplina = q.getDisciplina().getCursos().stream()
                .sorted(Comparator.comparing(Curso::getNome, String.CASE_INSENSITIVE_ORDER))
                .toList();
        Long primeiroCursoId = cursosDisciplina.isEmpty() ? null : cursosDisciplina.getFirst().getId();
        String cursosNome = cursosDisciplina.stream()
                .map(Curso::getNome)
                .collect(Collectors.joining(", "));
        return new QuestaoResponse(
                q.getId(),
                q.getEnunciado(),
                q.getTipo(),
                q.getDificuldade(),
                q.getRespostaEsperada(),
                q.getDisciplina().getId(),
                q.getDisciplina().getNome(),
                primeiroCursoId,
                cursosNome,
                q.getAutor().getId(),
                q.getAutor().getNome(),
                alts,
                avaliacaoQuestaoRepository.existsByQuestaoId(q.getId()),
                q.getCriadoEm()
        );
    }
}
