package com.unifan.avaliatech.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.CursoDtos.CursoRequest;
import com.unifan.avaliatech.dto.CursoDtos.CursoResponse;
import com.unifan.avaliatech.dto.CursoDtos.CursoResumoResponse;
import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.FormatoCurso;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.exception.ConflictException;
import com.unifan.avaliatech.exception.ResourceNotFoundException;
import com.unifan.avaliatech.repository.AvaliacaoRepository;
import com.unifan.avaliatech.repository.CursoRepository;
import com.unifan.avaliatech.repository.DisciplinaRepository;
import com.unifan.avaliatech.repository.UsuarioRepository;

@Service
public class CursoService {

    private final CursoRepository cursoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final UsuarioRepository usuarioRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final AtividadeService atividadeService;

    public CursoService(CursoRepository cursoRepository,
                        DisciplinaRepository disciplinaRepository,
                        UsuarioRepository usuarioRepository,
                        AvaliacaoRepository avaliacaoRepository,
                        AtividadeService atividadeService) {
        this.cursoRepository = cursoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.usuarioRepository = usuarioRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.atividadeService = atividadeService;
    }

    @Transactional(readOnly = true)
    public PageResponse<CursoResponse> listar(String q, Boolean ativo, FormatoCurso formato, Pageable pageable) {
        Page<CursoResponse> page = cursoRepository.buscarComFiltros(q, ativo, formato, pageable)
                .map(this::toResponse);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public CursoResumoResponse resumo() {
        long total = cursoRepository.count();
        long ativos = cursoRepository.countByAtivo(true);
        long inativos = cursoRepository.countByAtivo(false);
        return new CursoResumoResponse(total, ativos, inativos);
    }

    @Transactional(readOnly = true)
    public CursoResponse buscarPorId(Long id) {
        return toResponse(buscarEntidade(id));
    }

    @Transactional
    public CursoResponse criar(CursoRequest request) {
        Curso curso = new Curso();
        curso.setNome(request.nome().trim());
        curso.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        curso.setFormato(request.formato());
        curso.setAtivo(request.ativo() == null || request.ativo());

        Curso salvo = cursoRepository.save(curso);
        atividadeService.registrar(TipoAtividade.CURSO, "Novo curso criado", salvo.getNome());
        return toResponse(salvo);
    }

    @Transactional
    public CursoResponse atualizar(Long id, CursoRequest request) {
        Curso curso = buscarEntidade(id);
        curso.setNome(request.nome().trim());
        curso.setDescricao(request.descricao() != null ? request.descricao().trim() : null);
        curso.setFormato(request.formato());
        if (request.ativo() != null) {
            curso.setAtivo(request.ativo());
        }

        Curso salvo = cursoRepository.save(curso);
        atividadeService.registrar(TipoAtividade.CURSO, "Curso atualizado", salvo.getNome());
        return toResponse(salvo);
    }

    @Transactional
    public void excluir(Long id) {
        Curso curso = buscarEntidade(id);
        if (disciplinaRepository.existsByCursosId(id)) {
            throw new ConflictException("Não é possível excluir o curso pois existem disciplinas vinculadas a ele.");
        }
        if (usuarioRepository.existsByCursosId(id)) {
            throw new ConflictException("Não é possível excluir o curso pois existem usuários associados a ele.");
        }
        if (avaliacaoRepository.existsByCursoId(id)) {
            throw new ConflictException("Não é possível excluir o curso pois existem avaliações vinculadas a ele.");
        }
        cursoRepository.delete(curso);
    }

    public Curso buscarEntidade(Long id) {
        return cursoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Curso não encontrado com ID " + id + "."));
    }

    private CursoResponse toResponse(Curso c) {
        return new CursoResponse(
                c.getId(),
                c.getNome(),
                c.getDescricao(),
                c.getFormato(),
                c.isAtivo(),
                disciplinaRepository.countByCursosId(c.getId()),
                c.getCriadoEm()
        );
    }
}
