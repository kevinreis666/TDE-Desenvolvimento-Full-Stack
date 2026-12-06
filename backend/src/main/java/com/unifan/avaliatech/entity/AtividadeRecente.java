package com.unifan.avaliatech.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "atividades_recentes")
@Getter
@Setter
@NoArgsConstructor
public class AtividadeRecente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 25)
    private TipoAtividade tipo;

    @Column(nullable = false, length = 140)
    private String titulo;

    @Column(nullable = false, length = 240)
    private String descricao;

    @Column(name = "autor_id")
    private Long autorId;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    public AtividadeRecente(TipoAtividade tipo, String titulo, String descricao) {
        this(tipo, titulo, descricao, null);
    }

    public AtividadeRecente(TipoAtividade tipo, String titulo, String descricao, Long autorId) {
        this.tipo = tipo;
        this.titulo = titulo;
        this.descricao = descricao;
        this.autorId = autorId;
    }

    @PrePersist
    void prePersist() {
        if (criadoEm == null) {
            criadoEm = LocalDateTime.now();
        }
    }
}
