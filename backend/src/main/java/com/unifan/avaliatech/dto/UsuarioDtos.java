package com.unifan.avaliatech.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.unifan.avaliatech.entity.PerfilUsuario;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class UsuarioDtos {
    private UsuarioDtos() {}

    public record VinculoResumo(Long id, String nome) {}

    public record UsuarioCreateRequest(
            @NotBlank(message = "Nome é obrigatório")
            @Size(min = 2, max = 120, message = "Nome deve ter entre 2 e 120 caracteres")
            String nome,
            @NotBlank(message = "E-mail é obrigatório")
            @Email(message = "E-mail inválido")
            @Size(max = 150, message = "E-mail deve ter no máximo 150 caracteres")
            String email,
            @NotBlank(message = "Senha inicial é obrigatória")
            @Size(min = 6, max = 100, message = "A senha deve ter no mínimo 6 caracteres")
            String senha,
            @NotNull(message = "Perfil é obrigatório")
            PerfilUsuario perfil,
            List<Long> cursoIds,
            List<Long> disciplinaIds
    ) {}

    public record UsuarioUpdateRequest(
            @NotBlank(message = "Nome é obrigatório")
            @Size(min = 2, max = 120, message = "Nome deve ter entre 2 e 120 caracteres")
            String nome,
            @NotBlank(message = "E-mail é obrigatório")
            @Email(message = "E-mail inválido")
            @Size(max = 150, message = "E-mail deve ter no máximo 150 caracteres")
            String email,
            @NotNull(message = "Perfil é obrigatório")
            PerfilUsuario perfil,
            Boolean ativo,
            @Size(min = 6, max = 100, message = "A nova senha deve ter no mínimo 6 caracteres")
            String novaSenha,
            List<Long> cursoIds,
            List<Long> disciplinaIds
    ) {}

    public record PerfilUpdateRequest(
            @NotBlank(message = "Nome é obrigatório")
            @Size(min = 2, max = 120, message = "Nome deve ter entre 2 e 120 caracteres")
            String nome,
            @NotBlank(message = "E-mail é obrigatório")
            @Email(message = "E-mail inválido")
            @Size(max = 150, message = "E-mail deve ter no máximo 150 caracteres")
            String email,
            String senhaAtual,
            @Size(min = 6, max = 100, message = "A nova senha deve ter no mínimo 6 caracteres")
            String novaSenha
    ) {}

    public record ResetSenhaRequest(
            @NotBlank(message = "Nova senha é obrigatória")
            @Size(min = 6, max = 100, message = "A nova senha deve ter no mínimo 6 caracteres")
            String novaSenha
    ) {}

    public record UsuarioResponse(
            Long id,
            String nome,
            String email,
            PerfilUsuario perfil,
            boolean ativo,
            List<VinculoResumo> cursos,
            List<VinculoResumo> disciplinas,
            LocalDateTime criadoEm
    ) {}

    public record UsuarioResumoResponse(
            long total,
            long administradores,
            long autores
    ) {}
}
