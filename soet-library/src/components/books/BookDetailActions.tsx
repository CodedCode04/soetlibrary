"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/components/ui/Toast";
import { supabase } from "@/lib/supabase/client";

type BookDetailActionsProps = {
  bookId: string;
};

export default function BookDetailActions({ bookId }: BookDetailActionsProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    const confirmed = window.confirm("Delete this book? This cannot be undone.");
    if (!confirmed) return;

    setIsDeleting(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/books/${bookId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Failed to delete book.");
      }

      toast.success("Book deleted successfully.");
      router.push("/books");
      router.refresh();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to delete book.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <Link href={`/books/${bookId}/edit`} className="btn btn-light btn-sm me-2">
        <i className="bi bi-pencil"></i> Edit
      </Link>
      <button
        type="button"
        className="btn btn-danger btn-sm"
        onClick={handleDelete}
        disabled={isDeleting}
      >
        <i className="bi bi-trash"></i> {isDeleting ? "Deleting..." : "Delete"}
      </button>
    </div>
  );
}
