import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer mt-auto py-4 text-white">
      <div className="container text-center">
        <div className="fw-bold fs-5 mb-1">School of Engineering and Technology (SoET)</div>
        <div className="small text-white-50 mb-3">Samrat Vikramaditya Vishwavidyalaya (Vikram University), Ujjain (M.P.) © {new Date().getFullYear()}</div>
        <div className="mt-3 d-flex flex-wrap justify-content-center gap-3 gap-md-4 small">
          <Link href="/privacy" className="text-white-50 text-decoration-none footer-link">
            <i className="bi bi-shield-check me-1"></i>Privacy Policy
          </Link>
          <Link href="/terms" className="text-white-50 text-decoration-none footer-link">
            <i className="bi bi-file-text me-1"></i>Terms of Service
          </Link>
          <Link href="/about" className="text-white-50 text-decoration-none footer-link">
            <i className="bi bi-info-circle me-1"></i>About
          </Link>
          <a
            href="https://vikramuniv.ac.in/"
            className="text-white-50 text-decoration-none footer-link"
            target="_blank"
            rel="noreferrer"
          >
            <i className="bi bi-globe me-1"></i>University Website
          </a>
          <a
            href="https://perfectnotes.org"
            className="text-white-50 text-decoration-none footer-link"
            target="_blank"
            rel="noopener noreferrer"
            title="PerfectNotes - Free CS & Engineering Notes"
          >
            <i className="bi bi-journal-bookmark-fill me-1"></i>Student Notes
          </a>
        </div>
      </div>
    </footer>
  );
}
