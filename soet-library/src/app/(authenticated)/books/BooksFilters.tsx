"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type BooksFiltersProps = {
  initialQuery: string;
  initialCategory: string;
  initialStatus: string;
  categories: string[];
};

const STORAGE_KEY = "soet.books.filters";

export default function BooksFilters({ initialQuery, initialCategory, initialStatus, categories }: BooksFiltersProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [status, setStatus] = useState(initialStatus);

  const hasInitialParams = useMemo(
    () => Boolean(initialQuery || initialCategory || initialStatus),
    [initialQuery, initialCategory, initialStatus],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!hasInitialParams) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          const saved = JSON.parse(raw) as { query?: string; category?: string; status?: string };
          const nextQuery = saved.query ?? "";
          const nextCategory = saved.category ?? "";
          const nextStatus = saved.status ?? "";
          const timer = window.setTimeout(() => {
            setQuery(nextQuery);
            setCategory(nextCategory);
            setStatus(nextStatus);
          }, 0);
          return () => window.clearTimeout(timer);
        } catch {
          // Ignore invalid stored data.
        }
      }
    }
  }, [hasInitialParams]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload = JSON.stringify({ query, category, status });
    window.localStorage.setItem(STORAGE_KEY, payload);
  }, [query, category, status]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category.trim()) params.set("category", category.trim());
    if (status.trim()) params.set("status", status.trim());
    const next = params.toString() ? `/books?${params.toString()}` : "/books";
    router.push(next);
  };

  return (
    <form className="card shadow-sm p-3 mb-4" onSubmit={handleSubmit}>
      <div className="row g-2 align-items-center">
        <div className="col-lg-5 col-md-12">
          <div className="input-group">
            <span className="input-group-text"><i className="bi bi-search"></i></span>
            <input
              name="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="form-control"
              placeholder="Search by title, author, or ISBN"
            />
          </div>
        </div>
        <div className="col-lg-3 col-sm-6">
          <select name="category" value={category} onChange={(e) => setCategory(e.target.value)} className="form-select">
            <option value="">All Categories</option>
            {categories.map((item) => (
              <option value={item} key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="col-lg-2 col-sm-6">
          <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="form-select">
            <option value="">All Status</option>
            <option value="Available">Available</option>
            <option value="Issued">Issued</option>
          </select>
        </div>
        <div className="col-lg-2 col-12">
          <button
            className="btn w-100"
            type="submit"
            style={{ backgroundColor: "#1a365d", borderColor: "#1a365d", color: "#fff" }}
          >
            <i className="bi bi-search" aria-hidden="true"></i>
            <span className="visually-hidden">Search</span>
          </button>
        </div>
      </div>
    </form>
  );
}
