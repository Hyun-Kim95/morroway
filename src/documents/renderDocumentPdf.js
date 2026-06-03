const { renderTravelPdfBuffer } = require("./renderTravelPdf");

function renderSalaryPdfBuffer(document) {
  let PDFDocument;
  try {
    PDFDocument = require("pdfkit");
  } catch (_error) {
    return null;
  }
  const dec = document.decisions;
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.fontSize(16).text(dec.planTitle || "월 소득 및 지출계획서", { align: "center" });
    doc.moveDown();
    doc.fontSize(10).text(`단위: 만원 | 소득: ${dec.incomeTotal} | 지출합: ${document.expenseSum}`);
    (dec.expenseRows || []).forEach((r) => {
      doc.text(`${r.category}: ${r.amount}만 — ${r.detail || ""}`);
    });
    doc.moveDown();
    (dec.financialGoals || []).forEach((g, i) => {
      doc.text(`${i + 1}. ${g.goalTitle}: ${g.goalSummary || ""}`);
    });
    doc.end();
  });
}

function renderFuturePdfBuffer(document) {
  let PDFDocument;
  try {
    PDFDocument = require("pdfkit");
  } catch (_error) {
    return null;
  }
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 30, size: "A4", layout: "landscape" });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.fontSize(14).text(document.decisions.planTitle || "미래목표 계획표", { align: "center" });
    doc.moveDown();
    doc.fontSize(7).text("연령대별 매트릭스 — 상세는 HTML 버전 참고");
    doc.end();
  });
}

async function renderDocumentPdfBuffer(built) {
  const { document } = built;
  if (document.templateId === "travel-doc.v1") {
    return renderTravelPdfBuffer(document);
  }
  if (document.templateId === "salary-doc.v1") {
    return renderSalaryPdfBuffer(document);
  }
  if (document.templateId === "future-doc.v1") {
    return renderFuturePdfBuffer(document);
  }
  return null;
}

module.exports = { renderDocumentPdfBuffer, renderSalaryPdfBuffer, renderFuturePdfBuffer };
