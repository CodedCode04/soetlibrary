type ParsedQrPayload = {
  raw: string;
  kind: "issue" | "return" | "book" | "transaction" | "user" | "unknown";
  bookId?: string;
  studentKey?: string;
  transactionId?: string;
  userKey?: string;
};

type JsonQrPayload = {
  transaction_id?: string;
  tx_id?: string;
  user_id?: string;
  user_key?: string;
  student_id?: string;
  book_id?: string;
};

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function parseKeyValue(raw: string) {
  const normalized = raw.replace(/,/g, ";");
  const parsed: Record<string, string> = {};

  for (const piece of normalized.split(";")) {
    const part = piece.trim();
    if (!part || !part.includes(":")) continue;
    const [key, ...rest] = part.split(":");
    parsed[key.trim()] = rest.join(":").trim();
  }

  return parsed;
}

export function parseQrPayload(payload: string): ParsedQrPayload {
  const raw = payload.trim();
  if (!raw) {
    return { raw, kind: "unknown" };
  }

  if (/^RETURN:/i.test(raw) || /^TX:/i.test(raw)) {
    const tx = raw.replace(/^RETURN:/i, "").replace(/^TX:/i, "").trim();
    return { raw, kind: "transaction", transactionId: tx };
  }

  if (/^USER:/i.test(raw)) {
    const userKey = raw.replace(/^USER:/i, "").trim();
    return { raw, kind: "user", userKey };
  }

  try {
    const parsed = JSON.parse(raw) as JsonQrPayload;

    const txId = (parsed.transaction_id ?? parsed.tx_id ?? "").trim();
    if (txId) {
      return { raw, kind: "transaction", transactionId: txId };
    }

    const bookId = (parsed.book_id ?? "").trim();
    const studentKey = (parsed.student_id ?? parsed.user_id ?? parsed.user_key ?? "").trim();
    if (bookId && studentKey) {
      return { raw, kind: "issue", bookId, studentKey };
    }

    if (studentKey) {
      return { raw, kind: "return", studentKey };
    }

    if (bookId) {
      return { raw, kind: "book", bookId };
    }
  } catch {
    // Not JSON payload.
  }

  const map = parseKeyValue(raw);
  const bookId = (map.BookID ?? map.book_id ?? "").trim();
  const studentKey = (map.StudentID ?? map.student_id ?? map.user_id ?? map.UserID ?? map.user_key ?? map.UserKey ?? "").trim();

  if (bookId && studentKey) {
    return { raw, kind: "issue", bookId, studentKey };
  }

  if (studentKey) {
    return { raw, kind: "return", studentKey };
  }

  if (bookId) {
    return { raw, kind: "book", bookId };
  }

  if (isUuid(raw)) {
    return { raw, kind: "book", bookId: raw };
  }

  const legacyBookMatch = raw.match(/BookID:\s*([^,\s;]+)/i);
  if (legacyBookMatch?.[1]) {
    return { raw, kind: "book", bookId: legacyBookMatch[1].trim() };
  }

  return { raw, kind: "unknown" };
}

export function buildBookQrPayload(bookId: string, title?: string, copyNumber?: number) {
  const parts = [`BookID:${bookId}`];
  if (title) parts.push(`Title:${title}`);
  if (typeof copyNumber === "number") parts.push(`Copy:${copyNumber}`);
  return parts.join(",");
}

export function buildIssueQrPayload(args: {
  bookId: string;
  studentKey: string;
  bookTitle?: string;
  studentName?: string;
  studentRoll?: string;
}) {
  const parts = [`BookID:${args.bookId}`, `StudentID:${args.studentKey}`];
  if (args.bookTitle) parts.push(`Title:${args.bookTitle}`);
  if (args.studentName) parts.push(`StudentName:${args.studentName}`);
  if (args.studentRoll) parts.push(`StudentRoll:${args.studentRoll}`);
  return parts.join(";");
}

export function buildReturnQrPayload(args: { studentKey: string; studentName?: string; studentRoll?: string }) {
  const parts = [`StudentID:${args.studentKey}`, `UserID:${args.studentKey}`];
  if (args.studentName) parts.push(`StudentName:${args.studentName}`);
  if (args.studentRoll) parts.push(`StudentRoll:${args.studentRoll}`);
  return parts.join(";");
}
