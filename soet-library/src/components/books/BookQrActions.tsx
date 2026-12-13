"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { toast } from "@/components/ui/Toast";

type BookQrActionsProps = {
  qrSrc: string;
  qrPayload: string;
  downloadName: string;
  bookPath?: string;
  bookTitle?: string;
};

export default function BookQrActions({ qrSrc, qrPayload, downloadName, bookPath, bookTitle }: BookQrActionsProps) {
  const [isShareOpen, setIsShareOpen] = useState(false);

  const shareTitle = useMemo(() => {
    const cleanTitle = (bookTitle ?? "").trim();
    return cleanTitle || "SOET Library Book";
  }, [bookTitle]);

  const getShareLink = () => {
    if (typeof window === "undefined") {
      return bookPath ?? qrPayload;
    }
    return bookPath ? `${window.location.origin}${bookPath}` : qrPayload;
  };

  const downloadQr = () => {
    const link = document.createElement("a");
    link.href = qrSrc;
    link.download = downloadName;
    link.click();
  };

  const shareQr = async () => {
    const link = getShareLink();
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: `Check this book: ${shareTitle}`,
          url: link,
        });
        return;
      } catch {
        // Fall back to clipboard.
      }
    }

    try {
      await navigator.clipboard.writeText(link);
      toast.success("Book link copied to clipboard.");
    } catch {
      toast.error("Unable to share QR right now.");
    }
  };

  const shareViaWhatsApp = () => {
    const link = getShareLink();
    const text = encodeURIComponent(`Check this book: ${shareTitle}\n${link}`);
    window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const copyBookLink = async () => {
    const link = getShareLink();
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Book link copied.");
    } catch {
      toast.error("Unable to copy book link.");
    }
  };

  return (
    <>
      <div className="d-grid gap-2">
        <button className="btn btn-outline-primary" type="button" onClick={downloadQr}>
          <i className="bi bi-download me-2"></i>Download QR Code
        </button>
        <button className="btn btn-outline-secondary" type="button" onClick={() => setIsShareOpen(true)}>
          <i className="bi bi-share me-2"></i>Share Book Link
        </button>
      </div>

      {isShareOpen ? (
        <>
          <div className="modal fade show d-block" tabIndex={-1} role="dialog" aria-modal="true" aria-label="Share Book QR">
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title"><i className="bi bi-share me-2"></i>Share Book QR</h5>
                  <button type="button" className="btn-close" aria-label="Close" onClick={() => setIsShareOpen(false)}></button>
                </div>
                <div className="modal-body text-center">
                  <Image
                    src={qrSrc}
                    alt="Share Book QR"
                    width={180}
                    height={180}
                    className="img-fluid mb-3"
                  />
                  <h5 className="mb-2">{shareTitle}</h5>
                  <p className="text-muted mb-3">Share the book QR or send the book link.</p>
                  <div className="d-grid gap-2">
                    <button className="btn btn-primary" type="button" onClick={shareQr}>
                      <i className="bi bi-share me-2"></i>Share
                    </button>
                    <button className="btn btn-outline-success" type="button" onClick={shareViaWhatsApp}>
                      <i className="bi bi-whatsapp me-2"></i>Share via WhatsApp
                    </button>
                    <button className="btn btn-outline-secondary" type="button" onClick={copyBookLink}>
                      <i className="bi bi-link-45deg me-2"></i>Copy Book Link
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show" onClick={() => setIsShareOpen(false)}></div>
        </>
      ) : null}
    </>
  );
}
