import { parseQrPayload } from "@/lib/qr/payload";

export type QrRouteResolution = {
  detectedKind: "issue" | "return" | "book" | "transaction" | "user" | "unknown";
  targetPath: string;
  message: string;
};

export function resolveQrScanTarget(rawCode: string): QrRouteResolution {
  const raw = rawCode.trim();
  const parsed = parseQrPayload(raw);

  if (parsed.kind === "issue" && parsed.bookId && parsed.studentKey) {
    return {
      detectedKind: "issue",
      targetPath: `/transactions/issue?book_id=${encodeURIComponent(parsed.bookId)}&student_key=${encodeURIComponent(parsed.studentKey)}`,
      message: "Issue QR detected.",
    };
  }

  if (parsed.kind === "return" && parsed.studentKey) {
    return {
      detectedKind: "return",
      targetPath: `/transactions/return?student_key=${encodeURIComponent(parsed.studentKey)}`,
      message: "Return account QR detected.",
    };
  }

  if (parsed.kind === "transaction" && parsed.transactionId) {
    return {
      detectedKind: "transaction",
      targetPath: `/transactions/return?transaction_id=${encodeURIComponent(parsed.transactionId)}`,
      message: "Transaction QR detected.",
    };
  }

  if (parsed.kind === "book" && parsed.bookId) {
    return {
      detectedKind: "book",
      targetPath: `/books/${encodeURIComponent(parsed.bookId)}`,
      message: "Book QR detected.",
    };
  }

  if (parsed.kind === "user" && parsed.userKey) {
    return {
      detectedKind: "user",
      targetPath: `/transactions/return?student_key=${encodeURIComponent(parsed.userKey)}`,
      message: "Account QR detected.",
    };
  }

  return {
    detectedKind: "unknown",
    targetPath: `/books/${encodeURIComponent(raw)}`,
    message: "Treating code as book ID.",
  };
}