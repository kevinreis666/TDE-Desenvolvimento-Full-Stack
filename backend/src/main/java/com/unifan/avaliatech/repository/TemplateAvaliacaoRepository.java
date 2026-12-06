package com.unifan.avaliatech.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.TemplateAvaliacao;

public interface TemplateAvaliacaoRepository extends JpaRepository<TemplateAvaliacao, Long> {

    long countByAtivo(boolean ativo);

    @Query("""
            SELECT t FROM TemplateAvaliacao t
            WHERE (:ativo IS NULL OR t.ativo = :ativo)
              AND (:q IS NULL OR :q = '' OR LOWER(t.nome) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(t.descricao, '')) LIKE LOWER(CONCAT('%', :q, '%')))
            """)
    Page<TemplateAvaliacao> buscarComFiltros(@Param("ativo") Boolean ativo,
                                             @Param("q") String q,
                                             Pageable pageable);
}
