"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";

interface ProductSummary {
  id: string;
  name: string;
  isPublished: boolean;
  isActive: boolean;
}
interface WorkspaceFileOption {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}
interface ProductDocument {
  id: string;
  documentType: string;
  title: string;
  titleNe: string | null;
  locale: string;
  isPublic: boolean;
  sortOrder: number;
  file: WorkspaceFileOption;
}
interface Page<T> {
  items: T[];
  total: number;
}

const types = [
  ["DATASHEET", "Datasheet"],
  ["USER_MANUAL", "User manual"],
  ["PINOUT", "Pinout"],
  ["WIRING_DIAGRAM", "Wiring diagram"],
  ["FIRMWARE", "Firmware"],
  ["LIBRARY", "Library"],
  ["SAMPLE_CODE", "Sample code"],
  ["OTHER", "Other"],
] as const;

export function ProductDocumentsPanel({
  product,
  onClose,
}: {
  product: ProductSummary;
  onClose: () => void;
}) {
  const user = useSession();
  const client = useQueryClient();
  const canWrite = user.permissions.includes("products.write");
  const canManage = user.permissions.includes("products.manage");
  const canReadFiles = user.permissions.includes("files.read");
  const [fileId, setFileId] = useState("");
  const [documentType, setDocumentType] = useState<(typeof types)[number][0]>("DATASHEET");
  const [title, setTitle] = useState("");
  const [titleNe, setTitleNe] = useState("");

  const documents = useQuery({
    queryKey: ["product-documents", product.id],
    queryFn: () => apiFetch<ProductDocument[]>(`/products/${product.id}/documents`),
  });
  const files = useQuery({
    queryKey: ["workspace-files", "product-document-picker"],
    enabled: canReadFiles && canWrite,
    queryFn: () => apiFetch<Page<WorkspaceFileOption>>("/workspace/files?page=1&limit=100"),
  });

  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["product-documents", product.id] });
  };
  const attach = useMutation({
    mutationFn: () => apiFetch<ProductDocument>(`/products/${product.id}/documents`, {
      method: "POST",
      ...jsonBody({ fileId, documentType, title: title.trim(), titleNe: titleNe.trim() || undefined }),
    }),
    onSuccess: async () => {
      toast.success("Document attached as private");
      setFileId("");
      setTitle("");
      setTitleNe("");
      await refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const visibility = useMutation({
    mutationFn: ({ id, isPublic }: { id: string; isPublic: boolean }) =>
      apiFetch<ProductDocument>(`/products/${product.id}/documents/${id}`, {
        method: "PATCH",
        ...jsonBody({ isPublic }),
      }),
    onSuccess: async (_, variables) => {
      toast.success(variables.isPublic ? "Document marked public" : "Document made private");
      await refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="customer-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="customer-modal products-modal" role="dialog" aria-modal="true" aria-labelledby="product-documents-title">
        <header>
          <div><span className="customer-modal-icon"><FileText /></span><div><h2 id="product-documents-title">Product documents</h2><p>{product.name} · Datasheets, manuals, pinouts and firmware.</p></div></div>
          <button type="button" className="customer-modal-close" aria-label="Close" onClick={onClose}>×</button>
        </header>

        {canWrite && (
          <form className="customer-form-grid" onSubmit={(event) => { event.preventDefault(); attach.mutate(); }}>
            <label className="customer-address">Existing workspace file
              <select required value={fileId} onChange={(event) => {
                const id = event.target.value;
                setFileId(id);
                const selected = files.data?.items.find((file) => file.id === id);
                if (selected && !title) setTitle(selected.originalName.replace(/\.[^.]+$/, ""));
              }}>
                <option value="">Select a file you can access</option>
                {files.data?.items.map((file) => <option key={file.id} value={file.id}>{file.originalName} · {file.mimeType}</option>)}
              </select>
            </label>
            {!canReadFiles && <p className="customer-address">Your role needs files.read to select an existing workspace file.</p>}
            <label>Document type<select value={documentType} onChange={(event) => setDocumentType(event.target.value as typeof documentType)}>{types.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Title (English)<input required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
            <label>Title (Nepali)<input maxLength={180} value={titleNe} onChange={(event) => setTitleNe(event.target.value)} /></label>
            <div className="customer-address"><Button type="submit" disabled={!canReadFiles || !fileId || !title.trim() || attach.isPending}>{attach.isPending ? "Attaching…" : "Attach as private document"}</Button></div>
          </form>
        )}

        <QueryGate queries={[documents]} label="Product documents">
          <div className="customer-table-wrap">
            <table className="customer-table">
              <thead><tr><th>Document</th><th>File</th><th>Visibility</th><th>Action</th></tr></thead>
              <tbody>
                {documents.data?.length ? documents.data.map((document) => (
                  <tr key={document.id}>
                    <td><strong>{document.title}</strong><small>{document.titleNe || document.documentType}</small></td>
                    <td><strong>{document.file.originalName}</strong><small>{document.file.mimeType}</small></td>
                    <td><span className={`customer-status ${document.isPublic ? "customer-status-active" : "customer-status-inactive"}`}>{document.isPublic ? "Public" : "Private"}</span></td>
                    <td>{canManage && <Button type="button" variant="quiet" disabled={visibility.isPending} onClick={() => visibility.mutate({ id: document.id, isPublic: !document.isPublic })}>{document.isPublic ? "Make private" : "Make public"}</Button>}</td>
                  </tr>
                )) : <tr><td colSpan={4}>No product documents attached yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </QueryGate>
        <p className="customer-address">Documents remain private until explicitly made public. Public downloads are available only while this product is active and published. Do not publish internal or unlicensed material.</p>
        <footer><Button type="button" variant="secondary" onClick={onClose}>Close</Button></footer>
      </section>
    </div>
  );
}
