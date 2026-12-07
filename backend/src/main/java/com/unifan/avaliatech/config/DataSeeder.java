package com.unifan.avaliatech.config;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.Statement;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final DataSource dataSource;
    private final String adminNome;
    private final String adminEmail;
    private final String adminSenha;

    public DataSeeder(UsuarioRepository usuarioRepository,
                      PasswordEncoder passwordEncoder,
                      DataSource dataSource,
                      @Value("${avaliatech.bootstrap.admin-nome:Administrador}") String adminNome,
                      @Value("${avaliatech.bootstrap.admin-email:admin@avaliatech.edu.br}") String adminEmail,
                      @Value("${avaliatech.bootstrap.admin-senha:admin123}") String adminSenha) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.dataSource = dataSource;
        this.adminNome = adminNome;
        this.adminEmail = adminEmail;
        this.adminSenha = adminSenha;
    }

    @Override
    @Transactional
    public void run(String... args) {
        migrarDisciplinaCursoLegado();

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

    /**
     * Migra bancos já existentes que possuíam a coluna legada disciplinas.curso_id (1:N)
     * para a tabela de junção disciplina_curso (N:N) sem perda de dados.
     */
    private void migrarDisciplinaCursoLegado() {
        try (Connection conn = dataSource.getConnection()) {
            if (!possuiColunaCursoIdEmDisciplinas(conn.getMetaData())) {
                return;
            }
            try (Statement st = conn.createStatement()) {
                int copiados = st.executeUpdate("""
                        INSERT INTO disciplina_curso (disciplina_id, curso_id)
                        SELECT d.id, d.curso_id
                        FROM disciplinas d
                        WHERE d.curso_id IS NOT NULL
                          AND NOT EXISTS (
                              SELECT 1 FROM disciplina_curso dc
                              WHERE dc.disciplina_id = d.id AND dc.curso_id = d.curso_id
                          )
                        """);
                st.executeUpdate("ALTER TABLE disciplinas DROP COLUMN curso_id");
                log.info("Migração N:N concluída: {} vínculo(s) copiado(s) de disciplinas.curso_id para disciplina_curso.", copiados);
            }
        } catch (Exception ex) {
            log.warn("Aviso ao verificar migração legada de disciplinas.curso_id: {}", ex.getMessage());
        }
    }

    private boolean possuiColunaCursoIdEmDisciplinas(DatabaseMetaData meta) throws Exception {
        for (String tableName : new String[]{"disciplinas", "DISCIPLINAS"}) {
            for (String colName : new String[]{"curso_id", "CURSO_ID"}) {
                try (ResultSet rs = meta.getColumns(null, null, tableName, colName)) {
                    if (rs.next()) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}
