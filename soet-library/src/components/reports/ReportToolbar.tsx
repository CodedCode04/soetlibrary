"use client";

import { useMemo } from "react";

type ReportToolbarProps = {
  filename: string;
  csvContent: string;
  showDateFilters?: boolean;
  defaultFrom?: string;
  defaultTo?: string;
};

export default function ReportToolbar({
  filename,
  csvContent,
  showDateFilters = false,
  defaultFrom,
  defaultTo,
}: ReportToolbarProps) {
  const href = useMemo(() => {
    return `data:text/csv;charset=utf-8,${encodeURIComponent(csvContent)}`;
  }, [csvContent]);

  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 no-print">
      {showDateFilters ? (
        <form className="d-flex flex-wrap gap-2 align-items-center" method="get">
          <input name="from" type="date" className="form-control" defaultValue={defaultFrom} style={{ width: 170 }} />
          <input name="to" type="date" className="form-control" defaultValue={defaultTo} style={{ width: 170 }} />
          <button type="submit" className="btn btn-outline-primary px-4">Apply</button>
        </form>
      ) : <div />}

      <div className="d-flex gap-2">
        <button type="button" className="btn btn-outline-secondary" onClick={() => window.print()}>
          <i className="bi bi-printer me-2" aria-hidden="true" />
          Print
        </button>
        <a className="btn btn-outline-primary" href={href} download={filename}>
          <i className="bi bi-download me-2" aria-hidden="true" />
          Export
        </a>
      </div>
    </div>
  );
}
