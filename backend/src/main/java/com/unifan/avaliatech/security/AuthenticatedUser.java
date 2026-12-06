package com.unifan.avaliatech.security;

import java.util.Collection;
import java.util.List;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import com.unifan.avaliatech.entity.PerfilUsuario;
import com.unifan.avaliatech.entity.Usuario;

public record AuthenticatedUser(
        Long id,
        String nome,
        String email,
        PerfilUsuario perfil,
        boolean ativo
) implements UserDetails {

    public static AuthenticatedUser from(Usuario usuario) {
        return new AuthenticatedUser(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getPerfil(),
                usuario.isAtivo()
        );
    }

    public boolean isAdmin() {
        return perfil == PerfilUsuario.ADMIN;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + perfil.name()));
    }

    @Override
    public String getPassword() {
        return null;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isEnabled() {
        return ativo;
    }
}
