package com.unifan.avaliatech.service;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.unifan.avaliatech.dto.AvaliacaoDtos.AvaliacaoItemResponse;
import com.unifan.avaliatech.dto.AvaliacaoDtos.AvaliacaoQuestaoRequest;
import com.unifan.avaliatech.dto.AvaliacaoDtos.AvaliacaoRequest;
import com.unifan.avaliatech.dto.AvaliacaoDtos.AvaliacaoResponse;
import com.unifan.avaliatech.dto.PageResponse;
import com.unifan.avaliatech.entity.Avaliacao;
import com.unifan.avaliatech.entity.AvaliacaoQuestao;
import com.unifan.avaliatech.entity.Curso;
import com.unifan.avaliatech.entity.Disciplina;
import com.unifan.avaliatech.entity.Questao;
import com.unifan.avaliatech.entity.TemplateAvaliacao;
import com.unifan.avaliatech.entity.TipoAtividade;
import com.unifan.avaliatech.entity.TipoAvaliacao;
import com.unifan.avaliatech.entity.Usuario;
import com.unifan.avaliatech.exception.BusinessException;
import com.unifan.avaliatech.exception.ForbiddenOperationException;
import com.unifan.avaliatech.exception.ResourceNotFoundException;
import com.unifan.avaliatech.repository.AvaliacaoRepository;
import com.unifan.avaliatech.repository.QuestaoRepository;
import com.unifan.avaliatech.repository.UsuarioRepository;
import com.unifan.avaliatech.security.AuthenticatedUser;

@Service
public class AvaliacaoService {

    private final AvaliacaoRepository avaliacaoRepository;
    private final CursoService cursoService;
    private final DisciplinaService disciplinaService;
    private final TemplateService templateService;
    private final QuestaoRepository questaoRepository;
    private final UsuarioRepository usuarioRepository;
    private final PdfGeneratorService pdfGeneratorService;
    private final AtividadeService atividadeService;

    public AvaliacaoService(AvaliacaoRepository avaliacaoRepository,
                            CursoService cursoService,
                            DisciplinaService disciplinaService,
                            TemplateService templateService,
                            QuestaoRepository questaoRepository,
                            UsuarioRepository usuarioRepository,
                            PdfGeneratorService pdfGeneratorService,
                            AtividadeService atividadeService) {
        this.avaliacaoRepository = avaliacaoRepository;
        this.cursoService = cursoService;
        this.disciplinaService = disciplinaService;
        this.templateService = templateService;
        this.questaoRepository = questaoRepository;
        this.usuarioRepository = usuarioRepository;
        this.pdfGeneratorService = pdfGeneratorService;
        this.atividadeService = atividadeService;
    }

    @Transactional(readOnly = true)
    public PageResponse<AvaliacaoResponse> listar(Long cursoId,
                                                  Long disciplinaId,
                                                  TipoAvaliacao tipo,
                                                  String q,
                                                  Pageable pageable,
                                                  AuthenticatedUser currentUser) {
        // Regra AV2: ADMIN consulta todas; AUTOR consulta apenas suas próprias avaliações
        Long autorFiltro = currentUser.isAdmin() ? null : currentUser.id();
        Page<AvaliacaoResponse> page = avaliacaoRepository
                .buscarComFiltros(cursoId, disciplinaId, tipo, autorFiltro, q, pageable)
                .map(this::toResponse);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public AvaliacaoResponse buscarPorId(Long id, AuthenticatedUser currentUser) {
        Avaliacao avaliacao = buscarDetalhadaComPermissao(id, currentUser);
        return toResponse(avaliacao);
    }

    @Transactional
    public AvaliacaoResponse criar(AvaliacaoRequest request, AuthenticatedUser currentUser) {
        Usuario autor = usuarioRepository.findWithVinculosById(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));

        Avaliacao avaliacao = new Avaliacao();
        avaliacao.setAutor(autor);
        preencherAvaliacao(avaliacao, request, autor, true);

        Avaliacao salva = avaliacaoRepository.save(avaliacao);
        atividadeService.registrar(TipoAtividade.AVALIACAO, "Nova avaliação criada", salva.getTitulo() + " · " + salva.getDisciplina().getNome(), autor.getId());
        return toResponse(salva);
    }

