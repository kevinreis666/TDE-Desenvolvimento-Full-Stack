package com.unifan.avaliatech.service;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.dto.UsuarioDtos.PerfilUpdateRequest;
import com.unifan.avaliatech.dto.UsuarioDtos.ResetSenhaRequest;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioCreateRequest;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioResponse;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioResumoResponse;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioUpdateRequest;
import com.unifan.avaliatech.dto.UsuarioDtos.VinculoResumo;
import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.PerfilUsuario;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.entity.Usuario;
import com.unifan.avaliatech.exception.BusinessException;
import com.unifan.avaliatech.exception.ConflictException;
import com.unifan.avaliatech.exception.ResourceNotFoundException;
import com.unifan.avaliatech.repository.AvaliacaoRepository;
import com.unifan.avaliatech.repository.CursoRepository;
import com.unifan.avaliatech.repository.DisciplinaRepository;
import com.unifan.avaliatech.repository.QuestaoRepository;
import com.unifan.avaliatech.repository.UsuarioRepository;
import com.unifan.avaliatech.security.AuthenticatedUser;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final CursoRepository cursoRepository;
    private final DisciplinaRepository disciplinaRepository;
    private final QuestaoRepository questaoRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final PasswordEncoder passwordEncoder;
    private final AtividadeService atividadeService;

    public UsuarioService(UsuarioRepository usuarioRepository,
                          CursoRepository cursoRepository,
                          DisciplinaRepository disciplinaRepository,
                          QuestaoRepository questaoRepository,
                          AvaliacaoRepository avaliacaoRepository,
                          PasswordEncoder passwordEncoder,
                          AtividadeService atividadeService) {
        this.usuarioRepository = usuarioRepository;
        this.cursoRepository = cursoRepository;
        this.disciplinaRepository = disciplinaRepository;
        this.questaoRepository = questaoRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.passwordEncoder = passwordEncoder;
        this.atividadeService = atividadeService;
    }

    @Transactional(readOnly = true)
    public PageResponse<UsuarioResponse> listar(PerfilUsuario perfil, String q, Pageable pageable) {
        Page<UsuarioResponse> page = usuarioRepository.buscarComFiltros(perfil, q, pageable)
                .map(this::toResponse);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public UsuarioResumoResponse resumo() {
        long total = usuarioRepository.count();
        long admins = usuarioRepository.countByPerfil(PerfilUsuario.ADMIN);
        long autores = usuarioRepository.countByPerfil(PerfilUsuario.AUTOR);
        return new UsuarioResumoResponse(total, admins, autores);
    }

    @Transactional(readOnly = true)
    public UsuarioResponse buscarPorId(Long id) {
        Usuario u = usuarioRepository.findWithVinculosById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com ID " + id + "."));
        return toResponse(u);
    }

    @Transactional
    public UsuarioResponse criar(UsuarioCreateRequest request) {
        String emailNorm = request.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCase(emailNorm)) {
            throw new ConflictException("Já existe um usuário cadastrado com o e-mail informado.");
        }

        Usuario usuario = new Usuario();
        usuario.setNome(request.nome().trim());
        usuario.setEmail(emailNorm);
        usuario.setSenha(passwordEncoder.encode(request.senha()));
        usuario.setPerfil(request.perfil());
        usuario.setAtivo(true);
        aplicarVinculos(usuario, request.cursoIds(), request.disciplinaIds());

        Usuario salvo = usuarioRepository.save(usuario);
        atividadeService.registrar(TipoAtividade.USUARIO, "Novo usuário cadastrado", salvo.getNome());
        return toResponse(salvo);
    }

    @Transactional
    public UsuarioResponse atualizar(Long id, UsuarioUpdateRequest request, AuthenticatedUser currentUser) {
        Usuario usuario = usuarioRepository.findWithVinculosById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com ID " + id + "."));

        boolean novoAtivo = request.ativo() != null ? request.ativo() : usuario.isAtivo();
        if (id.equals(currentUser.id())) {
            if (!novoAtivo) {
                throw new BusinessException("Você não pode desativar sua própria conta enquanto estiver logado.");
            }
            if (request.perfil() != PerfilUsuario.ADMIN) {
                throw new BusinessException("Você não pode remover seu próprio perfil de administrador.");
            }
        }
        if (usuario.getPerfil() == PerfilUsuario.ADMIN && usuario.isAtivo()
                && (request.perfil() != PerfilUsuario.ADMIN || !novoAtivo)
                && usuarioRepository.countByPerfilAndAtivoTrue(PerfilUsuario.ADMIN) <= 1) {
            throw new BusinessException("O sistema deve manter pelo menos um administrador ativo.");
        }

        String emailNorm = request.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCaseAndIdNot(emailNorm, id)) {
            throw new ConflictException("Já existe outro usuário cadastrado com este e-mail.");
        }

        usuario.setNome(request.nome().trim());
        usuario.setEmail(emailNorm);
        usuario.setPerfil(request.perfil());
        usuario.setAtivo(novoAtivo);
        if (request.novaSenha() != null && !request.novaSenha().isBlank()) {
            usuario.setSenha(passwordEncoder.encode(request.novaSenha()));
        }
        aplicarVinculos(usuario, request.cursoIds(), request.disciplinaIds());

        Usuario salvo = usuarioRepository.save(usuario);
        atividadeService.registrar(TipoAtividade.USUARIO, "Usuário atualizado", salvo.getNome());
        return toResponse(salvo);
    }

    @Transactional
    public void redefinirSenha(Long id, ResetSenhaRequest request) {
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com ID " + id + "."));
        usuario.setSenha(passwordEncoder.encode(request.novaSenha()));
        usuarioRepository.save(usuario);
    }

    @Transactional
    public void excluir(Long id, AuthenticatedUser currentUser) {
        if (id.equals(currentUser.id())) {
            throw new BusinessException("Você não pode excluir a própria conta enquanto estiver logado.");
        }
        Usuario usuario = usuarioRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado com ID " + id + "."));

        if (questaoRepository.existsByAutorId(id)) {
            throw new ConflictException("Não é possível excluir o usuário pois existem questões criadas por ele.");
        }
        if (avaliacaoRepository.existsByAutorId(id)) {
            throw new ConflictException("Não é possível excluir o usuário pois existem avaliações criadas por ele.");
        }
        usuarioRepository.delete(usuario);
    }

    @Transactional(readOnly = true)
    public UsuarioResponse buscarPerfil(AuthenticatedUser currentUser) {
        return buscarPorId(currentUser.id());
    }

    @Transactional
    public UsuarioResponse atualizarPerfil(AuthenticatedUser currentUser, PerfilUpdateRequest request) {
        Usuario usuario = usuarioRepository.findWithVinculosById(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));

        String emailNorm = request.email().trim().toLowerCase();
        if (usuarioRepository.existsByEmailIgnoreCaseAndIdNot(emailNorm, usuario.getId())) {
            throw new ConflictException("Este e-mail já está em uso por outro usuário.");
        }

        usuario.setNome(request.nome().trim());
        usuario.setEmail(emailNorm);

        if (request.novaSenha() != null && !request.novaSenha().isBlank()) {
            if (request.senhaAtual() == null || request.senhaAtual().isBlank()) {
                throw new BusinessException("Informe a senha atual para definir uma nova senha.");
            }
            if (!passwordEncoder.matches(request.senhaAtual(), usuario.getSenha())) {
                throw new BusinessException("A senha atual informada está incorreta.");
            }
            usuario.setSenha(passwordEncoder.encode(request.novaSenha()));
        }

        Usuario salvo = usuarioRepository.save(usuario);
        return toResponse(salvo);
    }

    private void aplicarVinculos(Usuario usuario, List<Long> cursoIds, List<Long> disciplinaIds) {
        if (cursoIds != null) {
            Set<Curso> cursos = new HashSet<>(cursoRepository.findAllById(cursoIds));
            usuario.setCursos(cursos);
        }
        if (disciplinaIds != null) {
            Set<Disciplina> disciplinas = new HashSet<>(disciplinaRepository.findAllById(disciplinaIds));
            usuario.setDisciplinas(disciplinas);
        }
    }

    private UsuarioResponse toResponse(Usuario u) {
        List<VinculoResumo> cursos = u.getCursos().stream()
                .sorted(Comparator.comparing(Curso::getNome))
                .map(c -> new VinculoResumo(c.getId(), c.getNome()))
                .toList();
        List<VinculoResumo> disciplinas = u.getDisciplinas().stream()
                .sorted(Comparator.comparing(Disciplina::getNome))
                .map(d -> new VinculoResumo(d.getId(), d.getNome()))
                .toList();

        return new UsuarioResponse(
                u.getId(),
                u.getNome(),
                u.getEmail(),
                u.getPerfil(),
                u.isAtivo(),
                cursos,
                disciplinas,
                u.getCriadoEm()
        );
    }
}
