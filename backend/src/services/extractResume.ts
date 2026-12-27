import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import { AppError } from "../middleware/errorHandler";
export async function extractResume(buffer: Buffer, name: string): Promise<string> {
    const lower = name.toLowerCase();
    const isPdf = lower.endsWith(".pdf") && buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    const isDocx = lower.endsWith(".docx") && buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
    if (!isPdf && !isDocx) throw new AppError("Upload a valid PDF or DOCX file.", 400);
    let value = "";
    try {
        if (isPdf) { const parser = new PDFParse({ data: buffer }); try { value = (await parser.getText()).text; } finally { await parser.destroy(); } }
        else { value = (await mammoth.extractRawText({ buffer })).value; }
        } catch { throw new AppError("Could not read that document.", 400); }
        const normalized = value.replace(/\0/g, "").trim();
        if (normalized.length < 40) throw new AppError("The document contains too little readable text.", 400);
        if (normalized.length > 40000) throw new AppError("The document text is too long.", 400);
        return normalized;
    }