    @Transactional
    public AvaliacaoResponse atualizar(Long id, AvaliacaoRequest request, AuthenticatedUser currentUser) {
        Avaliacao avaliacao = buscarDetalhadaComPermissao(id, currentUser);
        Usuario autor = usuarioRepository.findWithVinculosById(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Usuário autenticado não encontrado."));
        preencherAvaliacao(avaliacao, request, autor, false);

        Avaliacao salva = avaliacaoRepository.save(avaliacao);
        atividadeService.registrar(TipoAtividade.AVALIACAO, "Avaliação atualizada", salva.getTitulo(), salva.getAutor().getId());
        return toResponse(salva);
    }

    @Transactional
    public void excluir(Long id, AuthenticatedUser currentUser) {
        Avaliacao avaliacao = buscarDetalhadaComPermissao(id, currentUser);
        avaliacaoRepository.delete(avaliacao);
    }

    @Transactional(readOnly = true)
    public PdfResultado gerarPdf(Long id, AuthenticatedUser currentUser) {
        Avaliacao avaliacao = buscarDetalhadaComPermissao(id, currentUser);
        // Inicializa alternativas das questões dentro da transação
        avaliacao.getItens().forEach(item -> item.getQuestao().getAlternativas().size());
        byte[] bytes = pdfGeneratorService.gerarPdfAvaliacao(avaliacao);
        String slug = avaliacao.getTitulo().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        String filename = (slug.isEmpty() ? "avaliacao-" + avaliacao.getId() : slug) + ".pdf";
        return new PdfResultado(bytes, filename);
    }

    private Avaliacao buscarDetalhadaComPermissao(Long id, AuthenticatedUser currentUser) {
        Avaliacao avaliacao = avaliacaoRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Avaliação não encontrada com ID " + id + "."));
        // Regra AV2: Somente Admin ou o autor responsável pode acessar/alterar/excluir/gerar PDF
        if (!currentUser.isAdmin() && !avaliacao.getAutor().getId().equals(currentUser.id())) {
            throw new ForbiddenOperationException("Você só pode acessar, alterar ou gerar PDF de suas próprias avaliações.");
        }
        return avaliacao;
    }

    private void preencherAvaliacao(Avaliacao avaliacao, AvaliacaoRequest request, Usuario autor, boolean isCriacao) {
        Curso curso = cursoService.buscarEntidade(request.cursoId());
        if (!curso.isAtivo() && (isCriacao || avaliacao.getCurso() == null || !avaliacao.getCurso().getId().equals(curso.getId()))) {
            throw new BusinessException("Não é possível vincular um curso inativo à avaliação.");
        }

        Disciplina disciplina = disciplinaService.buscarEntidade(request.disciplinaId());

        boolean pertenceAoCurso = disciplina.getCursos().stream()
                .anyMatch(c -> c.getId().equals(curso.getId()));
        if (!pertenceAoCurso) {
            throw new BusinessException("A disciplina selecionada não pertence ao curso informado.");
        }

        boolean vinculado = autor.getDisciplinas().stream()
                .anyMatch(d -> d.getId().equals(disciplina.getId()));
        if (!vinculado) {
            throw new ForbiddenOperationException(
                    "Você precisa estar associado à disciplina \"" + disciplina.getNome() + "\" para criar ou editar avaliações nela.");
        }

        TemplateAvaliacao template = null;
        if (request.templateId() != null) {
            template = templateService.buscarEntidade(request.templateId());
            if (!template.isAtivo() && (isCriacao || avaliacao.getTemplate() == null || !avaliacao.getTemplate().getId().equals(template.getId()))) {
                throw new BusinessException("Não é possível selecionar um template inativo.");
            }
        }

        avaliacao.setTitulo(request.titulo().trim());
        avaliacao.setSemestre(request.semestre().trim());
        avaliacao.setDocente(request.docente().trim());
        avaliacao.setDataAplicacao(request.dataAplicacao());
        avaliacao.setTipo(request.tipo());
        avaliacao.setInstrucoes(request.instrucoes() != null ? request.instrucoes().trim() : null);
        avaliacao.setCurso(curso);
        avaliacao.setDisciplina(disciplina);
        avaliacao.setTemplate(template);

        avaliacao.getItens().clear();
        Set<Long> idsUsados = new HashSet<>();
        int ordem = 1;
        for (AvaliacaoQuestaoRequest itemReq : request.itens()) {
            if (!idsUsados.add(itemReq.questaoId())) {
                throw new BusinessException("A mesma questão não pode ser adicionada duas vezes na avaliação.");
            }
            Questao questao = questaoRepository.findById(itemReq.questaoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Questão não encontrada com ID " + itemReq.questaoId() + "."));
            if (!questao.getDisciplina().getId().equals(disciplina.getId())) {
                throw new BusinessException("Todas as questões selecionadas devem pertencer à disciplina da avaliação.");
            }
            AvaliacaoQuestao item = new AvaliacaoQuestao();
            item.setAvaliacao(avaliacao);
            item.setQuestao(questao);
            item.setValor(itemReq.valor());
            item.setOrdem(ordem++);
            avaliacao.getItens().add(item);
        }
    }

    private AvaliacaoResponse toResponse(Avaliacao a) {
        List<AvaliacaoItemResponse> itens = a.getItens().stream()
                .map(i -> new AvaliacaoItemResponse(
                        i.getId(),
                        i.getQuestao().getId(),
                        i.getQuestao().getEnunciado(),
                        i.getQuestao().getTipo(),
                        i.getQuestao().getDificuldade(),
                        i.getValor(),
                        i.getOrdem()
                ))
                .toList();

        BigDecimal total = itens.stream()
                .map(AvaliacaoItemResponse::valor)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new AvaliacaoResponse(
                a.getId(),
                a.getTitulo(),
                a.getSemestre(),
                a.getDocente(),
                a.getDataAplicacao(),
                a.getTipo(),
                a.getInstrucoes(),
                a.getCurso().getId(),
                a.getCurso().getNome(),
                a.getDisciplina().getId(),
                a.getDisciplina().getNome(),
                a.getAutor().getId(),
                a.getAutor().getNome(),
                a.getTemplate() != null ? a.getTemplate().getId() : null,
                a.getTemplate() != null ? a.getTemplate().getNome() : null,
                total,
                itens.size(),
                itens,
                a.getCriadoEm()
        );
    }

    public record PdfResultado(byte[] conteudo, String nomeArquivo) {}
}
