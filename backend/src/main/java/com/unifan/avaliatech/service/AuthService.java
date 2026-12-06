package com.unifan.avaliatech.service;

import java.util.List;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.AuthDtos.LoginRequest;
import com.unifan.avaliatech.dto.AuthDtos.LoginResponse;
import com.unifan.avaliatech.dto.AuthDtos.UserSessionResponse;
import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.Usuario;
import com.unifan.avaliatech.exception.ResourceNotFoundException;
import com.unifan.avaliatech.repository.UsuarioRepository;
import com.unifan.avaliatech.security.AuthenticatedUser;
import com.unifan.avaliatech.security.JwtService;

@Service
public class AuthService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UsuarioRepository usuarioRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new BadCredentialsException("E-mail ou senha inválidos."));

        if (!usuario.isAtivo()) {
            throw new BadCredentialsException("Usuário inativo. Contate o administrador.");
        }

        if (!passwordEncoder.matches(request.senha(), usuario.getSenha())) {
            throw new BadCredentialsException("E-mail ou senha inválidos.");
        }

        Usuario comVinculos = usuarioRepository.findWithVinculosById(usuario.getId()).orElse(usuario);
        String token = jwtService.gerarToken(comVinculos);

        return new LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationMs(),
                toSessionResponse(comVinculos)
        );
    }

    @Transactional(readOnly = true)
    public UserSessionResponse buscarSessaoAtual(AuthenticatedUser currentUser) {
        Usuario usuario = usuarioRepository.findWithVinculosById(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));
        return toSessionResponse(usuario);
    }

    private UserSessionResponse toSessionResponse(Usuario usuario) {
        List<Long> cursoIds = usuario.getCursos().stream().map(Curso::getId).sorted().toList();
        List<Long> disciplinaIds = usuario.getDisciplinas().stream().map(Disciplina::getId).sorted().toList();
        return new UserSessionResponse(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getPerfil(),
                cursoIds,
                disciplinaIds
        );
    }
}
