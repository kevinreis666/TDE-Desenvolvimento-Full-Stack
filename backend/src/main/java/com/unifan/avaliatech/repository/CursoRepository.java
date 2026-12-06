package com.unifan.avaliatech.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.FormatoCurso;

public interface CursoRepository extends JpaRepository<Curso, Long> {

    long countByAtivo(boolean ativo);

    @Query("""
            SELECT c FROM Curso c
            WHERE (:q IS NULL OR :q = '' OR LOWER(c.nome) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(c.descricao, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:ativo IS NULL OR c.ativo = :ativo)
              AND (:formato IS NULL OR c.formato = :formato)
            """)
    Page<Curso> buscarComFiltros(@Param("q") String q,
                                 @Param("ativo") Boolean ativo,
                                 @Param("formato") FormatoCurso formato,
                                 Pageable pageable);
}
