package com.unifan.avaliatech.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.unifan.avaliatech.entity.AvaliacaoQuestao;

public interface AvaliacaoQuestaoRepository extends JpaRepository<AvaliacaoQuestao, Long> {

    boolean existsByQuestaoId(Long questaoId);
}
