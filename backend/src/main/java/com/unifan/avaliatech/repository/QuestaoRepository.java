package com.unifan.avaliatech.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.NivelDificuldade;
import com.unifan.avaliatech.entity.Questao;
import com.unifan.avaliatech.entity.TipoQuestao;

public interface QuestaoRepository extends JpaRepository<Questao, Long> {

    boolean existsByDisciplinaId(Long disciplinaId);

    boolean existsByAutorId(Long autorId);

    long countByTipo(TipoQuestao tipo);

    long countByDificuldade(NivelDificuldade dificuldade);

    @Query("SELECT q.criadoEm FROM Questao q WHERE q.criadoEm >= :desde")
    List<java.time.LocalDateTime> findCriadoEmDesde(@Param("desde") java.time.LocalDateTime desde);

    @EntityGraph(attributePaths = {"disciplina", "disciplina.curso", "autor", "alternativas"})
    Optional<Questao> findDetailedById(Long id);

    @Query("""
            SELECT q FROM Questao q
            JOIN q.disciplina d
            JOIN q.autor a
            WHERE (:disciplinaId IS NULL OR d.id = :disciplinaId)
              AND (:tipo IS NULL OR q.tipo = :tipo)
              AND (:dificuldade IS NULL OR q.dificuldade = :dificuldade)
              AND (:autorId IS NULL OR a.id = :autorId)
              AND (:termo IS NULL OR :termo = '' OR LOWER(q.enunciado) LIKE LOWER(CONCAT('%', :termo, '%'))
                   OR LOWER(d.nome) LIKE LOWER(CONCAT('%', :termo, '%')))
            """)
    Page<Questao> buscarComFiltros(@Param("disciplinaId") Long disciplinaId,
                                   @Param("tipo") TipoQuestao tipo,
                                   @Param("dificuldade") NivelDificuldade dificuldade,
                                   @Param("autorId") Long autorId,
                                   @Param("termo") String termo,
                                   Pageable pageable);
}
