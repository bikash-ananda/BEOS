import { BadRequestException } from "@nestjs/common";
import { DocumentParserService } from "./src/knowledge/ingestion/document-parser.service";

function buildMinimalPdf(text: string): Buffer {
  const content = `BT /F1 24 Tf 72 700 Td (${text}) Tj ET`;
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];

  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;

  for (const offset of offsets) {
    pdf += `${offset.toString().padStart(10, "0")} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}

async function main(): Promise<void> {
  const parser = new DocumentParserService();

  const parsedPdf = await parser.parse(
    buildMinimalPdf("Hello BEOS knowledge ingestion"),
    "application/pdf",
    "sample.pdf",
  );
  console.log("PDF_TEXT >>>", JSON.stringify(parsedPdf.text));

  const parsedCsv = await parser.parse(
    Buffer.from("name,value\nalpha,1\n", "utf8"),
    "text/csv",
    "sample.csv",
  );
  console.log("CSV_TEXT >>>", JSON.stringify(parsedCsv.text));

  const parsedJson = await parser.parse(
    Buffer.from('{"a":1}', "utf8"),
    "application/json",
    "sample.json",
  );
  console.log("JSON_TEXT >>>", JSON.stringify(parsedJson.text));

  try {
    await parser.parse(Buffer.alloc(0), "application/pdf", "empty.pdf");
    console.log("EMPTY >>> unexpected-success");
  } catch (error) {
    console.log(
      "EMPTY >>>",
      error instanceof BadRequestException
        ? "BadRequestException"
        : `unexpected:${String(error)}`,
    );
  }

  try {
    await parser.parse(
      Buffer.from("not a pdf at all", "utf8"),
      "application/pdf",
      "broken.pdf",
    );
    console.log("BROKEN_PDF >>> unexpected-success");
  } catch (error) {
    console.log(
      "BROKEN_PDF >>>",
      error instanceof BadRequestException
        ? "BadRequestException"
        : `unexpected:${String(error)}`,
    );
  }
}

void main().catch((error: unknown) => {
  console.error("FAILED >>>", error);
  process.exitCode = 1;
});
