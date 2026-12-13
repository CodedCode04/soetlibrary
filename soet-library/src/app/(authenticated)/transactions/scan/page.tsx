"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "@/components/ui/Toast";
import { resolveQrScanTarget } from "@/lib/qr/navigation";

type QrScanner = {
  start: (
    cameraConfig: { facingMode: string } | { deviceId: { exact: string } },
    config: { fps: number; qrbox: { width: number; height: number } },
    onSuccess: (decodedText: string) => void,
    onFailure: (errorMessage: string) => void,
  ) => Promise<unknown>;
  stop: () => Promise<unknown>;
  clear: () => Promise<unknown>;
};

type Html5QrClass = {
  new (elementId: string): QrScanner;
  getCameras: () => Promise<Array<{ id: string; label: string }>>;
};

export default function ScanQrPage() {
  const router = useRouter();
  const [scanResult, setScanResult] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [cameraError, setCameraError] = useState<string>("");
  const scannerRef = useRef<QrScanner | null>(null);
  const scannerLockedRef = useRef(false);

  const stopScanner = useCallback(async () => {
    if (!scannerRef.current) return;

    try {
      await scannerRef.current.stop();
    } catch {
      // Scanner may already be stopped.
    }

    try {
      await scannerRef.current.clear();
    } catch {
      // Ignore cleanup failures when scanner is already disposed.
    }
  }, []);

  const handleProcessCode = useCallback((code: string) => {
    const normalized = code.trim();
    if (!normalized) return;

    const resolution = resolveQrScanTarget(normalized);
    toast.success(resolution.message);
    router.push(resolution.targetPath);
  }, [router]);

  useEffect(() => {
    let scanner: QrScanner | null = null;
    let mounted = true;

    const initScanner = async () => {
      const { Html5Qrcode } = (await import("html5-qrcode") as unknown as { Html5Qrcode: Html5QrClass });

      if (!mounted) return;
      scanner = new Html5Qrcode("reader");
      scannerRef.current = scanner;

      try {
        const onSuccess = (decodedText: string) => {
          if (scannerLockedRef.current) return;
          scannerLockedRef.current = true;
          void stopScanner();
          setScanResult(decodedText);
          handleProcessCode(decodedText);
        };

        const config = {
          fps: 12,
          qrbox: { width: 260, height: 260 },
        };

        const cameras = await Html5Qrcode.getCameras().catch(() => [] as Array<{ id: string; label: string }>);
        const preferredCamera = cameras.find((cam) => /back|rear|environment/i.test(cam.label)) ?? cameras[0];

        if (preferredCamera?.id) {
          await scanner.start(
            { deviceId: { exact: preferredCamera.id } },
            config,
            onSuccess,
            () => undefined,
          );
        } else {
          await scanner.start(
            { facingMode: "environment" },
            config,
            onSuccess,
            () => undefined,
          );
        }

        setCameraError("");
      } catch (err: unknown) {
        console.error("Camera error:", err);
        const secureContextHint =
          typeof window !== "undefined" && !window.isSecureContext
            ? " On network IP, open the site over HTTPS or use localhost."
            : "";
        if (mounted) {
          setCameraError("Camera not available. Please use manual entry below." + secureContextHint);
        }
      }
    };

    void initScanner();

    return () => {
      mounted = false;
      void stopScanner();
    };
  }, [handleProcessCode, stopScanner]);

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
                Scan a book QR, issue QR (book + student), or return QR<br/>(student) to open the right page
              </p>

              {/* QR Scanner Container */}
              <div className="mb-4" style={{ borderRadius: "0.5rem", overflow: "hidden", border: "1px solid #dee2e6" }}>
                <div id="reader" style={{ width: "100%", minHeight: "250px" }} />
              </div>

              {cameraError ? (
                <div className="alert alert-warning py-2 px-3">
                  <i className="bi bi-camera-video-off me-2"></i>
                  {cameraError}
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
                  onKeyDown={(e) => {
                    if (e.key !== "Enter") return;
                    scannerLockedRef.current = true;
                    void stopScanner();
                    handleProcessCode(manualInput);
                  }}
                />
                <button 
                  className="btn text-white" 
                  type="button" 
                  style={{ backgroundColor: "#1a365d" }}
                  onClick={() => {
                    scannerLockedRef.current = true;
                    void stopScanner();
                    handleProcessCode(manualInput);
                  }}
                >
                  <i className="bi bi-search me-1"></i> Search
                </button>
              </div>

              <div className="alert py-3 px-3 mb-0" style={{ backgroundColor: "#e0f7fa", border: "1px solid #b2ebf2", color: "#006064", borderRadius: "0.5rem" }}>
                <h6 className="fw-bold mb-2"><i className="bi bi-info-circle me-2"></i>How to use:</h6>
                <ol className="mb-0 ps-3" style={{ fontSize: "0.9rem" }}>
                  <li className="mb-1">Allow camera access when prompted</li>
                  <li className="mb-1">Point camera at the QR code</li>
                  <li className="mb-1">The code will be automatically detected</li>
                  <li>Issue/return QR will open the right workflow</li>
                </ol>
              </div>

            </div>
          </div>
        </div>
      </div>
    </section>
  );
}





