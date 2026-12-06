package com.unifan.avaliatech.dto;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class TemplateDtos {
    private TemplateDtos() {}

    public record TemplateRequest(
            @NotBlank(message = "Nome do template é obrigatório")
            @Size(min = 2, max = 120, message = "Nome deve ter entre 2 e 120 caracteres")
            String nome,
            @Size(max = 500, message = "Descrição deve ter no máximo 500 caracteres")
            String descricao,
            @Size(max = 180, message = "Instituição deve ter no máximo 180 caracteres")
            String instituicao,
            @Size(max = 1000, message = "Cabeçalho deve ter no máximo 1000 caracteres")
            String cabecalho,
            @Size(max = 500, message = "Rodapé deve ter no máximo 500 caracteres")
            String rodape,
            Boolean ativo
    ) {}

    public record TemplateResponse(
            Long id,
            String nome,
            String descricao,
            String instituicao,
            String cabecalho,
            String rodape,
            String nomeArquivo,
            String tipoConteudo,
            Long tamanhoArquivo,
            boolean possuiArquivo,
            boolean ativo,
            LocalDateTime criadoEm
    ) {}
}
