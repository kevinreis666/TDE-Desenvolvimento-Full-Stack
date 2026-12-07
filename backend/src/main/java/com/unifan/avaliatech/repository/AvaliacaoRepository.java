package com.unifan.avaliatech.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.Avaliacao;
import com.unifan.avaliatech.entity.TipoAvaliacao;

public interface AvaliacaoRepository extends JpaRepository<Avaliacao, Long> {

    boolean existsByCursoId(Long cursoId);

    boolean existsByDisciplinaId(Long disciplinaId);

    boolean existsByDisciplinaIdAndCursoId(Long disciplinaId, Long cursoId);

    boolean existsByAutorId(Long autorId);

    boolean existsByTemplateId(Long templateId);

    long countByAutorId(Long autorId);

    @EntityGraph(attributePaths = {"curso", "disciplina", "autor", "template", "itens", "itens.questao"})
    Optional<Avaliacao> findDetailedById(Long id);

    @Query("""
            SELECT a FROM Avaliacao a
            JOIN a.curso c
            JOIN a.disciplina d
            JOIN a.autor au
            WHERE (:cursoId IS NULL OR c.id = :cursoId)
              AND (:disciplinaId IS NULL OR d.id = :disciplinaId)
              AND (:tipo IS NULL OR a.tipo = :tipo)
              AND (:autorId IS NULL OR au.id = :autorId)
              AND (:q IS NULL OR :q = '' OR LOWER(a.titulo) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(a.docente) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.nome) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(d.nome) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Avaliacao> buscarComFiltros(@Param("cursoId") Long cursoId,
                                     @Param("disciplinaId") Long disciplinaId,
                                     @Param("tipo") TipoAvaliacao tipo,
                                     @Param("autorId") Long autorId,
                                     @Param("q") String q,
                                     Pageable pageable);

    List<Avaliacao> findTop5ByOrderByCriadoEmDesc();

    List<Avaliacao> findTop5ByAutorIdOrderByCriadoEmDesc(Long autorId);

    @Query("SELECT a.criadoEm FROM Avaliacao a WHERE a.criadoEm >= :desde")
    List<java.time.LocalDateTime> findCriadoEmDesde(@Param("desde") java.time.LocalDateTime desde);

    @Query("SELECT a.criadoEm FROM Avaliacao a WHERE a.autor.id = :autorId AND a.criadoEm >= :desde")
    List<java.time.LocalDateTime> findCriadoEmDesdePorAutor(@Param("autorId") Long autorId,
                                                            @Param("desde") java.time.LocalDateTime desde);
}
