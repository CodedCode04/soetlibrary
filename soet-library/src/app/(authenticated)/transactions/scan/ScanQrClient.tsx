"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "@/components/ui/Toast";
import { parseQrPayload } from "@/lib/qr/payload";

type QrScanner = {
  start: (
    cameraConfig: { facingMode: string },
    config: { fps: number; qrbox: { width: number; height: number } },
    onSuccess: (decodedText: string) => void,
    onFailure: (errorMessage: string) => void,
  ) => Promise<void>;
  stop: () => Promise<void>;
  scanFile?: (imageFile: File, showImage?: boolean) => Promise<string>;
  clear?: () => Promise<void>;
};

type ScanQrClientProps = {
  isStaff: boolean;
};

export default function ScanQrClient({ isStaff }: ScanQrClientProps) {
  const router = useRouter();
  const [scanResult, setScanResult] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const scannerRef = useRef<QrScanner | null>(null);

  const routeByRole = useCallback((parsed: ReturnType<typeof parseQrPayload>) => {
    if (!isStaff) {
      if (parsed.bookId) {
        router.push(`/books/${encodeURIComponent(parsed.bookId)}`);
        return;
      }
      toast.error("Only book QR is allowed for student accounts.");
      return;
    }

    if (parsed.kind === "transaction" && parsed.transactionId) {
      router.push(`/transactions/return?transaction_id=${encodeURIComponent(parsed.transactionId)}`);
      return;
    }

    if (parsed.kind === "user" && parsed.userKey) {
      router.push(`/transactions/return?student_key=${encodeURIComponent(parsed.userKey)}`);
      return;
    }

    if (parsed.kind === "return" && parsed.studentKey) {
      router.push(`/transactions/return?student_key=${encodeURIComponent(parsed.studentKey)}`);
      return;
    }

    if (parsed.kind === "issue" && parsed.bookId) {
      const query = new URLSearchParams({ book_id: parsed.bookId });
      if (parsed.studentKey) {
        query.set("student_key", parsed.studentKey);
      }
      router.push(`/transactions/issue?${query.toString()}`);
      return;
    }

    if (parsed.bookId) {
      router.push(`/transactions/issue?book_id=${encodeURIComponent(parsed.bookId)}`);
      return;
    }

    toast.error("Unsupported QR payload.");
  }, [isStaff, router]);

  const handleProcessCode = useCallback((code: string) => {
    const normalized = code.trim();
    if (!normalized) return;

    setScanResult(normalized);
    toast.success("Code detected");

    const parsed = parseQrPayload(normalized);
    routeByRole(parsed);
  }, [routeByRole]);

  const handleImageUpload = useCallback(async (file: File | null) => {
    if (!file) return;

    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("reader") as unknown as QrScanner;
      const decoded = scanner.scanFile
        ? await scanner.scanFile(file, true)
        : "";

      if (!decoded) {
        toast.error("Could not read QR from selected image.");
        return;
      }

      await scanner.clear?.();
      handleProcessCode(decoded);
    } catch {
      toast.error("Could not read QR from selected image.");
    }
  }, [handleProcessCode]);

  useEffect(() => {
    let scanner: QrScanner | null = null;

    const initScanner = async () => {
      const secureHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
      const secureContext = window.isSecureContext || secureHost;
      const hasCameraApi = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

      if (!hasCameraApi || !secureContext) {
        setCameraMessage(
          !secureContext
            ? "Camera is blocked on non-HTTPS connection. Open this site with HTTPS to use live camera scan."
            : "Camera streaming not supported on this browser/device. Use QR image upload or manual entry.",
        );
        return;
      }

      const { Html5Qrcode } = await import("html5-qrcode");

      scanner = new Html5Qrcode("reader") as unknown as QrScanner;
      scannerRef.current = scanner;

      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
          },
          (decodedText: string) => {
            handleProcessCode(decodedText);
          },
          () => undefined,
        );
        setCameraMessage(null);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Camera not available.";
        console.warn("Camera warning:", message);
        setCameraMessage(`${message} Use QR image upload or manual entry below.`);
      }
    };

    void initScanner();

    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current.stop().catch(() => {});
        } catch {}
      }
    };
  }, [handleProcessCode]);

  return (
    <section>
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb">
          <li className="breadcrumb-item"><Link href="/transactions" className="text-decoration-none">Transactions</Link></li>
          <li className="breadcrumb-item active">Scan QR Code</li>
        </ol>
      </nav>

      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow">
            <div className="card-header text-white text-center py-3" style={{ backgroundColor: "#1a365d" }}>
              <h5 className="mb-0 fs-5"><i className="bi bi-qr-code-scan me-2"></i> Scan QR Code</h5>
            </div>
            <div className="card-body px-4 py-4">
              <p className="text-center text-muted mb-4" style={{ fontSize: "0.95rem" }}>
                {isStaff
                  ? "Scan a book QR, issue QR (book + student), or return QR (student) to open the right page"
                  : "Scan a book QR to open book details"}
              </p>

              <div className="mb-4" style={{ borderRadius: "0.5rem", overflow: "hidden", border: "1px solid #dee2e6" }}>
                <div id="reader" style={{ width: "100%", minHeight: "250px" }} />
              </div>

              {cameraMessage ? (
                <div className="alert alert-warning">
                  <i className="bi bi-camera-video-off me-2"></i>
                  {cameraMessage}
                </div>
              ) : null}

              <div className="text-center text-muted mb-3">- OR -</div>

              {scanResult ? (
                <div className="alert alert-success py-2 px-3">
                  <strong>Last Scan:</strong> {scanResult}
                </div>
              ) : null}

              <div className="input-group mb-4">
                <span className="input-group-text bg-white"><i className="bi bi-upc-scan"></i></span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter QR payload or Book ID manually"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleProcessCode(manualInput)}
                />
                <button
                  className="btn text-white"
                  type="button"
                  style={{ backgroundColor: "#1a365d" }}
                  onClick={() => handleProcessCode(manualInput)}
                >
                  <i className="bi bi-search me-1"></i> Search
                </button>
              </div>

              <div className="mb-4">
                <label className="form-label">Upload QR Image (mobile fallback)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-control"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handleImageUpload(file);
                    e.currentTarget.value = "";
                  }}
                />
              </div>

              <div className="alert py-3 px-3 mb-0" style={{ backgroundColor: "#e0f7fa", border: "1px solid #b2ebf2", color: "#006064", borderRadius: "0.5rem" }}>
                <h6 className="fw-bold mb-2"><i className="bi bi-info-circle me-2"></i>How to use:</h6>
                <ol className="mb-0 ps-3" style={{ fontSize: "0.9rem" }}>
                  <li className="mb-1">Allow camera access when prompted</li>
                  <li className="mb-1">Point camera at the QR code</li>
                  <li className="mb-1">The code will be automatically detected</li>
                  <li>{isStaff ? "Issue/return QR will open the right workflow" : "Book QR will open the book details page"}</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
