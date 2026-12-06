package com.unifan.avaliatech.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.TurnoDisciplina;

public interface DisciplinaRepository extends JpaRepository<Disciplina, Long> {

    boolean existsByCursoId(Long cursoId);

    long countByCursoId(Long cursoId);

    long countByTurno(TurnoDisciplina turno);

    @Query("""
            SELECT d FROM Disciplina d JOIN d.curso c
            WHERE (:cursoId IS NULL OR c.id = :cursoId)
              AND (:turno IS NULL OR d.turno = :turno)
              AND (:q IS NULL OR :q = '' OR LOWER(d.nome) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(d.descricao, '')) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.nome) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<Disciplina> buscarComFiltros(@Param("cursoId") Long cursoId,
                                      @Param("turno") TurnoDisciplina turno,
                                      @Param("q") String q,
                                      Pageable pageable);
}
