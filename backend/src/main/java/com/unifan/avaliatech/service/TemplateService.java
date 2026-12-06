package com.unifan.avaliatech.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.dto.TemplateDtos.TemplateRequest;
import com.unifan.avaliatech.dto.TemplateDtos.TemplateResponse;
import com.unifan.avaliatech.entity.TemplateAvaliacao;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.exception.BusinessException;
import com.unifan.avaliatech.exception.ConflictException;
import com.unifan.avaliatech.exception.ResourceNotFoundException;
import com.unifan.avaliatech.repository.AvaliacaoRepository;
import com.unifan.avaliatech.repository.TemplateAvaliacaoRepository;

@Service
public class TemplateService {

    private static final Set<String> EXTENSOES_PERMITIDAS = Set.of("png", "jpg", "jpeg", "gif", "pdf", "doc", "docx");
    private static final Map<String, String> MIME_POR_EXTENSAO = Map.of(
            "png", "image/png",
            "jpg", "image/jpeg",
            "jpeg", "image/jpeg",
            "gif", "image/gif",
            "pdf", "application/pdf",
            "doc", "application/msword",
            "docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );

    private final TemplateAvaliacaoRepository templateRepository;
    private final AvaliacaoRepository avaliacaoRepository;
    private final AtividadeService atividadeService;
    private final Path storageDir;

    public TemplateService(TemplateAvaliacaoRepository templateRepository,
                           AvaliacaoRepository avaliacaoRepository,
                           AtividadeService atividadeService,
                           @Value("${avaliatech.storage.templates-dir:./uploads/templates}") String templatesDir) {
        this.templateRepository = templateRepository;
        this.avaliacaoRepository = avaliacaoRepository;
        this.atividadeService = atividadeService;
        this.storageDir = Paths.get(templatesDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.storageDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Não foi possível criar diretório de templates: " + this.storageDir, ex);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<TemplateResponse> listar(Boolean ativo, String q, Pageable pageable) {
        Page<TemplateResponse> page = templateRepository.buscarComFiltros(ativo, q, pageable)
                .map(this::toResponse);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public TemplateResponse buscarPorId(Long id) {
        return toResponse(buscarEntidade(id));
    }

    @Transactional
    public TemplateResponse criar(TemplateRequest request) {
        TemplateAvaliacao tpl = new TemplateAvaliacao();
        preencherDados(tpl, request);
        TemplateAvaliacao salvo = templateRepository.save(tpl);
        atividadeService.registrar(TipoAtividade.TEMPLATE, "Template adicionado", salvo.getNome());
        return toResponse(salvo);
    }

    @Transactional
    public TemplateResponse atualizar(Long id, TemplateRequest request) {
        TemplateAvaliacao tpl = buscarEntidade(id);
        preencherDados(tpl, request);
        TemplateAvaliacao salvo = templateRepository.save(tpl);
        atividadeService.registrar(TipoAtividade.TEMPLATE, "Template atualizado", salvo.getNome());
        return toResponse(salvo);
    }

    @Transactional
    public TemplateResponse enviarArquivo(Long id, MultipartFile arquivo) {
        if (arquivo == null || arquivo.isEmpty()) {
            throw new BusinessException("Selecione um arquivo válido para envio.");
        }

        String rawName = arquivo.getOriginalFilename() != null ? arquivo.getOriginalFilename() : "";
        String originalName = StringUtils.cleanPath(rawName);
        if (originalName.isBlank() || originalName.contains("..") || originalName.contains("/") || originalName.contains("\\")) {
            throw new BusinessException("Nome de arquivo inválido.");
        }

        int dotIdx = originalName.lastIndexOf('.');
        String ext = (dotIdx >= 0 && dotIdx < originalName.length() - 1)
                ? originalName.substring(dotIdx + 1).toLowerCase(Locale.ROOT)
                : "";
        if (!EXTENSOES_PERMITIDAS.contains(ext)) {
            throw new BusinessException("Tipo de arquivo não permitido. Envie PNG, JPG, GIF, PDF, DOC ou DOCX.");
        }

        TemplateAvaliacao tpl = buscarEntidade(id);
        String safeStoredName = UUID.randomUUID() + "." + ext;
        Path destino = storageDir.resolve(safeStoredName).normalize();
        if (!destino.startsWith(storageDir)) {
            throw new BusinessException("Caminho de destino inválido para o arquivo.");
        }

        try {
            Files.createDirectories(storageDir);
            Files.copy(arquivo.getInputStream(), destino, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new BusinessException("Erro ao armazenar arquivo do template.");
        }

        String arquivoAnterior = tpl.getCaminhoArquivo();
        tpl.setNomeArquivo(originalName);
        tpl.setCaminhoArquivo(safeStoredName);
        tpl.setTipoConteudo(MIME_POR_EXTENSAO.getOrDefault(ext, "application/octet-stream"));
        tpl.setTamanhoArquivo(arquivo.getSize());

        TemplateAvaliacao salvo = templateRepository.save(tpl);
        agendarRemocaoPosCommit(arquivoAnterior);
        atividadeService.registrar(TipoAtividade.TEMPLATE, "Arquivo de template enviado", salvo.getNome() + " · " + originalName);
        return toResponse(salvo);
    }

    @Transactional
    public TemplateResponse removerArquivo(Long id) {
        TemplateAvaliacao tpl = buscarEntidade(id);
        String arquivoAnterior = tpl.getCaminhoArquivo();
        tpl.setNomeArquivo(null);
        tpl.setCaminhoArquivo(null);
        tpl.setTipoConteudo(null);
        tpl.setTamanhoArquivo(null);
        TemplateAvaliacao salvo = templateRepository.save(tpl);
        agendarRemocaoPosCommit(arquivoAnterior);
        return toResponse(salvo);
    }

    @Transactional(readOnly = true)
    public ArquivoDownload carregarArquivo(Long id) {
        TemplateAvaliacao tpl = buscarEntidade(id);
        Path path = resolverCaminhoSeguro(tpl.getCaminhoArquivo());
        if (path == null) {
            throw new ResourceNotFoundException("Este template não possui arquivo anexado.");
        }
        try {
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Arquivo do template não encontrado no servidor.");
            }
            return new ArquivoDownload(resource, tpl.getNomeArquivo(), tpl.getTipoConteudo());
        } catch (IOException ex) {
            throw new ResourceNotFoundException("Não foi possível ler o arquivo do template.");
        }
    }

    @Transactional
    public void excluir(Long id) {
        TemplateAvaliacao tpl = buscarEntidade(id);
        if (avaliacaoRepository.existsByTemplateId(id)) {
            throw new ConflictException("Não é possível excluir o template pois existem avaliações vinculadas a ele.");
        }
        String arquivoAnterior = tpl.getCaminhoArquivo();
        templateRepository.delete(tpl);
        agendarRemocaoPosCommit(arquivoAnterior);
    }

    public TemplateAvaliacao buscarEntidade(Long id) {
        return templateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Template não encontrado com ID " + id + "."));
    }

    public Path resolverCaminhoSeguro(String caminhoArmazenado) {
        if (caminhoArmazenado == null || caminhoArmazenado.isBlank()) {
            return null;
        }
        Path p = Paths.get(caminhoArmazenado);
        Path resolved = p.isAbsolute() ? p.normalize() : storageDir.resolve(p).normalize();
        if (!resolved.startsWith(storageDir)) {
            return null;
        }
        return resolved;
    }

    private void preencherDados(TemplateAvaliacao tpl, TemplateRequest req) {
        tpl.setNome(req.nome().trim());
        tpl.setDescricao(req.descricao() != null ? req.descricao().trim() : null);
        tpl.setInstituicao(req.instituicao() != null && !req.instituicao().isBlank()
                ? req.instituicao().trim()
                : "UNIFAN - Centro Universitário Nobre");
        tpl.setCabecalho(req.cabecalho() != null ? req.cabecalho().trim() : null);
        tpl.setRodape(req.rodape() != null ? req.rodape().trim() : null);
        if (req.ativo() != null) {
            tpl.setAtivo(req.ativo());
        }
    }

    private void agendarRemocaoPosCommit(String caminho) {
        Path path = resolverCaminhoSeguro(caminho);
        if (path == null) return;
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    removerArquivoFisico(path);
                }
            });
        } else {
            removerArquivoFisico(path);
        }
    }

    private void removerArquivoFisico(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
        }
    }

    private TemplateResponse toResponse(TemplateAvaliacao t) {
        return new TemplateResponse(
                t.getId(),
                t.getNome(),
                t.getDescricao(),
                t.getInstituicao(),
                t.getCabecalho(),
                t.getRodape(),
                t.getNomeArquivo(),
                t.getTipoConteudo(),
                t.getTamanhoArquivo(),
                t.getCaminhoArquivo() != null && !t.getCaminhoArquivo().isBlank(),
                t.isAtivo(),
                t.getCriadoEm()
        );
    }

    public record ArquivoDownload(Resource resource, String nomeArquivo, String tipoConteudo) {}
}
