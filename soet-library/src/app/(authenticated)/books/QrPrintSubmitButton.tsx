"use client";

import { MouseEvent } from "react";
import { toast } from "@/components/ui/Toast";

type QrPrintSubmitButtonProps = {
  formId: string;
  className?: string;
};

export default function QrPrintSubmitButton({ formId, className }: QrPrintSubmitButtonProps) {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const form = document.getElementById(formId);
    if (!form) return;

    const selected = Array.from(
      form.querySelectorAll<HTMLInputElement>("input[type='checkbox'][name='ids']:checked"),
    ).map((input) => input.value);

    if (selected.length === 0) {
      event.preventDefault();
      toast.error("Please select at least one book to print QR labels.");
      return;
    }

    event.preventDefault();
    window.sessionStorage.setItem("qrPrintIds", JSON.stringify(selected));
    window.location.href = "/books/qr-print";
  };

  return (
    <button type="submit" className={className} onClick={handleClick}>
      <i className="bi bi-file-earmark-pdf me-1" /> Print Selected QR PDF
    </button>
  );
}
