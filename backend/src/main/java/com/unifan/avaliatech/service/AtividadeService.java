package com.unifan.avaliatech.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.entity.AtividadeRecente;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.repository.AtividadeRecenteRepository;

@Service
public class AtividadeService {

    private final AtividadeRecenteRepository repository;

    public AtividadeService(AtividadeRecenteRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void registrar(TipoAtividade tipo, String titulo, String descricao) {
        repository.save(new AtividadeRecente(tipo, titulo, descricao, null));
    }

    @Transactional
    public void registrar(TipoAtividade tipo, String titulo, String descricao, Long autorId) {
        repository.save(new AtividadeRecente(tipo, titulo, descricao, autorId));
    }
}
