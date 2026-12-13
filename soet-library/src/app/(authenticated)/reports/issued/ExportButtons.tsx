"use client";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type ExportCell = string | number | boolean | null;
type ExportRow = ExportCell[];

type ExportButtonsProps = {
  csvHref: string;
  rows: ExportRow[];
  title: string;
};

export default function ExportButtons({ csvHref, rows, title }: ExportButtonsProps) {

  const handleExcel = () => {
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
    XLSX.writeFile(workbook, `${title.replace(/\s+/g, "_").toLowerCase()}.xlsx`);
  };

  const handlePDF = () => {
    const doc = new jsPDF();
    doc.text(title, 14, 15);
    
    autoTable(doc, {
      head: [rows[0]],
      body: rows.slice(1),
      startY: 20,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [26, 54, 93] },
    });

    doc.save(`${title.replace(/\s+/g, "_").toLowerCase()}.pdf`);
  };

  return (
    <div className="btn-group">
      <button type="button" className="btn btn-outline-primary dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
        <i className="bi bi-download me-2"></i> Export
      </button>
      <ul className="dropdown-menu dropdown-menu-end shadow">
        <li>
          <a href={csvHref} download={`${title.replace(/\s+/g, "_").toLowerCase()}.csv`} className="dropdown-item">
            <i className="bi bi-filetype-csv me-2 text-primary"></i> Export as CSV
          </a>
        </li>
        <li>
          <button onClick={handleExcel} className="dropdown-item">
            <i className="bi bi-file-earmark-excel me-2 text-success"></i> Export as Excel
          </button>
        </li>
        <li>
          <button onClick={handlePDF} className="dropdown-item">
            <i className="bi bi-file-earmark-pdf me-2 text-danger"></i> Export as PDF
          </button>
        </li>
      </ul>
    </div>
  );
}