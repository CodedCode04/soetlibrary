"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import QRCode from "qrcode";
import { supabase } from "@/lib/supabase/client";
import { toast } from "@/components/ui/Toast";
import { buildBookQrPayload } from "@/lib/qr/payload";
import PrintActions from "./PrintActions";

type BookRow = {
  id: string;
  title?: string | null;
  author?: string | null;
  total_copies?: number | null;
};

type LabelRow = {
  id: string;
  title: string;
  author: string;
  qr: string;
  copyIndex: number;
  totalCopies: number;
};

export default function QrPrintClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [labels, setLabels] = useState<LabelRow[]>([]);
  const [missingSelection, setMissingSelection] = useState(false);

  const ids = useMemo(() => {
    const urlIds = searchParams.getAll("ids").filter(Boolean);
    if (urlIds.length > 0) return urlIds;
    if (typeof window === "undefined") return [] as string[];

    const stored = window.sessionStorage.getItem("qrPrintIds");
    if (!stored) return [] as string[];

    try {
      const parsed = JSON.parse(stored) as string[];
      return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
    } catch {
      return [] as string[];
    }
  }, [searchParams]);

  useEffect(() => {
    const load = async () => {
      if (ids.length === 0) {
        setMissingSelection(true);
        setLoading(false);
        toast.error("Please select at least one book to print QR labels.");
        return;
      }

      setMissingSelection(false);

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        toast.error("Session expired. Please login again.");
        router.replace("/auth/login");
        return;
      }

      try {
        const response = await fetch("/api/books/qr-labels", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ ids }),
        });
        const payload = (await response.json()) as { books?: BookRow[]; error?: string };
        if (!response.ok) {
          throw new Error(payload.error || "Failed to load selected books.");
        }

        const books = payload.books ?? [];
        const allLabels: LabelRow[] = [];

        for (const book of books) {
          const total = Math.max(1, Number(book.total_copies ?? 1));
          for (let copyIndex = 1; copyIndex <= total; copyIndex += 1) {
            const qrPayload = buildBookQrPayload(book.id, book.title ?? undefined, copyIndex);
            const qr = await QRCode.toDataURL(qrPayload, {
              width: 220,
              margin: 2,
              color: { dark: "#000000", light: "#FFFFFF" },
            });

            allLabels.push({
              id: book.id,
              title: book.title ?? "Untitled",
              author: book.author ?? "Unknown",
              qr,
              copyIndex,
              totalCopies: total,
            });
          }
        }

        setLabels(allLabels);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load selected books.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [ids, router]);

  if (loading) {
    return (
      <section className="container py-3">
        <PrintActions />
        <div className="text-center py-5">Loading QR labels...</div>
      </section>
    );
  }

  if (missingSelection) {
    return (
      <section className="container py-3">
        <PrintActions />
        <div className="card shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-qr-code fs-1 text-muted" aria-hidden="true" />
            <h2 className="h5 mt-3">Select books to generate QR labels</h2>
            <p className="text-muted mb-4">Choose books from the catalog, then click Print Selected QR PDF.</p>
            <button type="button" className="btn btn-primary" onClick={() => router.push("/books")}>Back to Catalog</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="container py-3">
      <PrintActions />

      <h1 className="h4 mb-3">Book QR Labels</h1>
      <p className="text-muted mb-4">Selected labels: {labels.length}</p>

      <div className="row g-3 qr-labels-grid">
        {labels.map((label) => (
          <div className="col-4 col-sm-4 col-md-4 qr-label-col" key={`${label.id}-${label.copyIndex}`}>
            <div className="border rounded p-3 h-100 text-center">
              <Image src={label.qr} alt={`QR ${label.title}`} width={160} height={160} />
              <div className="mt-2">
                <div className="fw-semibold" style={{ fontSize: "0.95rem" }}>{label.title}</div>
                <div className="text-muted" style={{ fontSize: "0.85rem" }}>{label.author}</div>
                <div className="text-muted" style={{ fontSize: "0.75rem" }}>Copy {label.copyIndex} of {label.totalCopies}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }
          .container {
            max-width: 100% !important;
          }
          .qr-labels-grid {
            margin-left: -0.5rem;
            margin-right: -0.5rem;
          }
          .qr-label-col {
            width: 33.3333% !important;
            flex: 0 0 33.3333% !important;
            max-width: 33.3333% !important;
            padding-left: 0.5rem;
            padding-right: 0.5rem;
          }
        }
      `}</style>
    </section>
  );
}
