package com.unifan.avaliatech.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.DisciplinaDtos.DisciplinaRequest;
import com.unifan.avaliatech.dto.DisciplinaDtos.DisciplinaResponse;
import com.unifan.avaliatech.dto.DisciplinaDtos.DisciplinaResumoResponse;
import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.entity.TurnoDisciplina;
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
        Curso curso = cursoService.buscarEntidade(request.cursoId());
        Disciplina disc = new Disciplina();
        disc.setNome(request.nome().trim());
        disc.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        disc.setCargaHoraria(request.cargaHoraria());
        disc.setTurno(request.turno());
        disc.setCurso(curso);

        Disciplina salva = disciplinaRepository.save(disc);
        atividadeService.registrar(TipoAtividade.DISCIPLINA, "Nova disciplina criada", salva.getNome() + " · " + curso.getNome());
        return toResponse(salva);
    }

    @Transactional
    public DisciplinaResponse atualizar(Long id, DisciplinaRequest request) {
        Disciplina disc = buscarEntidade(id);
        if (!disc.getCurso().getId().equals(request.cursoId()) && avaliacaoRepository.existsByDisciplinaId(id)) {
            throw new ConflictException("Não é possível alterar o curso desta disciplina pois ela já possui avaliações vinculadas.");
        }
        Curso curso = cursoService.buscarEntidade(request.cursoId());
        disc.setNome(request.nome().trim());
        disc.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        disc.setCargaHoraria(request.cargaHoraria());
        disc.setTurno(request.turno());
        disc.setCurso(curso);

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
        return disciplinaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Disciplina não encontrada com ID " + id + "."));
    }

    private DisciplinaResponse toResponse(Disciplina d) {
        return new DisciplinaResponse(
                d.getId(),
                d.getNome(),
                d.getDescricao(),
                d.getCargaHoraria(),
                d.getTurno(),
                d.getCurso().getId(),
                d.getCurso().getNome(),
                d.getCriadoEm()
        );
    }
}
