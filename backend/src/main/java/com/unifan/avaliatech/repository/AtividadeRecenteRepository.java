package com.unifan.avaliatech.repository;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.unifan.avaliatech.entity.AtividadeRecente;

public interface AtividadeRecenteRepository extends JpaRepository<AtividadeRecente, Long> {

    List<AtividadeRecente> findTop8ByOrderByCriadoEmDesc();

    @Query("""
            SELECT a FROM AtividadeRecente a
            WHERE a.tipo IN (com.unifan.avaliatech.entity.TipoAtividade.CURSO, com.unifan.avaliatech.entity.TipoAtividade.DISCIPLINA)
               OR (a.tipo IN (com.unifan.avaliatech.entity.TipoAtividade.QUESTAO, com.unifan.avaliatech.entity.TipoAtividade.AVALIACAO)
                   AND a.autorId = :autorId)
            ORDER BY a.criadoEm DESC
            """)
    List<AtividadeRecente> findRecentesParaAutor(@Param("autorId") Long autorId, Pageable pageable);
}
