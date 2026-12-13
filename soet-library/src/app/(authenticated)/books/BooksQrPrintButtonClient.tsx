"use client";

import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/Toast";

type BooksQrPrintButtonClientProps = {
  formId: string;
};

export default function BooksQrPrintButtonClient({ formId }: BooksQrPrintButtonClientProps) {
  const router = useRouter();

  const handleClick = () => {
    const container = document.getElementById(formId);
    if (!container) return;

    const selected = Array.from(container.querySelectorAll<HTMLInputElement>("input[type='checkbox'][name='ids']:checked"))
      .map((input) => input.value)
      .filter(Boolean);

    if (selected.length === 0) {
      toast.error("Select at least one book to print.");
      return;
    }

    window.sessionStorage.setItem("qrPrintIds", JSON.stringify(selected));
    router.push("/books/qr-print");
  };

  return (
    <button className="btn btn-outline-dark btn-sm" type="button" onClick={handleClick}>
      <i className="bi bi-file-earmark-pdf me-1"></i> Print Selected QR PDF
    </button>
  );
}
