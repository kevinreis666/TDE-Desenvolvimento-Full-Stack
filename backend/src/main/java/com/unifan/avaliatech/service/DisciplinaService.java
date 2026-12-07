package com.unifan.avaliatech.service;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.DisciplinaDtos.DisciplinaRequest;
import com.unifan.avaliatech.dto.DisciplinaDtos.DisciplinaResponse;
import com.unifan.avaliatech.dto.DisciplinaDtos.DisciplinaResumoResponse;
import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.dto.UsuarioDtos.VinculoResumo;
import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.entity.TurnoDisciplina;
import com.unifan.avaliatech.exception.BusinessException;
import com.unifan.avaliatech.exception.ConflictException;
import com.unifan.avaliatech.exception.ResourceNotFoundException;
import com.unifan.avaliatech.repository.AvaliacaoRepository;
import com.unifan.avaliatech.repository.DisciplinaRepository;
import com.unifan.avaliatech.repository.QuestaoRepository;
import com.unifan.avaliatech.repository.UsuarioRepository;

@Service
public class DisciplinaService {

    private final DisciplinaRepository disciplinaRepository;
    private final CursoService cursoService;
    private final QuestaoRepository questaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final AtividadeService atividadeService;

    public DisciplinaService(DisciplinaRepository disciplinaRepository,
                             CursoService cursoService,
                             QuestaoRepository questaoRepository,
                             UsuarioRepository usuarioRepository,
                             AvaliacaoRepository avaliacaoRepository,
                             AtividadeService atividadeService) {
        this.disciplinaRepository = disciplinaRepository;
        this.cursoService = cursoService;
        this.questaoRepository = questaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.atividadeService = atividadeService;
    }

    @Transactional(readOnly = true)
    public PageResponse<DisciplinaResponse> listar(Long cursoId, TurnoDisciplina turno, String q, Pageable pageable) {
        Page<DisciplinaResponse> page = disciplinaRepository.buscarComFiltros(cursoId, turno, q, pageable)
                .map(this::toResponse);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public DisciplinaResumoResponse resumo() {
        long total = disciplinaRepository.count();
        long noturno = disciplinaRepository.countByTurno(TurnoDisciplina.NOTURNO);
        long vespertino = disciplinaRepository.countByTurno(TurnoDisciplina.VESPERTINO);
        long outros = Math.max(0, total - noturno - vespertino);
        return new DisciplinaResumoResponse(total, noturno, vespertino, outros);
    }

    @Transactional(readOnly = true)
    public DisciplinaResponse buscarPorId(Long id) {
        return toResponse(buscarEntidade(id));
    }

    @Transactional
    public DisciplinaResponse criar(DisciplinaRequest request) {
        Set<Curso> cursos = resolverCursosObrigatorios(request);
        Disciplina disc = new Disciplina();
        disc.setNome(request.nome().trim());
        disc.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        disc.setCargaHoraria(request.cargaHoraria());
        disc.setTurno(request.turno());
        disc.setCursos(cursos);

        Disciplina salva = disciplinaRepository.save(disc);
        String cursosResumo = cursos.stream()
                .map(Curso::getNome)
                .sorted()
                .collect(Collectors.joining(", "));
        atividadeService.registrar(TipoAtividade.DISCIPLINA, "Nova disciplina criada", salva.getNome() + " · " + cursosResumo);
        return toResponse(salva);
    }

    @Transactional
    public DisciplinaResponse atualizar(Long id, DisciplinaRequest request) {
        Disciplina disc = buscarEntidade(id);
        Set<Curso> novosCursos = resolverCursosObrigatorios(request);
        Set<Long> novosIds = novosCursos.stream().map(Curso::getId).collect(Collectors.toSet());

        // Só bloqueia remoção de curso que já possua avaliações vinculadas com esta disciplina
        for (Curso cursoAtual : disc.getCursos()) {
            if (!novosIds.contains(cursoAtual.getId())
                    && avaliacaoRepository.existsByDisciplinaIdAndCursoId(id, cursoAtual.getId())) {
                throw new ConflictException(
                        "Não é possível desvincular o curso \"" + cursoAtual.getNome()
                                + "\" desta disciplina pois ela já possui avaliações vinculadas a ele.");
            }
        }

        disc.setNome(request.nome().trim());
        disc.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        disc.setCargaHoraria(request.cargaHoraria());
        disc.setTurno(request.turno());
        disc.setCursos(novosCursos);

        Disciplina salva = disciplinaRepository.save(disc);
        atividadeService.registrar(TipoAtividade.DISCIPLINA, "Disciplina atualizada", salva.getNome());
        return toResponse(salva);
    }

    @Transactional
    public void excluir(Long id) {
        Disciplina disc = buscarEntidade(id);
        if (questaoRepository.existsByDisciplinaId(id)) {
            throw new ConflictException("Não é possível excluir a disciplina pois existem questões vinculadas a ela.");
        }
        if (avaliacaoRepository.existsByDisciplinaId(id)) {
            throw new ConflictException("Não é possível excluir a disciplina pois existem avaliações vinculadas a ela.");
        }
        if (usuarioRepository.existsByDisciplinasId(id)) {
            throw new ConflictException("Não é possível excluir a disciplina pois existem usuários associados a ela.");
        }
        disciplinaRepository.delete(disc);
    }

    public Disciplina buscarEntidade(Long id) {
        return disciplinaRepository.findWithCursosById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com ID " + id + "."));
    }

    private Set<Curso> resolverCursosObrigatorios(DisciplinaRequest request) {
        List<Long> ids = request.resolverCursoIds();
        if (ids.isEmpty()) {
            throw new BusinessException("Selecione pelo menos um curso para a disciplina.");
        }
        Set<Curso> cursos = new HashSet<>();
        for (Long cursoId : ids) {
            cursos.add(cursoService.buscarEntidade(cursoId));
        }
        return cursos;
    }

    private DisciplinaResponse toResponse(Disciplina d) {
        List<VinculoResumo> cursos = d.getCursos().stream()
                .sorted(Comparator.comparing(Curso::getNome, String.CASE_INSENSITIVE_ORDER))
                .map(c -> new VinculoResumo(c.getId(), c.getNome()))
                .toList();
        Long primeiroCursoId = cursos.isEmpty() ? null : cursos.getFirst().id();
        String cursosNome = cursos.stream()
                .map(VinculoResumo::nome)
                .collect(Collectors.joining(", "));
        return new DisciplinaResponse(
                d.getId(),
                d.getNome(),
                d.getDescricao(),
                d.getCargaHoraria(),
                d.getTurno(),
                cursos,
                primeiroCursoId,
                cursosNome,
                d.getCriadoEm()
        );
    }
}
