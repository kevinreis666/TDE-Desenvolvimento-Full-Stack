package com.unifan.avaliatech.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.TurnoDisciplina;

public interface DisciplinaRepository extends JpaRepository<Disciplina, Long> {

    boolean existsByCursosId(Long cursoId);

    long countByCursosId(Long cursoId);

    long countByTurno(TurnoDisciplina turno);

    @EntityGraph(attributePaths = "cursos")
    Optional<Disciplina> findWithCursosById(Long id);

    @Query("""
            SELECT DISTINCT d FROM Disciplina d LEFT JOIN d.cursos c
            WHERE (:cursoId IS NULL OR c.id = :cursoId)
              AND (:turno IS NULL OR d.turno = :turno)
              AND (:q IS NULL OR :q = '' OR LOWER(d.nome) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(d.descricao, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.nome, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Disciplina> buscarComFiltros(@Param("cursoId") Long cursoId,
                                      @Param("turno") TurnoDisciplina turno,
                                      @Param("q") String q,
                                      Pageable pageable);
}
