function renderTravelPdfBuffer(document) {
  let PDFDocument;
  try {
    PDFDocument = require("pdfkit");
  } catch (_error) {
    return null;
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(16).text(document.header.tripTitle, { align: "center" });
    doc.moveDown(0.5);
    doc
      .fontSize(10)
      .text(
        `여행멤버: ${document.header.members}  |  총기간: ${document.header.durationLabel}  |  총예상비용: ${Number(document.header.totalCost).toLocaleString("ko-KR")}원`,
        { align: "center" },
      );
    doc.moveDown();

    const headers = ["구분", "시간", "목적지", "내용", "주소", "비용"];
    doc.fontSize(8).text(headers.join(" | "));
    doc.moveDown(0.3);

    for (const row of document.itineraryRows) {
      const line = [
        row.dayLabel,
        row.time,
        row.destination,
        row.content,
        row.address || "",
        row.cost ? `${row.cost}` : "-",
      ].join(" | ");
      doc.text(line, { width: 500 });
    }

    doc.moveDown();
    doc.fontSize(7).fillColor("#555").text("Morroway 참고용 계획서. 예약·법적 효력 없음.", { align: "left" });
    doc.end();
  });
}

module.exports = { renderTravelPdfBuffer };
