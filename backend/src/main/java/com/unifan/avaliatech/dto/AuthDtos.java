package com.unifan.avaliatech.dto;

import java.util.List;

import com.unifan.avaliatech.entity.PerfilUsuario;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public final class AuthDtos {
    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "E-mail é obrigatório")
            @Email(message = "E-mail inválido")
            String email,
            @NotBlank(message = "Senha é obrigatória")
            String senha
    ) {}

    public record LoginResponse(
            String token,
            String tipoToken,
            long expiraEmMs,
            UserSessionResponse usuario
    ) {}

    public record UserSessionResponse(
            Long id,
            String nome,
            String email,
            PerfilUsuario perfil,
            List<Long> cursoIds,
            List<Long> disciplinaIds
    ) {}
}
