"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useCallback, useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import type { WorkAttachment, WorkspaceFile } from "@/lib/types";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function TaskMediaManager({
  taskId,
  attachments,
  canManage = true,
}: {
  taskId: string;
  attachments: WorkAttachment[];
  canManage?: boolean;
}) {
  const client = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [activeImageModal, setActiveImageModal] = useState<string | null>(null);
  const [activePdfModal, setActivePdfModal] = useState<{ id: string; name: string } | null>(null);

  const refresh = useCallback(async () => {
    await client.invalidateQueries({ queryKey: ["work"] });
  }, [client]);

  // Unlink file mutation
  const unlink = useMutation({
    mutationFn: (fileId: string) =>
      apiFetch(`/work/tasks/${taskId}/attachments/${fileId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await refresh();
      toast.success("Attachment removed");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const uploadAndLink = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(`Uploading ${file.name}…`);
    try {
      const formData = new FormData();
      formData.append("file", file);

      // Upload to workspace files with COMPANY scope
      const uploadRes = await fetch("/api/v1/workspace/files?scope=COMPANY", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!uploadRes.ok) {
        const errJson = await uploadRes.json().catch(() => ({}));
        throw new Error(errJson.message || `Upload failed (${uploadRes.status})`);
      }

      const uploaded: WorkspaceFile = await uploadRes.json();

      // Immediately link to this task
      await apiFetch(`/work/tasks/${taskId}/attachments`, {
        method: "POST",
        ...jsonBody({ fileId: uploaded.id }),
      });

      toast.success(`Attached ${file.name}`);
      await refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    void Promise.all(files.map((f) => uploadAndLink(f)));
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  // Group attachments
  const images = attachments.filter(({ file }) =>
    file.mimeType.startsWith("image/") ||
    /\.(png|jpe?g|webp|gif|svg)$/i.test(file.originalName)
  );

  const pdfs = attachments.filter(({ file }) =>
    file.mimeType === "application/pdf" || /\.pdf$/i.test(file.originalName)
  );

  const others = attachments.filter(
    ({ file }) => !images.includes({ file }) && !pdfs.includes({ file })
  );

  return (
    <section className="task-media-section">
      <header className="task-media-header">
        <div>
          <h3>Images, PDFs &amp; Documents</h3>
          <p>
            {attachments.length === 0
              ? "No files attached yet. Drag & drop blueprints, field photos, or technical PDFs."
              : `${attachments.length} attachment${attachments.length === 1 ? "" : "s"} linked`}
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            className="btn-media-upload"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading ? (
              <>
                <Loader2 className="animate-spin" size={15} /> Uploading…
              </>
            ) : (
              <>
                <UploadCloud size={15} /> Add File / PDF
              </>
            )}
          </button>
        )}
      </header>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.zip"
        style={{ display: "none" }}
        onChange={(e) => handleFiles(e.target.files)}
      />

      {/* Relaxed Drag & Drop Upload Zone */}
      {canManage && (
        <div
          className={`task-dropzone ${isDragging ? "is-dragging" : ""}`}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="dropzone-content">
            <div className="dropzone-icon">
              {isUploading ? (
                <Loader2 className="animate-spin" size={26} />
              ) : (
                <UploadCloud size={26} />
              )}
            </div>
            <div>
              <strong>
                {uploadProgress ||
                  (isDragging
                    ? "Release to upload images or PDFs"
                    : "Drag & drop photos or technical PDFs here")}
              </strong>
              <small>Click to browse from your device • PNG, JPG, PDF, SVG up to 25MB</small>
            </div>
          </div>
        </div>
      )}

      {/* Images Gallery */}
      {images.length > 0 && (
        <div className="media-group">
          <h4>
            <ImageIcon size={15} /> Image Attachments ({images.length})
          </h4>
          <div className="media-image-grid">
            {images.map(({ file }) => {
              const fileUrl = `/api/v1/workspace/files/${file.id}/download`;
              return (
                <div className="media-image-card" key={file.id}>
                  <div
                    className="media-image-thumb"
                    onClick={() => setActiveImageModal(fileUrl)}
                    title={`Click to preview ${file.originalName}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fileUrl} alt={file.originalName} loading="lazy" />
                    <div className="media-overlay">
                      <Eye size={20} />
                      <span>Preview</span>
                    </div>
                  </div>
                  <div className="media-card-meta">
                    <span className="media-card-name" title={file.originalName}>
                      {file.originalName}
                    </span>
                    <small>{formatBytes(file.sizeBytes)}</small>
                  </div>
                  <div className="media-card-actions">
                    <a
                      href={fileUrl}
                      download={file.originalName}
                      className="btn-media-action"
                      title="Download image"
                    >
                      <Download size={14} />
                    </a>
                    {canManage && (
                      <button
                        type="button"
                        className="btn-media-action is-danger"
                        title="Remove attachment"
                        onClick={() => unlink.mutate(file.id)}
                        disabled={unlink.isPending}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PDF Documents Section */}
      {pdfs.length > 0 && (
        <div className="media-group">
          <h4>
            <FileText size={15} /> PDF Documents &amp; Reports ({pdfs.length})
          </h4>
          <div className="media-pdf-grid">
            {pdfs.map(({ file }) => {
              const fileUrl = `/api/v1/workspace/files/${file.id}/download`;
              return (
                <div className="media-pdf-card" key={file.id}>
                  <div className="pdf-badge">
                    <span>PDF</span>
                  </div>
                  <div className="pdf-info">
                    <strong className="pdf-title" title={file.originalName}>
                      {file.originalName}
                    </strong>
                    <div className="pdf-meta">
                      <span>{formatBytes(file.sizeBytes)}</span>
                      <span>•</span>
                      <span>Document</span>
                    </div>
                  </div>
                  <div className="pdf-actions">
                    <button
                      type="button"
                      className="btn-pdf-view"
                      onClick={() =>
                        setActivePdfModal({ id: file.id, name: file.originalName })
                      }
                      title="Open in document viewer"
                    >
                      <Eye size={14} /> View
                    </button>
                    <a
                      href={fileUrl}
                      download={file.originalName}
                      className="btn-pdf-download"
                      title="Download PDF"
                    >
                      <Download size={14} />
                    </a>
                    {canManage && (
                      <button
                        type="button"
                        className="btn-pdf-delete"
                        title="Remove file"
                        onClick={() => unlink.mutate(file.id)}
                        disabled={unlink.isPending}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Other File Attachments */}
      {others.length > 0 && (
        <div className="media-group">
          <h4>
            <Paperclip size={15} /> Other Files ({others.length})
          </h4>
          <div className="media-pdf-grid">
            {others.map(({ file }) => {
              const fileUrl = `/api/v1/workspace/files/${file.id}/download`;
              return (
                <div className="media-pdf-card" key={file.id}>
                  <div className="pdf-badge" style={{ background: "#0284c7" }}>
                    <span>FILE</span>
                  </div>
                  <div className="pdf-info">
                    <strong className="pdf-title">{file.originalName}</strong>
                    <div className="pdf-meta">
                      <span>{formatBytes(file.sizeBytes)}</span>
                      <span>•</span>
                      <span>{file.mimeType}</span>
                    </div>
                  </div>
                  <div className="pdf-actions">
                    <a href={fileUrl} download={file.originalName} className="btn-pdf-download">
                      <Download size={14} /> Download
                    </a>
                    {canManage && (
                      <button
                        type="button"
                        className="btn-pdf-delete"
                        onClick={() => unlink.mutate(file.id)}
                        disabled={unlink.isPending}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Image Preview Lightbox Modal */}
      {activeImageModal && (
        <div className="media-modal-backdrop" onClick={() => setActiveImageModal(null)}>
          <div className="media-modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="media-modal-close"
              onClick={() => setActiveImageModal(null)}
              aria-label="Close image preview"
            >
              <X size={20} />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={activeImageModal} alt="Preview" className="media-modal-img" />
            <div className="media-modal-footer">
              <a href={activeImageModal} target="_blank" rel="noreferrer" className="btn-modal-action">
                <ExternalLink size={14} /> Open Full Size
              </a>
              <a href={activeImageModal} download className="btn-modal-action is-primary">
                <Download size={14} /> Download Image
              </a>
            </div>
          </div>
        </div>
      )}

      {/* PDF Viewer Modal */}
      {activePdfModal && (
        <div className="media-modal-backdrop" onClick={() => setActivePdfModal(null)}>
          <div className="media-modal-pdf-container" onClick={(e) => e.stopPropagation()}>
            <header className="media-modal-header">
              <div className="media-modal-title">
                <FileText size={18} />
                <span>{activePdfModal.name}</span>
              </div>
              <div className="media-modal-header-actions">
                <a
                  href={`/api/v1/workspace/files/${activePdfModal.id}/download`}
                  download={activePdfModal.name}
                  className="btn-modal-action"
                >
                  <Download size={14} /> Download
                </a>
                <a
                  href={`/api/v1/workspace/files/${activePdfModal.id}/download`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-modal-action"
                >
                  <ExternalLink size={14} /> Open Tab
                </a>
                <button
                  type="button"
                  className="media-modal-close-btn"
                  onClick={() => setActivePdfModal(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </header>
            <iframe
              src={`/api/v1/workspace/files/${activePdfModal.id}/download`}
              title={activePdfModal.name}
              className="media-modal-pdf-iframe"
            />
          </div>
        </div>
      )}
    </section>
  );
}
