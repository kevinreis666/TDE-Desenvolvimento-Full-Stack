package com.unifan.avaliatech.service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.stereotype.Service;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.unifan.avaliatech.entity.Alternativa;
import com.unifan.avaliatech.entity.Avaliacao;
import com.unifan.avaliatech.entity.AvaliacaoQuestao;
import com.unifan.avaliatech.entity.Questao;
import com.unifan.avaliatech.entity.TemplateAvaliacao;
import com.unifan.avaliatech.entity.TipoQuestao;
import com.unifan.avaliatech.exception.BusinessException;

@Service
public class PdfGeneratorService {

    private static final Color NAVY = new Color(11, 27, 58);
    private static final Color BRAND_BLUE = new Color(20, 99, 232);
    private static final Color SOFT_BG = new Color(245, 248, 254);
    private static final Color BORDER_GRAY = new Color(214, 224, 240);
    private static final Color INK_DARK = new Color(23, 35, 61);
    private static final Color INK_MUTED = new Color(100, 116, 139);

    private final TemplateService templateService;

    public PdfGeneratorService(TemplateService templateService) {
        this.templateService = templateService;
    }

    public byte[] gerarPdfAvaliacao(Avaliacao avaliacao) {
        Document doc = new Document(PageSize.A4, 42, 42, 36, 42);
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            PdfWriter.getInstance(doc, baos);
            doc.open();

            TemplateAvaliacao tpl = avaliacao.getTemplate();

            // Imagem de cabeçalho do template (caso exista arquivo PNG/JPG enviado)
            if (tpl != null && tpl.getCaminhoArquivo() != null && isImageContentType(tpl.getTipoConteudo())) {
                Path imgPath = templateService.resolverCaminhoSeguro(tpl.getCaminhoArquivo());
                if (imgPath != null && Files.exists(imgPath)) {
                    try {
                        Image logo = Image.getInstance(imgPath.toAbsolutePath().toString());
                        logo.scaleToFit(140, 56);
                        logo.setAlignment(Element.ALIGN_CENTER);
                        logo.setSpacingAfter(8);
                        doc.add(logo);
                    } catch (Exception ignored) {
                    }
                }
            }

            // Banner institucional
            String instituicao = (tpl != null && tpl.getInstituicao() != null && !tpl.getInstituicao().isBlank())
                    ? tpl.getInstituicao()
                    : "UNIFAN - Centro Universitário Nobre";

            PdfPTable banner = new PdfPTable(1);
            banner.setWidthPercentage(100);
            banner.setSpacingAfter(12);

            PdfPCell bannerCell = new PdfPCell();
            bannerCell.setBackgroundColor(NAVY);
            bannerCell.setBorder(Rectangle.NO_BORDER);
            bannerCell.setPaddingTop(14);
            bannerCell.setPaddingBottom(14);
            bannerCell.setPaddingLeft(16);
            bannerCell.setPaddingRight(16);

            Font instFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, Color.WHITE);
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(96, 165, 250));
            Font subHeaderFont = FontFactory.getFont(FontFactory.HELVETICA, 9.5f, new Color(219, 234, 254));

            Paragraph pInst = new Paragraph(instituicao, instFont);
            pInst.setSpacingAfter(3);
            bannerCell.addElement(pInst);

            Paragraph pTitle = new Paragraph(avaliacao.getTitulo() + " (" + avaliacao.getTipo().name() + ")", titleFont);
            pTitle.setSpacingAfter(2);
            bannerCell.addElement(pTitle);

            String cabecalhoTxt = (tpl != null && tpl.getCabecalho() != null && !tpl.getCabecalho().isBlank())
                    ? tpl.getCabecalho()
                    : "AvaliaTech · Sistema de Gestão de Avaliações Acadêmicas";
            bannerCell.addElement(new Paragraph(cabecalhoTxt, subHeaderFont));

            banner.addCell(bannerCell);
            doc.add(banner);

            // Tabela de metadados da avaliação
            BigDecimal pontuacaoTotal = avaliacao.getItens().stream()
                    .map(AvaliacaoQuestao::getValor)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            PdfPTable meta = new PdfPTable(2);
            meta.setWidthPercentage(100);
            meta.setWidths(new float[]{1.2f, 1f});
            meta.setSpacingAfter(12);

            DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy");
            addMetaCell(meta, "Curso:", avaliacao.getCurso().getNome());
            addMetaCell(meta, "Semestre:", avaliacao.getSemestre());
            addMetaCell(meta, "Disciplina:", avaliacao.getDisciplina().getNome());
            addMetaCell(meta, "Data:", avaliacao.getDataAplicacao().format(fmt));
            addMetaCell(meta, "Docente:", avaliacao.getDocente());
            addMetaCell(meta, "Valor Total:", pontuacaoTotal.stripTrailingZeros().toPlainString() + " pontos");
            addMetaCell(meta, "Aluno(a):", "__________________________________________");
            addMetaCell(meta, "Nota:", "___________");

            doc.add(meta);

            // Instruções
            if (avaliacao.getInstrucoes() != null && !avaliacao.getInstrucoes().isBlank()) {
                PdfPTable instrBox = new PdfPTable(1);
                instrBox.setWidthPercentage(100);
                instrBox.setSpacingAfter(14);

                PdfPCell c = new PdfPCell();
                c.setBackgroundColor(SOFT_BG);
                c.setBorderColor(BORDER_GRAY);
                c.setPadding(10);

                Font lblFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, BRAND_BLUE);
                Font txtFont = FontFactory.getFont(FontFactory.HELVETICA, 9.5f, INK_DARK);
                Paragraph pLbl = new Paragraph("INSTRUÇÕES", lblFont);
                pLbl.setSpacingAfter(3);
                c.addElement(pLbl);
                c.addElement(new Paragraph(avaliacao.getInstrucoes(), txtFont));

                instrBox.addCell(c);
                doc.add(instrBox);
            }

            // Questões
            Font qHeaderFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10.5f, NAVY);
            Font qBodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10f, INK_DARK);
            Font altFont = FontFactory.getFont(FontFactory.HELVETICA, 9.8f, INK_DARK);
            Font lineFont = FontFactory.getFont(FontFactory.HELVETICA, 9.5f, BORDER_GRAY);

            int numero = 1;
            for (AvaliacaoQuestao item : avaliacao.getItens()) {
                Questao q = item.getQuestao();

                Paragraph pQHeader = new Paragraph(
                        "Questão " + numero++ + "  (" + item.getValor().stripTrailingZeros().toPlainString() + " pts · "
                                + formatDificuldade(q.getDificuldade().name()) + ")",
                        qHeaderFont
                );
                pQHeader.setSpacingBefore(6);
                pQHeader.setSpacingAfter(4);
                doc.add(pQHeader);

                Paragraph pEnunciado = new Paragraph(q.getEnunciado(), qBodyFont);
                pEnunciado.setSpacingAfter(6);
                doc.add(pEnunciado);

                if (q.getTipo() == TipoQuestao.MULTIPLA_ESCOLHA) {
                    List<Alternativa> alts = q.getAlternativas();
                    char letra = 'A';
                    for (Alternativa alt : alts) {
                        Paragraph pAlt = new Paragraph("   (" + letra++ + ")  " + alt.getTexto(), altFont);
                        pAlt.setSpacingAfter(3);
                        doc.add(pAlt);
                    }
                    Paragraph spacer = new Paragraph(" ");
                    spacer.setSpacingAfter(4);
                    doc.add(spacer);
                } else {
                    for (int i = 0; i < 4; i++) {
                        Paragraph pLinha = new Paragraph("___________________________________________________________________________________", lineFont);
                        pLinha.setSpacingAfter(6);
                        doc.add(pLinha);
                    }
                }
            }

            // Rodapé do template
            String rodapeTxt = (tpl != null && tpl.getRodape() != null && !tpl.getRodape().isBlank())
                    ? tpl.getRodape()
                    : "Documento gerado eletronicamente via AvaliaTech · Boa prova!";
            Paragraph pRodape = new Paragraph(rodapeTxt, FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 8.5f, INK_MUTED));
            pRodape.setAlignment(Element.ALIGN_CENTER);
            pRodape.setSpacingBefore(18);
            doc.add(pRodape);

            doc.close();
            return baos.toByteArray();
        } catch (Exception ex) {
            throw new BusinessException("Erro ao gerar PDF da avaliação: " + ex.getMessage());
        } finally {
            if (doc.isOpen()) {
                doc.close();
            }
        }
    }

    private void addMetaCell(PdfPTable table, String label, String value) {
        PdfPCell cell = new PdfPCell();
        cell.setBorderColor(BORDER_GRAY);
        cell.setPadding(7);
        Font bold = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, NAVY);
        Font normal = FontFactory.getFont(FontFactory.HELVETICA, 9.5f, INK_DARK);
        Phrase phrase = new Phrase();
        phrase.add(new Phrase(label + " ", bold));
        phrase.add(new Phrase(value != null ? value : "-", normal));
        cell.setPhrase(phrase);
        table.addCell(cell);
    }

    private boolean isImageContentType(String contentType) {
        return contentType != null && (
                contentType.equalsIgnoreCase("image/png")
                        || contentType.equalsIgnoreCase("image/jpeg")
                        || contentType.equalsIgnoreCase("image/jpg")
                        || contentType.equalsIgnoreCase("image/gif")
        );
    }

    private String formatDificuldade(String d) {
        return switch (d) {
            case "FACIL" -> "Fácil";
            case "MEDIA" -> "Média";
            case "DIFICIL" -> "Difícil";
            default -> d;
        };
    }
}
