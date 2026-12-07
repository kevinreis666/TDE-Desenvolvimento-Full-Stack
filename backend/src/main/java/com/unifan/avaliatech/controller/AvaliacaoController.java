package com.unifan.avaliatech.controller;

import java.nio.charset.StandardCharsets;
import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.unifan.avaliatech.dto.AvaliacaoDtos.AvaliacaoRequest;
import com.unifan.avaliatech.dto.AvaliacaoDtos.AvaliacaoResponse;
import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.entity.TipoAvaliacao;
import com.unifan.avaliatech.security.AuthenticatedUser;
import com.unifan.avaliatech.service.AvaliacaoService;
import com.unifan.avaliatech.service.AvaliacaoService.PdfResultado;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/avaliacoes")
public class AvaliacaoController {

    private static final Set<String> SORT_FIELDS = Set.of("id", "titulo", "semestre", "docente", "dataAplicacao", "tipo", "criadoEm");

    private final AvaliacaoService avaliacaoService;

    public AvaliacaoController(AvaliacaoService avaliacaoService) {
        this.avaliacaoService = avaliacaoService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<AvaliacaoResponse>> listar(
            @RequestParam(required = false) Long cursoId,
            @RequestParam(required = false) Long disciplinaId,
            @RequestParam(required = false) TipoAvaliacao tipo,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @AuthenticationPrincipal AuthenticatedUser currentUser) {
        String safeSort = SORT_FIELDS.contains(sortBy) ? sortBy : "id";
        Sort sort = "desc".equalsIgnoreCase(sortDir) ? Sort.by(safeSort).descending() : Sort.by(safeSort).ascending();
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), sort);
        return ResponseEntity.ok(avaliacaoService.listar(cursoId, disciplinaId, tipo, q, pageable, currentUser));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AvaliacaoResponse> buscarPorId(@PathVariable Long id,
                                                         @AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(avaliacaoService.buscarPorId(id, currentUser));
    }

    @PostMapping
    @PreAuthorize("hasRole('AUTOR')")
    public ResponseEntity<AvaliacaoResponse> criar(@Valid @RequestBody AvaliacaoRequest request,
                                                   @AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.status(HttpStatus.CREATED).body(avaliacaoService.criar(request, currentUser));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('AUTOR')")
    public ResponseEntity<AvaliacaoResponse> atualizar(@PathVariable Long id,
                                                       @Valid @RequestBody AvaliacaoRequest request,
                                                       @AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(avaliacaoService.atualizar(id, request, currentUser));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('AUTOR')")
    public ResponseEntity<Void> excluir(@PathVariable Long id,
                                        @AuthenticationPrincipal AuthenticatedUser currentUser) {
        avaliacaoService.excluir(id, currentUser);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> gerarPdf(@PathVariable Long id,
                                           @AuthenticationPrincipal AuthenticatedUser currentUser) {
        PdfResultado pdf = avaliacaoService.gerarPdf(id, currentUser);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename(pdf.nomeArquivo(), StandardCharsets.UTF_8).build());
        return ResponseEntity.ok().headers(headers).body(pdf.conteudo());
    }
}
