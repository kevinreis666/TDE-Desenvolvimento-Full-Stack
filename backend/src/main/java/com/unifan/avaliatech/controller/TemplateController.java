package com.unifan.avaliatech.controller;

import java.nio.charset.StandardCharsets;
import java.util.Set;

import org.springframework.core.io.Resource;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.dto.TemplateDtos.TemplateRequest;
import com.unifan.avaliatech.dto.TemplateDtos.TemplateResponse;
import com.unifan.avaliatech.service.TemplateService;
import com.unifan.avaliatech.service.TemplateService.ArquivoDownload;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/templates")
public class TemplateController {

    private static final Set<String> SORT_FIELDS = Set.of("id", "nome", "ativo", "criadoEm");

    private final TemplateService templateService;

    public TemplateController(TemplateService templateService) {
        this.templateService = templateService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<TemplateResponse>> listar(
            @RequestParam(required = false) Boolean ativo,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        String safeSort = SORT_FIELDS.contains(sortBy) ? sortBy : "id";
        Sort sort = "desc".equalsIgnoreCase(sortDir) ? Sort.by(safeSort).descending() : Sort.by(safeSort).ascending();
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), sort);
        return ResponseEntity.ok(templateService.listar(ativo, q, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TemplateResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.buscarPorId(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TemplateResponse> criar(@Valid @RequestBody TemplateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(templateService.criar(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TemplateResponse> atualizar(@PathVariable Long id,
                                                      @Valid @RequestBody TemplateRequest request) {
        return ResponseEntity.ok(templateService.atualizar(id, request));
    }

    @PostMapping(value = "/{id}/arquivo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TemplateResponse> enviarArquivo(@PathVariable Long id,
                                                          @RequestParam("arquivo") MultipartFile arquivo) {
        return ResponseEntity.ok(templateService.enviarArquivo(id, arquivo));
    }

    @GetMapping("/{id}/arquivo")
    public ResponseEntity<Resource> baixarArquivo(@PathVariable Long id) {
        ArquivoDownload download = templateService.carregarArquivo(id);
        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        try {
            if (download.tipoConteudo() != null) {
                mediaType = MediaType.parseMediaType(download.tipoConteudo());
            }
        } catch (Exception ignored) {
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(mediaType);
        headers.setContentDisposition(ContentDisposition.attachment().filename(download.nomeArquivo(), StandardCharsets.UTF_8).build());
        return ResponseEntity.ok().headers(headers).body(download.resource());
    }

    @DeleteMapping("/{id}/arquivo")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TemplateResponse> removerArquivo(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.removerArquivo(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        templateService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
