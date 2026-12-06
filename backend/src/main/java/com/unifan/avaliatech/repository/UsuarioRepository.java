package com.unifan.avaliatech.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.PerfilUsuario;
import com.unifan.avaliatech.entity.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    @EntityGraph(attributePaths = {"cursos", "disciplinas"})
    Optional<Usuario> findWithVinculosById(Long id);

    boolean existsByCursosId(Long cursoId);

    boolean existsByDisciplinasId(Long disciplinaId);

    long countByPerfil(PerfilUsuario perfil);

    long countByPerfilAndAtivoTrue(PerfilUsuario perfil);

    @Query("""
            SELECT u FROM Usuario u
            WHERE (:perfil IS NULL OR u.perfil = :perfil)
              AND (:q IS NULL OR :q = '' OR LOWER(u.nome) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Usuario> buscarComFiltros(@Param("perfil") PerfilUsuario perfil,
                                   @Param("q") String q,
                                   Pageable pageable);
}
