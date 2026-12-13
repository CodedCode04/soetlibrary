"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";

interface ImageUploadZoneProps {
  label: string;
  onFileSelect: (file: File) => void;
  preview?: string;
  isLoading?: boolean;
  error?: string;
  success?: boolean;
}

export default function ImageUploadZone({
  label,
  onFileSelect,
  preview,
  isLoading = false,
  error,
  success = false,
}: ImageUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): boolean => {
    if (file.size > 10 * 1024 * 1024) {
      alert(`File too large! Max 10MB. Your file: ${(file.size / 1024 / 1024).toFixed(1)}MB`);
      return false;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      alert("Invalid file type. Use JPEG, PNG, or WebP");
      return false;
    }

    return true;
  };

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      const files = e.dataTransfer.files;
      if (files.length > 0) {
        const file = files[0];
        if (validateFile(file)) {
          onFileSelect(file);
        }
      }
    },
    [onFileSelect],
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (validateFile(file)) {
          onFileSelect(file);
        }
      }
    },
    [onFileSelect],
  );

  return (
    <div className="mb-3">
      <label className="form-label">
        <i className="bi bi-image me-1"></i>
        {label}
      </label>

      <div
        className={`image-upload-stage ${isDragging ? "drag-over" : ""}`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          border: "2px dashed #ced4da",
          borderRadius: "0.375rem",
          padding: "1rem",
          textAlign: "center",
          cursor: "pointer",
          transition: "border-color 0.15s ease-in-out, background-color 0.15s ease-in-out",
          position: "relative",
          overflow: "hidden",
          height: "250px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: isDragging ? "rgba(13, 110, 253, 0.1)" : "transparent",
          borderColor: isDragging ? "#0d6efd" : "#ced4da",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          className="form-control"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChange}
          style={{ display: "none" }}
          disabled={isLoading}
        />

        <div
          onClick={() => !isLoading && inputRef.current?.click()}
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: isLoading ? "not-allowed" : "pointer",
          }}
        >
          {isLoading ? (
            <div className="text-center">
              <div className="spinner-border spinner-border-sm text-primary mb-2" role="status">
                <span className="visually-hidden">Uploading...</span>
              </div>
              <div className="text-muted">Uploading image...</div>
            </div>
          ) : error ? (
            <div className="text-center text-danger">
              <i className="bi bi-exclamation-circle" style={{ fontSize: "2.5rem", marginBottom: "0.5rem", display: "block" }}></i>
              <span style={{ fontWeight: 500 }}>Upload Failed</span>
              <small style={{ display: "block", marginTop: "0.25rem" }}>{error}</small>
            </div>
          ) : success && preview ? (
            <div style={{ position: "relative", width: "100%", height: "100%" }}>
              <Image
                src={preview}
                alt="Preview"
                fill
                className="rounded"
                style={{ objectFit: "contain" }}
              />
            </div>
          ) : preview ? (
            <div style={{ position: "relative", width: "100%", height: "100%" }}>
              <Image
                src={preview}
                alt="Preview"
                fill
                className="rounded"
                style={{ objectFit: "contain" }}
              />
            </div>
          ) : (
            <div className="text-center" style={{ color: "#6c757d" }}>
              <i className="bi bi-cloud-arrow-up" style={{ fontSize: "2.5rem", marginBottom: "0.5rem", display: "block" }}></i>
              <span style={{ fontWeight: 500 }}>Click to select or drag & drop</span>
              <small style={{ display: "block", marginTop: "0.25rem" }}>JPG, PNG, WebP (Max 10MB)</small>
            </div>
          )}
        </div>
      </div>

      {success && (
        <div className="mt-2">
          <div className="alert alert-success d-flex align-items-center gap-2 mb-0">
            <i className="bi bi-check-circle"></i>
            <div>
              <strong>Image uploaded successfully!</strong>
              {preview && (
                <small className="d-block text-success">
                  <a href={preview} target="_blank" rel="noopener noreferrer">
                    View uploaded image
                  </a>
                </small>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
