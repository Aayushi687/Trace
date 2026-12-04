/**
 * TRACE — Client-Side Document Text Extractor
 * Supports PDF (via PDF.js), DOCX (via Mammoth.js), and TXT (via FileReader).
 * Runs 100% locally in the browser; zero external uploads.
 */

((global) => {
  "use strict";

  const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB per file
  const SUPPORTED_EXTENSIONS = new Set([".pdf", ".docx", ".txt"]);

  function getExtension(filename) {
    const idx = String(filename || "").lastIndexOf(".");
    return idx > 0 ? filename.slice(idx).toLowerCase() : "";
  }

  function formatBytes(bytes) {
    if (!bytes) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function countWords(text) {
    const matches = String(text || "").match(/[a-zA-Z0-9]+(?:'[a-zA-Z0-9]+)*/g);
    return matches ? matches.length : 0;
  }

  /**
   * Extract plain text from a .txt File using browser FileReader.
   */
  function extractTxt(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("FileReader failed to read the TXT file."));
      reader.readAsText(file);
    });
  }

  /**
   * Extract raw text from a .docx File using Mammoth.js.
   */
  async function extractDocx(file) {
    if (!global.mammoth || typeof global.mammoth.extractRawText !== "function") {
      throw new Error("Mammoth.js library is not loaded. Check your internet connection for CDN scripts.");
    }
    const arrayBuffer = await file.arrayBuffer();
    const result = await global.mammoth.extractRawText({ arrayBuffer });
    return String((result && result.value) || "");
  }

  /**
   * Extract text from every page of a .pdf File using PDF.js.
   */
  async function extractPdf(file) {
    if (!global.pdfjsLib || typeof global.pdfjsLib.getDocument !== "function") {
      throw new Error("PDF.js library is not loaded. Check your internet connection for CDN scripts.");
    }

    if (
      global.pdfjsLib.GlobalWorkerOptions &&
      !global.pdfjsLib.GlobalWorkerOptions.workerSrc
    ) {
      global.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }

    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = global.pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;

    const pageTexts = [];
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const strings = (textContent.items || [])
        .map((item) => (typeof item.str === "string" ? item.str : ""))
        .filter(Boolean);
      pageTexts.push(strings.join(" "));
    }

    return pageTexts.join("\n\n");
  }

  /**
   * Validate a File and extract its text locally.
   * Always returns a structured status object (never silently swallows errors).
   */
  async function processFile(file) {
    const ext = getExtension(file.name);
    const baseRecord = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      ext: ext || "unknown",
      typeLabel: ext ? ext.slice(1).toUpperCase() : "FILE",
      size: file.size,
      sizeLabel: formatBytes(file.size),
      uploadedAt: new Date().toISOString(),
      text: "",
      wordCount: 0,
      status: "pending", // ready | empty | unsupported | oversized | error
      statusLabel: "Pending",
      errorMessage: "",
    };

    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      return {
        ...baseRecord,
        status: "unsupported",
        statusLabel: "Unsupported Type",
        errorMessage: `Unsupported file format (${ext || "none"}). Only PDF, DOCX, and TXT files are supported.`,
      };
    }

    if (file.size === 0) {
      return {
        ...baseRecord,
        status: "empty",
        statusLabel: "Empty File",
        errorMessage: "File is empty (0 bytes) and cannot be compared.",
      };
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return {
        ...baseRecord,
        status: "oversized",
        statusLabel: "Exceeds 10 MB",
        errorMessage: `File size (${formatBytes(file.size)}) exceeds the 10 MB per-file limit.`,
      };
    }

    try {
      let extracted = "";
      if (ext === ".txt") {
        extracted = await extractTxt(file);
      } else if (ext === ".docx") {
        extracted = await extractDocx(file);
      } else if (ext === ".pdf") {
        extracted = await extractPdf(file);
      }

      const cleaned = extracted.replace(/\r\n/g, "\n").trim();
      const words = countWords(cleaned);

      if (!cleaned || words === 0) {
        return {
          ...baseRecord,
          text: "",
          wordCount: 0,
          status: "empty",
          statusLabel: "No Extractable Text",
          errorMessage:
            "No extractable text found (file may be blank or an image-only scanned PDF).",
        };
      }

      return {
        ...baseRecord,
        text: cleaned,
        wordCount: words,
        status: "ready",
        statusLabel: `Extracted (${words} words)`,
        errorMessage: "",
      };
    } catch (err) {
      return {
        ...baseRecord,
        status: "error",
        statusLabel: "Extraction Failed",
        errorMessage:
          (err && err.message) || "Unable to extract readable text from this file.",
      };
    }
  }

  global.TRACE = global.TRACE || {};
  global.TRACE.FileExtractor = {
    MAX_FILE_SIZE_BYTES,
    SUPPORTED_EXTENSIONS,
    getExtension,
    formatBytes,
    countWords,
    processFile,
  };
})(window);
