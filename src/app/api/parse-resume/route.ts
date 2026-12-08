import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import { checkRateLimit, extractClientKey } from "@/lib/api/rateLimit";
import { parseResumeText } from "@/lib/engine/resumeParser";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB strict cap

export async function POST(req: Request) {
  const rate = checkRateLimit(extractClientKey(req, "parse-resume"), 30, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many upload requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a .pdf or .txt resume file." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File must be non-empty and under 2 MB." },
        { status: 400 }
      );
    }

    const fileNameLower = file.name.toLowerCase();
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    let extractedText = "";

    if (fileNameLower.endsWith(".pdf") || file.type === "application/pdf") {
      // Verify PDF magic bytes (%PDF-)
      const header = String.fromCharCode(...bytes.slice(0, 5));
      if (header !== "%PDF-") {
        return NextResponse.json(
          { error: "Invalid PDF signature. Please upload a valid text-based PDF or paste resume text." },
          { status: 422 }
        );
      }

      const result = await extractText(bytes, { mergePages: true });
      extractedText = (Array.isArray(result.text) ? result.text.join("\n") : result.text || "").trim();

      if (extractedText.length < 30) {
        return NextResponse.json(
          {
            error:
              "Could not extract selectable text from this PDF (it may be a scanned image). Please paste your resume text directly.",
          },
          { status: 422 }
        );
      }
    } else if (
      fileNameLower.endsWith(".txt") ||
      fileNameLower.endsWith(".md") ||
      file.type.startsWith("text/")
    ) {
      extractedText = new TextDecoder("utf-8").decode(bytes).trim();
    } else {
      return NextResponse.json(
        { error: "Unsupported file format. Please upload a .pdf, .txt, or .md file." },
        { status: 415 }
      );
    }

    const boundedText = extractedText.slice(0, 20000);
    const signals = parseResumeText(boundedText);

    return NextResponse.json({
      text: boundedText,
      signals,
      fileName: file.name,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not read this resume file. Please verify it is not password-protected or paste your resume text directly." },
      { status: 422 }
    );
  }
}
