import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ClipboardList,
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
  M1DocumentDto,
  M1DocumentStatus,
  M1ElementNodeDto,
  M1TreeResponse,
  ProjectSummaryDto,
} from '../types/auth';

interface UsaModule1ViewProps {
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

export function UsaModule1View({ project, onBack }: UsaModule1ViewProps) {
  const [tree, setTree] = useState<M1TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['m1-administrative-information']));
  const [openLeafIds, setOpenLeafIds] = useState<Set<string>>(new Set());
  const [dragOverLeafId, setDragOverLeafId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ elementId: string; current: number; total: number; fileName: string } | null>(null);

  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingUploadElement, setPendingUploadElement] = useState<string | null>(null);

  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReplaceDocId, setPendingReplaceDocId] = useState<string | null>(null);

  const [versionsModal, setVersionsModal] = useState<{
    filename: string;
    versions: M1DocumentDto[];
  } | null>(null);

  const [showFormModal, setShowFormModal] = useState(false);
  const [formType, setFormType] = useState('FDA Form 1571');
  const [applicationNumber, setApplicationNumber] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [submittingForm, setSubmittingForm] = useState(false);

  const loadTree = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getUsaM1Tree(project.id);
      setTree(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load USA Module 1 hierarchy');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTree();
  }, [project.id]);

  const { childrenMap, statsMap } = useMemo(() => {
    const cMap = new Map<string, M1ElementNodeDto[]>();
    const sMap = new Map<string, { total: number; completed: number }>();

    if (!tree) return { childrenMap: cMap, statsMap: sMap };

    for (const el of tree.elements) {
      const pid = el.parentElementId ?? '__ROOT__';
      const list = cMap.get(pid) ?? [];
      list.push(el);
      cMap.set(pid, list);
    }

    const computeStats = (id: string): { total: number; completed: number } => {
      const children = cMap.get(id) ?? [];
      let total = 0;
      let completed = 0;
      for (const ch of children) {
        if (ch.leavesType === 'NO') {
          const sub = computeStats(ch.ectdElementId);
          total += sub.total;
          completed += sub.completed;
        } else {
          total += 1;
          if (ch.status !== 'NOT_STARTED') completed += 1;
        }
      }
      sMap.set(id, { total, completed });
      return { total, completed };
    };

    computeStats('m1-administrative-information');
    return { childrenMap: cMap, statsMap: sMap };
  }, [tree]);

  const matchingIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !tree) return null;
    const set = new Set<string>();
    const byId = new Map(tree.elements.map((e) => [e.ectdElementId, e]));
    for (const el of tree.elements) {
      if (el.ectdElementId.toLowerCase().includes(q) || el.displayLabel.toLowerCase().includes(q)) {
        let curr: M1ElementNodeDto | undefined = el;
        while (curr) {
          set.add(curr.ectdElementId);
          curr = curr.parentElementId ? byId.get(curr.parentElementId) : undefined;
        }
      }
    }
    return set;
  }, [tree, searchQuery]);

  const toggleExpand = (id: string) => {
    const next = new Set(expandedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedIds(next);
  };

  const toggleLeafPanel = (id: string) => {
    const next = new Set(openLeafIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpenLeafIds(next);
  };

  const expandAll = () => {
    if (!tree) return;
    setExpandedIds(new Set(tree.elements.filter((e) => e.leavesType === 'NO').map((e) => e.ectdElementId)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set(['m1-administrative-information']));
  };

  const uploadBatchFiles = async (elementId: string, files: File[]) => {
    if (files.length === 0) return;
    setError('');
    setSuccessMsg('');

    const nextOpen = new Set(openLeafIds);
    nextOpen.add(elementId);
    setOpenLeafIds(nextOpen);

    let uploadedCount = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress({ elementId, current: i + 1, total: files.length, fileName: file.name });
        await api.uploadUsaM1Files(project.id, elementId, [file]);
        uploadedCount++;
      }
      setSuccessMsg(`Uploaded ${uploadedCount} file${uploadedCount === 1 ? '' : 's'} to ${elementId}.`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      if (uploadedCount > 0) await loadTree();
    } finally {
      setUploadProgress(null);
    }
  };

  const triggerMultiFileSelect = (elementId: string) => {
    setPendingUploadElement(elementId);
    multiFileInputRef.current?.click();
  };

  const handleMultiFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (!files.length || !pendingUploadElement) return;
    const targetElement = pendingUploadElement;
    setPendingUploadElement(null);
    await uploadBatchFiles(targetElement, files);
  };

  const triggerReplaceSelect = (documentId: string) => {
    setPendingReplaceDocId(documentId);
    replaceFileInputRef.current?.click();
  };

  const handleReplaceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !pendingReplaceDocId) return;
    const docId = pendingReplaceDocId;
    setPendingReplaceDocId(null);

    setError('');
    setSuccessMsg('');
    try {
      const updated = await api.replaceUsaM1Document(project.id, docId, file);
      setSuccessMsg(`Replaced with "${updated.originalFilename}" (v${updated.documentVersion}). Previous version preserved.`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Replace failed');
    }
  };

  const handleDownloadOrPreview = async (doc: M1DocumentDto, inline: boolean) => {
    try {
      await api.downloadUsaM1Document(project.id, doc.documentId, doc.originalFilename, inline);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve document');
    }
  };

  const handleDeleteDocument = async (doc: M1DocumentDto) => {
    if (!confirm(`Remove document "${doc.originalFilename}" (v${doc.documentVersion}) from ${doc.ectdElementId}?`)) return;
    setError('');
    setSuccessMsg('');
    try {
      await api.deleteUsaM1Document(project.id, doc.documentId);
      setSuccessMsg(`Removed "${doc.originalFilename}" from ${doc.ectdElementId}.`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleViewVersions = async (doc: M1DocumentDto) => {
    try {
      const versions = await api.getUsaM1DocumentVersions(project.id, doc.documentId);
      setVersionsModal({ filename: doc.originalFilename, versions });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load version history');
    }
  };

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingForm(true);
    setError('');
    setSuccessMsg('');
    try {
      const payloadJson = JSON.stringify({
        applicationNumber,
        sponsorName,
        notes: formNotes,
      });
      await api.submitUsaM1Form(project.id, formType, payloadJson);
      setShowFormModal(false);
      setApplicationNumber('');
      setSponsorName('');
      setFormNotes('');
      setSuccessMsg('Form submitted and recorded under m1-1-forms.');
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit form');
    } finally {
      setSubmittingForm(false);
    }
  };

  const renderNode = (node: M1ElementNodeDto, depth: number) => {
    if (matchingIds && !matchingIds.has(node.ectdElementId)) {
      return null;
    }

    const isContainer = node.leavesType === 'NO';
    const isExpanded = matchingIds ? true : expandedIds.has(node.ectdElementId);
    const isLeafOpen = openLeafIds.has(node.ectdElementId) || node.documentCount > 0;
    const children = childrenMap.get(node.ectdElementId) ?? [];
    const stats = statsMap.get(node.ectdElementId);
    const badge = STATUS_BADGE[node.status];
    const isUploadingThis = uploadProgress?.elementId === node.ectdElementId;

    return (
      <div key={node.ectdElementId} style={{ marginLeft: depth > 0 ? '18px' : '0' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          padding: '10px 12px',
          borderBottom: '1px solid var(--border)',
          background: isContainer ? 'var(--surface-muted)' : '#fff',
          borderRadius: isContainer ? '6px' : '0',
          marginTop: isContainer ? '4px' : '0',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 320px' }}>
            {isContainer ? (
              <button
                type="button"
                onClick={() => toggleExpand(node.ectdElementId)}
                style={{ border: 'none', background: 'none', display: 'flex', padding: '2px' }}
              >
                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => toggleLeafPanel(node.ectdElementId)}
                style={{ border: 'none', background: 'none', display: 'flex', padding: '2px' }}
                title="Toggle upload & documents panel"
              >
                {isLeafOpen ? <ChevronDown size={15} color="#0f4c81" /> : <ChevronRight size={15} color="#64748b" />}
              </button>
            )}

            <div>
              <div style={{ fontSize: '13px', fontWeight: isContainer ? 700 : 600, color: '#0f172a' }}>
                <code>{node.ectdElementId}</code>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {node.displayLabel}
                {!isContainer && (
                  <span style={{ marginLeft: '8px', fontSize: '11px' }}>
                    (Leaves: {node.leavesType === 'YES_VIA_FORM' ? 'Yes, Via form' : 'Yes'})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isContainer && stats ? (
              <span style={{
                padding: '3px 9px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 600,
                background: stats.completed === stats.total && stats.total > 0 ? '#dcfce7' : '#e2e8f0',
                color: stats.completed === stats.total && stats.total > 0 ? '#166534' : '#334155',
              }}>
                {stats.completed} / {stats.total} Completed ({stats.total - stats.completed} Outstanding)
              </span>
            ) : (
              <>
                <span style={{
                  padding: '3px 8px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 600,
                  background: '#e0f2fe',
                  color: '#0f4c81',
                }}>
                  Documents: {node.documentCount}
                </span>

                <span style={{
                  padding: '3px 8px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 600,
                  background: badge.bg,
                  color: badge.color,
                }}>
                  {badge.label}
                </span>

                {node.leavesType === 'YES_VIA_FORM' && (
                  <button
                    type="button"
                    onClick={() => setShowFormModal(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '5px 10px',
                      borderRadius: '6px',
                      border: '1px solid #0f4c81',
                      background: '#e0f2fe',
                      color: '#0f4c81',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    <ClipboardList size={13} /> Open Form ({node.formSubmissionsCount})
                  </button>
                )}

                <button
                  type="button"
                  disabled={Boolean(uploadProgress)}
                  onClick={() => triggerMultiFileSelect(node.ectdElementId)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: 'var(--primary)',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  <Upload size={13} /> {isUploadingThis ? `Uploading ${uploadProgress.current}/${uploadProgress.total}...` : 'Upload Files'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Leaf Upload Dropzone & Document List */}
        {!isContainer && isLeafOpen && (
          <div style={{
            marginLeft: '28px',
            marginBottom: '8px',
            padding: '12px',
            background: '#fafbfc',
            border: '1px solid var(--border)',
            borderTop: 'none',
            borderRadius: '0 0 8px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}>
            {/* Drag & Drop Area */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverLeafId(node.ectdElementId);
              }}
              onDragLeave={() => setDragOverLeafId(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverLeafId(null);
                const files = Array.from(e.dataTransfer.files);
                uploadBatchFiles(node.ectdElementId, files);
              }}
              onClick={() => triggerMultiFileSelect(node.ectdElementId)}
              style={{
                border: dragOverLeafId === node.ectdElementId ? '2px dashed #0f4c81' : '1px dashed #cbd5e1',
                background: dragOverLeafId === node.ectdElementId ? '#f0f9ff' : '#fff',
                borderRadius: '8px',
                padding: '10px 14px',
                textAlign: 'center',
                fontSize: '12px',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <FileUp size={15} color="#0f4c81" />
              <span>
                {isUploadingThis
                  ? `Uploading ${uploadProgress.fileName} (${uploadProgress.current} of ${uploadProgress.total})...`
                  : `Drag & drop multiple ${node.allowedFormats} files here, or click to select`}
              </span>
            </div>

            {/* Uploaded Documents Table */}
            {node.documents.length > 0 && (
              <div style={{ border: '1px solid var(--border)', borderRadius: '8px', background: '#fff', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '8px 10px' }}>Document Name</th>
                      <th style={{ padding: '8px 10px' }}>Type</th>
                      <th style={{ padding: '8px 10px' }}>Size</th>
                      <th style={{ padding: '8px 10px' }}>Version</th>
                      <th style={{ padding: '8px 10px' }}>Uploaded By</th>
                      <th style={{ padding: '8px 10px' }}>Upload Date</th>
                      <th style={{ padding: '8px 10px' }}>Status</th>
                      <th style={{ padding: '8px 10px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {node.documents.map((doc) => {
                      const docBadge = STATUS_BADGE[doc.documentStatus];
                      return (
                        <tr key={doc.documentId} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '8px 10px', fontWeight: 600 }}>{doc.originalFilename}</td>
                          <td style={{ padding: '8px 10px' }}>{getFileTypeLabel(doc.originalFilename)}</td>
                          <td style={{ padding: '8px 10px' }}>{formatBytes(doc.fileSize)}</td>
                          <td style={{ padding: '8px 10px' }}>v{doc.documentVersion}</td>
                          <td style={{ padding: '8px 10px' }}>{doc.uploadedByName}</td>
                          <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>{new Date(doc.uploadedAt).toLocaleString()}</td>
                          <td style={{ padding: '8px 10px' }}>
                            <span style={{
                              padding: '2px 7px',
                              borderRadius: '999px',
                              fontSize: '10px',
                              fontWeight: 600,
                              background: docBadge.bg,
                              color: docBadge.color,
                            }}>
                              {docBadge.label}
                            </span>
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: '4px' }}>
                              <button
                                type="button"
                                title="Preview"
                                onClick={() => handleDownloadOrPreview(doc, true)}
                                style={{ padding: '4px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff' }}
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                type="button"
                                title="Download"
                                onClick={() => handleDownloadOrPreview(doc, false)}
                                style={{ padding: '4px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff' }}
                              >
                                <Download size={13} />
                              </button>
                              <button
                                type="button"
                                title="Replace Document (creates new version)"
                                onClick={() => triggerReplaceSelect(doc.documentId)}
                                style={{ padding: '4px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff' }}
                              >
                                <RefreshCw size={13} color="#0f4c81" />
                              </button>
                              <button
                                type="button"
                                title="Version History"
                                onClick={() => handleViewVersions(doc)}
                                style={{ padding: '4px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff' }}
                              >
                                <History size={13} />
                              </button>
                              <button
                                type="button"
                                title="Delete Document"
                                onClick={() => handleDeleteDocument(doc)}
                                style={{ padding: '4px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff' }}
                              >
                                <Trash2 size={13} color="#dc2626" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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

  const rootNode = tree?.elements.find((e) => e.ectdElementId === 'm1-administrative-information');

  return (
    <section style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '24px',
    }}>
      <input
        ref={multiFileInputRef}
        type="file"
        multiple
        accept=".pdf,.xml"
        style={{ display: 'none' }}
        onChange={handleMultiFileInputChange}
      />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept=".pdf,.xml"
        style={{ display: 'none' }}
        onChange={handleReplaceFileChange}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              background: '#fff',
              fontSize: '13px',
              fontWeight: 600,
            }}
          >
            <ArrowLeft size={14} /> Back to Projects
          </button>
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>Module 1 – USA (FDA): {project.projectName} ({project.projectCode})</span>
              {(project.isDemo || tree?.isDemo) && (
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: '#fef3c7',
                  color: '#92400e',
                }}>
                  DEMO ENVIRONMENT
                </span>
              )}
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {tree
                ? `${tree.completedLeaves} of ${tree.totalLeaves} actionable elements have documents (${tree.outstandingLeaves} empty)`
                : 'Loading Module 1 hierarchy...'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={expandAll}
            style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            style={{ padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}
          >
            Collapse All
          </button>
        </div>
      </div>

      <div style={{ position: 'relative', marginBottom: '16px' }}>
        <Search size={14} color="#64748b" style={{ position: 'absolute', left: '12px', top: '11px' }} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by eCTD XML element ID or label (e.g., m1-3-1-1-change-of-address-or-corporate-name)..."
          style={{ width: '100%', padding: '9px 12px 9px 34px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
        />
      </div>

      {tree && !tree.googleDriveConfigured && (
        <div style={{
          background: '#fffbeb',
          border: '1px solid #fde68a',
          color: '#92400e',
          padding: '10px 12px',
          borderRadius: '8px',
          fontSize: '12px',
          marginBottom: '14px',
        }}>
          <strong>Storage Notice:</strong> Google Drive credentials (<code>GOOGLE_DRIVE_CREDENTIALS_PATH</code>) are not configured on the backend. Files are saved to local Drive-staging (<code>./storage/google-drive/Projects/{project.projectCode}/USA/Module_1/...</code>) until Google Drive credentials are connected.
        </div>
      )}

      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px' }}>
          {error}
        </div>
      )}
      {successMsg && (
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: '10px 12px', borderRadius: '8px', fontSize: '13px', marginBottom: '14px' }}>
          {successMsg}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading USA Module 1 hierarchy...
        </div>
      ) : rootNode ? (
        <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '10px' }}>
          {renderNode(rootNode, 0)}
        </div>
      ) : null}

      {/* m1-1-forms Modal */}
      {showFormModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 60 }}>
          <div style={{ width: '100%', maxWidth: '520px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 700 }}>m1-1-forms — FDA Administrative Form</h2>
              <button onClick={() => setShowFormModal(false)} style={{ border: 'none', background: 'none' }}><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmitForm} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Form Type</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value)} style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}>
                  <option value="FDA Form 1571">FDA Form 1571 (IND)</option>
                  <option value="FDA Form 356h">FDA Form 356h (NDA / BLA / ANDA)</option>
                  <option value="FDA Form 3674">FDA Form 3674 (ClinicalTrials.gov)</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Application Number</label>
                <input type="text" required value={applicationNumber} onChange={(e) => setApplicationNumber(e.target.value)} placeholder="Enter application number" style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Sponsor / Applicant Name</label>
                <input type="text" required value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} placeholder="Enter sponsor name" style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Form Notes</label>
                <textarea rows={3} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} placeholder="Optional notes" style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowFormModal(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff' }}>Cancel</button>
                <button type="submit" disabled={submittingForm} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 600 }}>
                  {submittingForm ? 'Submitting...' : 'Submit Form'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Version History Modal */}
      {versionsModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 60 }}>
          <div style={{ width: '100%', maxWidth: '580px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Version History — {versionsModal.filename}</h2>
              <button onClick={() => setVersionsModal(null)} style={{ border: 'none', background: 'none' }}><X size={18} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
              {versionsModal.versions.map((v) => (
                <div
                  key={v.documentId}
                  style={{
                    padding: '10px',
                    border: v.isCurrentVersion ? '1px solid #0f4c81' : '1px solid var(--border)',
                    background: v.isCurrentVersion ? '#f0f9ff' : '#fff',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div>
                      <strong>v{v.documentVersion}</strong> — {v.originalFilename} ({formatBytes(v.fileSize)})
                      {v.isCurrentVersion && (
                        <span style={{ marginLeft: '6px', padding: '1px 6px', borderRadius: '999px', fontSize: '10px', fontWeight: 700, background: '#dcfce7', color: '#166534' }}>
                          CURRENT
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      Uploaded by {v.uploadedByName} on {new Date(v.uploadedAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadOrPreview(v, false)}
                    style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}
                  >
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
