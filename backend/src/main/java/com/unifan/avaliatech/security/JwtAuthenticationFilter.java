package com.unifan.avaliatech.security;

import java.io.IOException;
import java.util.Date;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.unifan.avaliatech.repository.UsuarioRepository;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UsuarioRepository usuarioRepository) {
        this.jwtService = jwtService;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7).trim();
        if (token.isEmpty()) {
            filterChain.doFilter(request, response);
            return;
        }

        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                Claims claims = jwtService.extrairClaims(token);
                if (claims.getExpiration() != null && claims.getExpiration().after(new Date())) {
                    Number uidNum = claims.get("uid", Number.class);
                    var usuarioOpt = (uidNum != null)
                            ? usuarioRepository.findById(uidNum.longValue())
                            : (claims.getSubject() != null
                                ? usuarioRepository.findByEmailIgnoreCase(claims.getSubject())
                                : java.util.Optional.<com.unifan.avaliatech.entity.Usuario>empty());

                    usuarioOpt
                            .filter(u -> u.isAtivo())
                            .ifPresent(usuario -> {
                                AuthenticatedUser principal = AuthenticatedUser.from(usuario);
                                UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                        principal,
                                        null,
                                        principal.getAuthorities()
                                );
                                auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                                SecurityContextHolder.getContext().setAuthentication(auth);
                            });
                }
            } catch (JwtException | IllegalArgumentException ignored) {
                // Token inválido ou expirado: segue sem autenticação para o EntryPoint retornar 401
            }
        }

        filterChain.doFilter(request, response);
    }
}
