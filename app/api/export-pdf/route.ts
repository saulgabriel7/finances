import { NextResponse } from "next/server";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { getAuthorizedUser } from "@/lib/auth";

export async function POST(request: Request) {
  const authorized = await getAuthorizedUser();
  if (!authorized) {
    return NextResponse.json({ error: "Sessão inválida ou acesso não autorizado." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const tipoRelatorio = typeof body.tipoRelatorio === "string" ? body.tipoRelatorio : "financeiro";
  const periodo = typeof body.periodo === "string" ? body.periodo : "mensal";
  const moeda = typeof body.moeda === "string" ? body.moeda : "BRL";
  const totalEntradas = typeof body.totalEntradas === "number" ? body.totalEntradas : 0;
  const totalSaidas = typeof body.totalSaidas === "number" ? body.totalSaidas : 0;
  const saldoPeriodo = typeof body.saldoPeriodo === "number" ? body.saldoPeriodo : 0;
  const itens = Array.isArray(body.itens) ? (body.itens as Array<Record<string, unknown>>) : [];
  const dataRelatorio = typeof body.dataRelatorio === "string" ? body.dataRelatorio : undefined;
  const nomeIntegrante = typeof body.nomeIntegrante === "string" ? body.nomeIntegrante : undefined;
  const respostas = (body.respostas as Record<string, unknown>) || {};

  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Cores Dark / Premium
    const bgDark = rgb(0.08, 0.09, 0.12);
    const cardBg = rgb(0.12, 0.14, 0.18);
    const textPrimary = rgb(0.95, 0.96, 0.98);
    const textMuted = rgb(0.55, 0.6, 0.68);
    const primaryAccent = rgb(0.2, 0.78, 0.5);
    const greenColor = rgb(0.16, 0.8, 0.45);
    const redColor = rgb(0.95, 0.35, 0.35);

    // Fundo da página
    page.drawRectangle({
      x: 0,
      y: 0,
      width,
      height,
      color: bgDark,
    });

    // Cabeçalho
    page.drawText("Fechou! · Relatório de Missão", {
      x: 40,
      y: height - 50,
      size: 20,
      font: fontBold,
      color: primaryAccent,
    });

    const subTitle = tipoRelatorio === "testemunho" 
      ? `Relatório Diário de Atividade Voluntária (${dataRelatorio || new Date().toISOString().slice(0, 10)})`
      : `Relatório Financeiro da Equipe - Período: ${periodo} (${moeda})`;

    page.drawText(subTitle, {
      x: 40,
      y: height - 72,
      size: 11,
      font: fontRegular,
      color: textMuted,
    });

    const infoLine = nomeIntegrante 
      ? `Gerado em: ${new Date().toLocaleDateString("pt-BR")} | Integrante: ${nomeIntegrante}`
      : `Gerado em: ${new Date().toLocaleDateString("pt-BR")} | Responsável: ${authorized.name}`;

    page.drawText(infoLine, {
      x: 40,
      y: height - 88,
      size: 9,
      font: fontRegular,
      color: textMuted,
    });

    let currentY = height - 120;

    if (tipoRelatorio === "financeiro") {
      // 3 Cards de Resumo
      const cardW = (width - 100) / 3;
      const cardH = 55;

      page.drawRectangle({ x: 40, y: currentY - cardH, width: cardW, height: cardH, color: cardBg });
      page.drawText("ENTRADAS", { x: 50, y: currentY - 20, size: 8, font: fontBold, color: textMuted });
      page.drawText(`${moeda} ${totalEntradas.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, {
        x: 50,
        y: currentY - 42,
        size: 12,
        font: fontBold,
        color: greenColor,
      });

      page.drawRectangle({ x: 45 + cardW, y: currentY - cardH, width: cardW, height: cardH, color: cardBg });
      page.drawText("SAÍDAS", { x: 55 + cardW, y: currentY - 20, size: 8, font: fontBold, color: textMuted });
      page.drawText(`${moeda} ${totalSaidas.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, {
        x: 55 + cardW,
        y: currentY - 42,
        size: 12,
        font: fontBold,
        color: redColor,
      });

      page.drawRectangle({ x: 50 + cardW * 2, y: currentY - cardH, width: cardW, height: cardH, color: cardBg });
      page.drawText("SALDO", { x: 60 + cardW * 2, y: currentY - 20, size: 8, font: fontBold, color: textMuted });
      page.drawText(`${moeda} ${saldoPeriodo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, {
        x: 60 + cardW * 2,
        y: currentY - 42,
        size: 12,
        font: fontBold,
        color: textPrimary,
      });

      currentY -= cardH + 30;

      page.drawText("DETALHAMENTO DOS LANÇAMENTOS", { x: 40, y: currentY, size: 10, font: fontBold, color: primaryAccent });
      currentY -= 15;

      page.drawRectangle({ x: 40, y: currentY - 20, width: width - 80, height: 20, color: cardBg });
      page.drawText("Item", { x: 50, y: currentY - 14, size: 9, font: fontBold, color: textPrimary });
      page.drawText("Tipo", { x: 230, y: currentY - 14, size: 9, font: fontBold, color: textPrimary });
      page.drawText("Categoria", { x: 320, y: currentY - 14, size: 9, font: fontBold, color: textPrimary });
      page.drawText(`Valor (${moeda})`, { x: 450, y: currentY - 14, size: 9, font: fontBold, color: textPrimary });

      currentY -= 25;

      const displayItens = itens.slice(0, 25);
      for (const item of displayItens) {
        if (currentY < 50) break;
        const isEntrada = item.tipo === "entrada";
        page.drawText(String(item.nome || "").slice(0, 25), { x: 50, y: currentY, size: 9, font: fontRegular, color: textPrimary });
        page.drawText(String(item.tipo || ""), { x: 230, y: currentY, size: 8, font: fontRegular, color: textMuted });
        page.drawText(String(item.categoria || "").slice(0, 18), { x: 320, y: currentY, size: 8, font: fontRegular, color: textMuted });
        page.drawText(Number(item.valor || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 }), {
          x: 450,
          y: currentY,
          size: 9,
          font: fontBold,
          color: isEntrada ? greenColor : textPrimary,
        });

        currentY -= 20;
      }
    } else {
      page.drawText("RESUMO DAS ATIVIDADES REGISTRADAS", { x: 40, y: currentY, size: 10, font: fontBold, color: primaryAccent });
      currentY -= 25;

      const entries = Object.entries(respostas);
      if (entries.length === 0) {
        page.drawText("Nenhum dado registrado para este dia.", { x: 40, y: currentY, size: 10, font: fontRegular, color: textMuted });
      } else {
        for (const [campoKey, val] of entries) {
          if (currentY < 50) break;

          page.drawRectangle({ x: 40, y: currentY - 25, width: width - 80, height: 25, color: cardBg });
          page.drawText(String(campoKey), { x: 50, y: currentY - 16, size: 10, font: fontBold, color: textPrimary });
          page.drawText(String(val), { x: 350, y: currentY - 16, size: 10, font: fontBold, color: primaryAccent });

          currentY -= 32;
        }
      }
    }

    // Rodapé
    page.drawText("Fechou! - Sistema de Acompanhamento Financeiro e Atividade de Missões", {
      x: 40,
      y: 25,
      size: 8,
      font: fontRegular,
      color: textMuted,
    });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="relatorio-fechou-${new Date().toISOString().slice(0, 10)}.pdf"`,
      },
    });
  } catch (error) {
    console.error("Erro na geração do PDF serverless:", error);
    return NextResponse.json({ error: "Falha ao gerar o PDF." }, { status: 500 });
  }
}
