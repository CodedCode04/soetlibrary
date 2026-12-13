"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resolveQrScanTarget } from "@/lib/qr/navigation";

const samplePayloads = {
  issue: "BookID:11111111-1111-4111-8111-111111111111;StudentID:22222222-2222-4222-8222-222222222222",
  return: "StudentID:22222222-2222-4222-8222-222222222222;UserID:22222222-2222-4222-8222-222222222222",
  transaction: "RETURN:33333333-3333-4333-8333-333333333333",
  book: "BookID:44444444-4444-4444-8444-444444444444,Title:Signals and Systems",
  user: "USER:55555555-5555-4555-8555-555555555555",
  unknown: "custom-book-reference-77",
};

export default function QrTestPage() {
  const router = useRouter();
  const [input, setInput] = useState(samplePayloads.issue);
  const resolution = useMemo(() => resolveQrScanTarget(input), [input]);

  return (
    <section className="row justify-content-center">
      <div className="col-lg-8">
        <div className="card shadow-sm border-0">
          <div className="card-header bg-dark text-white py-3">
            <h4 className="mb-0">QR Route Test Panel</h4>
          </div>
          <div className="card-body p-4">
            <p className="text-muted mb-3">
              Use this page to verify how any QR payload resolves before scanning on camera.
            </p>

            <label htmlFor="qrInput" className="form-label fw-semibold">QR Payload</label>
            <textarea
              id="qrInput"
              className="form-control"
              rows={4}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              data-testid="qr-input"
            />

            <div className="d-flex flex-wrap gap-2 mt-3">
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setInput(samplePayloads.issue)} data-testid="sample-issue">Issue</button>
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setInput(samplePayloads.return)} data-testid="sample-return">Return</button>
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setInput(samplePayloads.transaction)} data-testid="sample-transaction">Transaction</button>
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setInput(samplePayloads.book)} data-testid="sample-book">Book</button>
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setInput(samplePayloads.user)} data-testid="sample-user">User</button>
              <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setInput(samplePayloads.unknown)} data-testid="sample-unknown">Unknown</button>
            </div>

            <div className="alert alert-light border mt-4 mb-3" role="status">
              <div><strong>Detected kind:</strong> <span data-testid="detected-kind">{resolution.detectedKind}</span></div>
              <div className="mt-2"><strong>Target:</strong> <span data-testid="target-path">{resolution.targetPath}</span></div>
              <div className="mt-2 text-muted" data-testid="resolution-message">{resolution.message}</div>
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-dark"
                onClick={() => router.push(resolution.targetPath)}
                data-testid="open-target"
              >
                Open Target
              </button>
              <Link href={resolution.targetPath} className="btn btn-outline-dark" data-testid="open-target-link">
                Open in New Navigation
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}