package com.unifan.avaliatech.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.entity.PerfilUsuario;
import com.unifan.avaliatech.entity.Usuario;
import com.unifan.avaliatech.repository.UsuarioRepository;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminNome;
    private final String adminEmail;
    private final String adminSenha;

    public DataSeeder(UsuarioRepository usuarioRepository,
                      PasswordEncoder passwordEncoder,
                      @Value("${avaliatech.bootstrap.admin-nome:Administrador}") String adminNome,
                      @Value("${avaliatech.bootstrap.admin-email:admin@avaliatech.edu.br}") String adminEmail,
                      @Value("${avaliatech.bootstrap.admin-senha:admin123}") String adminSenha) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminNome = adminNome;
        this.adminEmail = adminEmail;
        this.adminSenha = adminSenha;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (usuarioRepository.count() > 0) {
            return;
        }

        // Cria apenas o administrador inicial para permitir o primeiro acesso ao sistema
        Usuario admin = new Usuario();
        admin.setNome(adminNome);
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setSenha(passwordEncoder.encode(adminSenha));
        admin.setPerfil(PerfilUsuario.ADMIN);
        admin.setAtivo(true);
        usuarioRepository.save(admin);
    }
}
