package com.unifan.avaliatech.controller;

import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.dto.UsuarioDtos.PerfilUpdateRequest;
import com.unifan.avaliatech.dto.UsuarioDtos.ResetSenhaRequest;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioCreateRequest;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioResponse;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioResumoResponse;
import com.unifan.avaliatech.dto.UsuarioDtos.UsuarioUpdateRequest;
import com.unifan.avaliatech.entity.PerfilUsuario;
import com.unifan.avaliatech.security.AuthenticatedUser;
import com.unifan.avaliatech.service.UsuarioService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private static final Set<String> SORT_FIELDS = Set.of("id", "nome", "email", "perfil", "ativo", "criadoEm");

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PageResponse<UsuarioResponse>> listar(
            @RequestParam(required = false) PerfilUsuario perfil,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        String safeSort = SORT_FIELDS.contains(sortBy) ? sortBy : "id";
        Sort sort = "desc".equalsIgnoreCase(sortDir) ? Sort.by(safeSort).descending() : Sort.by(safeSort).ascending();
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), sort);
        return ResponseEntity.ok(usuarioService.listar(perfil, q, pageable));
    }

    @GetMapping("/resumo")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UsuarioResumoResponse> resumo() {
        return ResponseEntity.ok(usuarioService.resumo());
    }

    @GetMapping("/perfil")
    public ResponseEntity<UsuarioResponse> meuPerfil(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(usuarioService.buscarPerfil(currentUser));
    }

    @PutMapping("/perfil")
    public ResponseEntity<UsuarioResponse> atualizarPerfil(@AuthenticationPrincipal AuthenticatedUser currentUser,
                                                           @Valid @RequestBody PerfilUpdateRequest request) {
        return ResponseEntity.ok(usuarioService.atualizarPerfil(currentUser, request));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UsuarioResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(usuarioService.buscarPorId(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UsuarioResponse> criar(@Valid @RequestBody UsuarioCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(usuarioService.criar(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UsuarioResponse> atualizar(@PathVariable Long id,
                                                     @Valid @RequestBody UsuarioUpdateRequest request,
                                                     @AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(usuarioService.atualizar(id, request, currentUser));
    }

    @PatchMapping("/{id}/redefinir-senha")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> redefinirSenha(@PathVariable Long id,
                                               @Valid @RequestBody ResetSenhaRequest request) {
        usuarioService.redefinirSenha(id, request);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> excluir(@PathVariable Long id,
                                        @AuthenticationPrincipal AuthenticatedUser currentUser) {
        usuarioService.excluir(id, currentUser);
        return ResponseEntity.noContent().build();
    }
}
