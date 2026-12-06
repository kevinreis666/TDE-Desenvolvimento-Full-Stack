package com.unifan.avaliatech.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "templates_avaliacao")
@Getter
@Setter
@NoArgsConstructor
public class TemplateAvaliacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String nome;

    @Column(length = 500)
    private String descricao;

    @Column(length = 180)
    private String instituicao = "UNIFAN - Centro Universitário Nobre";

    @Column(length = 1000)
    private String cabecalho;

    @Column(length = 500)
    private String rodape;

    @Column(name = "nome_arquivo", length = 255)
    private String nomeArquivo;

    @Column(name = "caminho_arquivo", length = 500)
    private String caminhoArquivo;

    @Column(name = "tipo_conteudo", length = 120)
    private String tipoConteudo;

    @Column(name = "tamanho_arquivo")
    private Long tamanhoArquivo;

    @Column(nullable = false)
    private boolean ativo = true;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private LocalDateTime criadoEm;

    @PrePersist
    void prePersist() {
        if (criadoEm == null) {
            criadoEm = LocalDateTime.now();
        }
    }
}
