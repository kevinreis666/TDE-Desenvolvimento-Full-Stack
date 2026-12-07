package com.unifan.avaliatech.controller;

import java.util.Set;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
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

import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.dto.QuestaoDtos.QuestaoRequest;
import com.unifan.avaliatech.dto.QuestaoDtos.QuestaoResponse;
import com.unifan.avaliatech.dto.QuestaoDtos.QuestaoResumoResponse;
import com.unifan.avaliatech.entity.NivelDificuldade;
import com.unifan.avaliatech.entity.TipoQuestao;
import com.unifan.avaliatech.security.AuthenticatedUser;
import com.unifan.avaliatech.service.QuestaoService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/questoes")
public class QuestaoController {

    private static final Set<String> SORT_FIELDS = Set.of("id", "tipo", "dificuldade", "criadoEm");

    private final QuestaoService questaoService;

    public QuestaoController(QuestaoService questaoService) {
        this.questaoService = questaoService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<QuestaoResponse>> listar(
            @RequestParam(required = false) Long disciplinaId,
            @RequestParam(required = false) TipoQuestao tipo,
            @RequestParam(required = false) NivelDificuldade dificuldade,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean somenteMinhas,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir,
            @AuthenticationPrincipal AuthenticatedUser currentUser) {
        String safeSort = SORT_FIELDS.contains(sortBy) ? sortBy : "id";
        Sort sort = "desc".equalsIgnoreCase(sortDir) ? Sort.by(safeSort).descending() : Sort.by(safeSort).ascending();
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100), sort);
        return ResponseEntity.ok(questaoService.listar(disciplinaId, tipo, dificuldade, q, somenteMinhas, pageable, currentUser));
    }

    @GetMapping("/resumo")
    public ResponseEntity<QuestaoResumoResponse> resumo(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(questaoService.resumo(currentUser));
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuestaoResponse> buscarPorId(@PathVariable Long id,
                                                       @AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(questaoService.buscarPorId(id, currentUser));
    }

    @PostMapping
    @PreAuthorize("hasRole('AUTOR')")
    public ResponseEntity<QuestaoResponse> criar(@Valid @RequestBody QuestaoRequest request,
                                                 @AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.status(HttpStatus.CREATED).body(questaoService.criar(request, currentUser));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('AUTOR')")
    public ResponseEntity<QuestaoResponse> atualizar(@PathVariable Long id,
                                                     @Valid @RequestBody QuestaoRequest request,
                                                     @AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(questaoService.atualizar(id, request, currentUser));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('AUTOR')")
    public ResponseEntity<Void> excluir(@PathVariable Long id,
                                        @AuthenticationPrincipal AuthenticatedUser currentUser) {
        questaoService.excluir(id, currentUser);
        return ResponseEntity.noContent().build();
    }
}
