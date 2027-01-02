import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileUp,
  History,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import {
  JpM1DocumentDto,
  JpM1ElementNodeDto,
  JpM1TreeResponse,
  M1DocumentStatus,
  ProjectSummaryDto,
} from '../types/auth';

interface JpModule1ViewProps {
  project: ProjectSummaryDto;
  onBack: () => void;
}

const STATUS_BADGE: Record<M1DocumentStatus, { bg: string; color: string; label: string }> = {
  NOT_STARTED: { bg: '#f1f5f9', color: '#475569', label: 'Not Started' },
  UPLOADED: { bg: '#dcfce7', color: '#166534', label: 'Uploaded' },
  UPDATED: { bg: '#dbeafe', color: '#1e40af', label: 'Updated' },
  VALIDATION_REQUIRED: { bg: '#fef3c7', color: '#92400e', label: 'Validation Required' },
  VALIDATED: { bg: '#d1fae5', color: '#065f46', label: 'Validated' },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileTypeLabel(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.substring(idx + 1).toUpperCase() : 'FILE';
}

export function JpModule1View({ project, onBack }: JpModule1ViewProps) {
  const [tree, setTree] = useState<JpM1TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['m1-jp', 'm1-1-toc', 'm1-13-other', 'm1-13-4-1-pmda']));
  const [openLeafIds, setOpenLeafIds] = useState<Set<string>>(new Set());
  const [dragOverLeafId, setDragOverLeafId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ elementId: string; total: number } | null>(null);

  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingUploadElement, setPendingUploadElement] = useState<string | null>(null);

  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReplaceDocId, setPendingReplaceDocId] = useState<string | null>(null);

  const [versionsModal, setVersionsModal] = useState<{ filename: string; versions: JpM1DocumentDto[] } | null>(null);

  const loadTree = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getJpM1Tree(project.id);
      setTree(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Japan Module 1 hierarchy');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTree();
  }, [project.id]);

  const { childrenMap, statsMap } = useMemo(() => {
    const cMap = new Map<string, JpM1ElementNodeDto[]>();
    const sMap = new Map<string, { total: number; completed: number }>();
    if (!tree) return { childrenMap: cMap, statsMap: sMap };

    for (const el of tree.elements) {
      const parent = el.parentElementId || '__ROOT__';
      const arr = cMap.get(parent) || [];
      arr.push(el);
      cMap.set(parent, arr);
    }

    const computeStats = (elementId: string): { total: number; completed: number } => {
      if (sMap.has(elementId)) return sMap.get(elementId)!;
      const children = cMap.get(elementId) || [];
      let total = 0;
      let completed = 0;
      for (const ch of children) {
        if (ch.leavesType === 'NO') {
          const sub = computeStats(ch.ectdElementId);
          total += sub.total;
          completed += sub.completed;
        } else {
          total += 1;
          if (ch.documentCount > 0) completed += 1;
        }
      }
      const res = { total, completed };
      sMap.set(elementId, res);
      return res;
    };

    for (const el of tree.elements) {
      if (el.leavesType === 'NO') computeStats(el.ectdElementId);
    }
    return { childrenMap: cMap, statsMap: sMap };
  }, [tree]);

  const visibleIds = useMemo(() => {
    if (!tree) return new Set<string>();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return new Set(tree.elements.map((e) => e.ectdElementId));

    const byId = new Map(tree.elements.map((e) => [e.ectdElementId, e]));
    const matched = new Set<string>();
    for (const el of tree.elements) {
      if (
        el.ectdElementId.toLowerCase().includes(q) ||
        el.displayLabel.toLowerCase().includes(q) ||
        el.sectionNumber.toLowerCase().includes(q)
      ) {
        let curr: JpM1ElementNodeDto | undefined = el;
        while (curr) {
          matched.add(curr.ectdElementId);
          curr = curr.parentElementId ? byId.get(curr.parentElementId) : undefined;
        }
      }
    }
    return matched;
  }, [tree, searchQuery]);

  const handleUploadFiles = async (elementId: string, files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    try {
      setError('');
      setSuccessMsg('');
      setUploadProgress({ elementId, total: list.length });
      const uploaded = await api.uploadJpM1Files(project.id, elementId, list);
      setSuccessMsg(`Uploaded ${uploaded.length} file(s) to ${elementId}.`);
      setOpenLeafIds((prev) => new Set(prev).add(elementId));
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Japan Module 1 upload failed');
    } finally {
      setUploadProgress(null);
    }
  };

  const handleReplaceFile = async (documentId: string, file: File) => {
    try {
      setError('');
      setSuccessMsg('');
      const updated = await api.replaceJpM1Document(project.id, documentId, file);
      setSuccessMsg(`Replaced with v${updated.documentVersion}: ${updated.originalFilename}`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to replace document');
    }
  };

  const handlePreviewOrDownload = async (doc: JpM1DocumentDto, inline: boolean) => {
    try {
      setError('');
      const blob = await api.downloadJpM1DocumentBlob(project.id, doc.documentId, inline);
      const url = URL.createObjectURL(blob);
      if (inline) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.originalFilename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve document');
    }
  };

  const handleDeleteDoc = async (doc: JpM1DocumentDto) => {
    if (!window.confirm(`Delete "${doc.originalFilename}" from ${doc.ectdElementId}?`)) return;
    try {
      setError('');
      setSuccessMsg('');
      await api.deleteJpM1Document(project.id, doc.documentId);
      setSuccessMsg(`Deleted ${doc.originalFilename}.`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    }
  };

  const handleViewVersions = async (doc: JpM1DocumentDto) => {
    try {
      const versions = await api.getJpM1DocumentVersions(project.id, doc.documentId);
      setVersionsModal({ filename: doc.originalFilename, versions });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load version history');
    }
  };

  const renderNode = (node: JpM1ElementNodeDto, depth = 0) => {
    if (!visibleIds.has(node.ectdElementId)) return null;
    const isContainer = node.leavesType === 'NO';
    const isExpanded = expandedIds.has(node.ectdElementId) || searchQuery.trim().length > 0;
    const isLeafOpen = openLeafIds.has(node.ectdElementId);
    const children = childrenMap.get(node.ectdElementId) || [];
    const stats = statsMap.get(node.ectdElementId);
    const badge = STATUS_BADGE[node.status];

    return (
      <div key={node.ectdElementId} style={{ marginLeft: `${depth * 18}px`, marginTop: '6px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border)',
            background: isContainer ? 'var(--surface-muted)' : '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: 1, minWidth: '250px' }}>
            {isContainer ? (
              <button
                type="button"
                onClick={() =>
                  setExpandedIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(node.ectdElementId)) next.delete(node.ectdElementId);
                    else next.add(node.ectdElementId);
                    return next;
                  })
                }
                style={{ border: 'none', background: 'none', padding: 0, display: 'inline-flex', alignItems: 'center' }}
              >
                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            ) : (
              <span style={{ width: '16px' }} />
            )}

            <span style={{ fontWeight: 700, fontSize: '12px', color: '#0f4c81' }}>{node.sectionNumber}</span>
            <span style={{ fontWeight: isContainer ? 700 : 600, fontSize: '13px' }}>{node.displayLabel}</span>
            <code style={{ fontSize: '11px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#334155' }}>
              {node.ectdElementId}
            </code>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isContainer && stats ? (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                {stats.completed} / {stats.total} leaves uploaded
              </span>
            ) : (
              <>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                  Documents: {node.documentCount}
                </span>
                <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, background: badge.bg, color: badge.color }}>
                  {badge.label}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOpenLeafIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(node.ectdElementId)) next.delete(node.ectdElementId);
                      else next.add(node.ectdElementId);
                      return next;
                    })
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border)',
                    background: isLeafOpen ? '#e0f2fe' : '#fff',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  <FileUp size={13} /> {isLeafOpen ? 'Hide Files' : 'Upload Files'}
                </button>
              </>
            )}
          </div>
        </div>

        {!isContainer && isLeafOpen && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverLeafId(node.ectdElementId);
            }}
            onDragLeave={() => setDragOverLeafId(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverLeafId(null);
              if (e.dataTransfer.files.length > 0) handleUploadFiles(node.ectdElementId, e.dataTransfer.files);
            }}
            style={{
              marginTop: '6px',
              marginLeft: '24px',
              padding: '14px',
              borderRadius: '8px',
              border: dragOverLeafId === node.ectdElementId ? '2px dashed var(--primary)' : '1px dashed var(--border)',
              background: '#fafafa',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Drag & drop PDF/XML files here, or click <strong>Select Files</strong> to upload multiple documents without replacing existing ones.
              </span>
              <button
                type="button"
                onClick={() => {
                  setPendingUploadElement(node.ectdElementId);
                  multiFileInputRef.current?.click();
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: 'var(--primary)',
                  color: '#fff',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                <Upload size={13} /> Select Files
              </button>
            </div>

            {uploadProgress?.elementId === node.ectdElementId && (
              <div style={{ fontSize: '12px', color: '#0f4c81', marginBottom: '8px' }}>
                Uploading {uploadProgress.total} file(s)...
              </div>
            )}

            {node.documents.length > 0 && (
              <div style={{ overflowX: 'auto', background: '#fff', border: '1px solid var(--border)', borderRadius: '6px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '7px 10px' }}>Document</th>
                      <th style={{ padding: '7px 10px' }}>Type</th>
                      <th style={{ padding: '7px 10px' }}>Size</th>
                      <th style={{ padding: '7px 10px' }}>Version</th>
                      <th style={{ padding: '7px 10px' }}>Uploaded By</th>
                      <th style={{ padding: '7px 10px' }}>Date</th>
                      <th style={{ padding: '7px 10px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {node.documents.map((doc) => (
                      <tr key={doc.documentId} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '7px 10px', fontWeight: 600 }}>{doc.originalFilename}</td>
                        <td style={{ padding: '7px 10px' }}>{getFileTypeLabel(doc.originalFilename)}</td>
                        <td style={{ padding: '7px 10px' }}>{formatBytes(doc.fileSize)}</td>
                        <td style={{ padding: '7px 10px' }}>v{doc.documentVersion}</td>
                        <td style={{ padding: '7px 10px' }}>{doc.uploadedByName}</td>
                        <td style={{ padding: '7px 10px', whiteSpace: 'nowrap' }}>
                          {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleString() : '—'}
                        </td>
                        <td style={{ padding: '7px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button type="button" title="Preview" onClick={() => handlePreviewOrDownload(doc, true)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}>
                              <Eye size={12} />
                            </button>
                            <button type="button" title="Download" onClick={() => handlePreviewOrDownload(doc, false)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}>
                              <Download size={12} />
                            </button>
                            <button
                              type="button"
                              title="Replace (New Version)"
                              onClick={() => {
                                setPendingReplaceDocId(doc.documentId);
                                replaceFileInputRef.current?.click();
                              }}
                              style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}
                            >
                              <RefreshCw size={12} />
                            </button>
                            <button type="button" title="Version History" onClick={() => handleViewVersions(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}>
                              <History size={12} />
                            </button>
                            <button type="button" title="Delete" onClick={() => handleDeleteDoc(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c' }}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {isContainer && isExpanded && children.map((ch) => renderNode(ch, depth + 1))}
      </div>
    );
  };

  const rootNodes = childrenMap.get('__ROOT__') || [];

  return (
    <section style={{ background: '#fff', borderRadius: '12px', border: '1px solid var(--border)', padding: '24px' }}>
      <input
        ref={multiFileInputRef}
        type="file"
        multiple
        accept=".pdf,.xml"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (pendingUploadElement && e.target.files) {
            handleUploadFiles(pendingUploadElement, e.target.files);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept=".pdf,.xml"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (pendingReplaceDocId && e.target.files?.[0]) {
            handleReplaceFile(pendingReplaceDocId, e.target.files[0]);
          }
          e.target.value = '';
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onBack}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '13px', fontWeight: 600 }}
          >
            <ArrowLeft size={14} /> Back to Projects
          </button>
          <div>
            <h1 style={{ fontSize: '19px', fontWeight: 700 }}>
              Module 1 – Japan (PMDA): {project.projectName}
            </h1>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {project.projectCode} · {tree?.specificationLabel || project.templateName} · Sequence {tree?.sequenceNumber || '0000'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => tree && setExpandedIds(new Set(tree.elements.filter((e) => e.leavesType === 'NO').map((e) => e.ectdElementId)))}
            style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setExpandedIds(new Set(['m1-jp']))}
            style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}
          >
            Collapse All
          </button>
        </div>
      </div>

      {tree && !tree.googleDriveConfigured && (
        <div style={{ padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: '8px', marginBottom: '12px', fontSize: '12px' }}>
          Google Drive OAuth2 is not configured on the server; files are using local fallback storage.
        </div>
      )}

      {error && <div style={{ padding: '10px 14px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{error}</div>}
      {successMsg && <div style={{ padding: '10px 14px', background: '#ecfdf5', color: '#065f46', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{successMsg}</div>}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Japan element ID or name (e.g. m1-11-rmp, m1-13-4-1-pmda)..."
            style={{ width: '100%', padding: '8px 10px 8px 32px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px' }}
          />
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Uploaded Leaves: <strong>{tree?.completedLeaves ?? 0}</strong> / <strong>{tree?.totalLeaves ?? 0}</strong> · eCTD v{tree?.ectdVersion || project.ectdVersion}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading Japan Module 1 hierarchy...</div>
      ) : (
        <div>{rootNodes.map((n) => renderNode(n, 0))}</div>
      )}

      {versionsModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 60 }}>
          <div style={{ width: '100%', maxWidth: '560px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 700 }}>Version History: {versionsModal.filename}</h2>
              <button type="button" onClick={() => setVersionsModal(null)} style={{ border: 'none', background: 'none' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {versionsModal.versions.map((v) => (
                <div key={v.documentId} style={{ padding: '10px', border: '1px solid var(--border)', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                  <div>
                    <strong>v{v.documentVersion}</strong> · {v.originalFilename} ({formatBytes(v.fileSize)})
                    <div style={{ color: 'var(--text-muted)' }}>
                      Uploaded by {v.uploadedByName} on {v.uploadedAt ? new Date(v.uploadedAt).toLocaleString() : '—'}
                    </div>
                  </div>
                  <button type="button" onClick={() => handlePreviewOrDownload(v, false)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}>
                    Download
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
