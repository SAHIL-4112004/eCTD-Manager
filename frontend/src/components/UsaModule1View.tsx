import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, X } from 'lucide-react';
import { api } from '../api/client';
import {
  M1DocumentDto,
  M1ElementNodeDto,
  M1TreeResponse,
  ProjectSummaryDto,
} from '../types/auth';
import {
  formatWorkspaceBytes,
  ModuleWorkspaceLayout,
  WorkspaceDocumentRow,
  WorkspacePreviewState,
  WorkspaceTreeNode,
} from './ModuleWorkspaceLayout';

interface UsaModule1ViewProps {
  project: ProjectSummaryDto;
  onBack: () => void;
}

export function UsaModule1View({ project, onBack }: UsaModule1ViewProps) {
  const [tree, setTree] = useState<M1TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['m1-administrative-information']));
  const [selectedId, setSelectedId] = useState<string | null>('m1-1-forms');
  const [uploadProgress, setUploadProgress] = useState<{ elementId: string; current: number; total: number } | null>(null);

  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingUploadElement, setPendingUploadElement] = useState<string | null>(null);

  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReplaceDocId, setPendingReplaceDocId] = useState<string | null>(null);

  const [preview, setPreview] = useState<WorkspacePreviewState | null>(null);
  const [versionsModal, setVersionsModal] = useState<{ filename: string; versions: M1DocumentDto[] } | null>(null);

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
    return () => {
      if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl);
    };
  }, [project.id]);

  const { workspaceNodes, elementById, childrenMap } = useMemo(() => {
    const nodes: WorkspaceTreeNode[] = [];
    const byId = new Map<string, M1ElementNodeDto>();
    const cMap = new Map<string, M1ElementNodeDto[]>();
    if (!tree) return { workspaceNodes: nodes, elementById: byId, childrenMap: cMap };

    for (const el of tree.elements) {
      byId.set(el.ectdElementId, el);
      nodes.push({
        id: el.ectdElementId,
        title: el.displayLabel,
        parentId: el.parentElementId,
        leavesType: el.leavesType,
        status: el.status,
        documentCount: el.documentCount,
        subtitle: el.leavesType === 'YES_VIA_FORM' ? 'Special Form + Attachments' : undefined,
      });
      const p = el.parentElementId || '__ROOT__';
      const arr = cMap.get(p) || [];
      arr.push(el);
      cMap.set(p, arr);
    }
    return { workspaceNodes: nodes, elementById: byId, childrenMap: cMap };
  }, [tree]);

  const visibleNodeIds = useMemo(() => {
    if (!tree) return new Set<string>();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return new Set(tree.elements.map((e) => e.ectdElementId));
    const matched = new Set<string>();
    for (const el of tree.elements) {
      if (el.ectdElementId.toLowerCase().includes(q) || el.displayLabel.toLowerCase().includes(q)) {
        let curr: M1ElementNodeDto | undefined = el;
        while (curr) {
          matched.add(curr.ectdElementId);
          curr = curr.parentElementId ? elementById.get(curr.parentElementId) : undefined;
        }
      }
    }
    return matched;
  }, [tree, searchQuery, elementById]);

  const selectedElement = selectedId ? elementById.get(selectedId) || null : null;
  const selectedWorkspaceNode = workspaceNodes.find((n) => n.id === selectedId) || null;

  const documents: WorkspaceDocumentRow[] = useMemo(() => {
    if (!selectedElement) return [];
    return selectedElement.documents.map((d) => ({
      documentId: d.documentId,
      name: d.originalFilename,
      storedFilename: d.storedFilename,
      mimeType: d.mimeType,
      fileSize: d.fileSize,
      uploadedByName: d.uploadedByName,
      uploadedAt: d.uploadedAt,
      version: d.documentVersion,
      reviewStatus: d.documentStatus,
    }));
  }, [selectedElement]);

  const uploadBatchFiles = async (elementId: string, files: File[]) => {
    if (files.length === 0) return;
    setError('');
    setSuccessMsg('');
    let uploadedCount = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        setUploadProgress({ elementId, current: i + 1, total: files.length });
        await api.uploadUsaM1Files(project.id, elementId, [files[i]]);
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

  const handlePreviewDoc = async (doc: WorkspaceDocumentRow) => {
    try {
      setError('');
      if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl);
      const blob = await api.fetchUsaM1DocumentBlob(project.id, doc.documentId, true);
      const blobUrl = URL.createObjectURL(blob);
      const isXml = doc.mimeType.includes('xml') || doc.name.toLowerCase().endsWith('.xml');
      const xmlText = isXml ? await blob.text() : undefined;
      setPreview({ doc, blobUrl, xmlText });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load preview');
    }
  };

  const handleDownloadDoc = async (doc: WorkspaceDocumentRow) => {
    try {
      await api.downloadUsaM1Document(project.id, doc.documentId, doc.name, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download document');
    }
  };

  const handleViewVersions = async (doc: WorkspaceDocumentRow) => {
    try {
      const versions = await api.getUsaM1DocumentVersions(project.id, doc.documentId);
      setVersionsModal({ filename: doc.name, versions });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load version history');
    }
  };

  const handleDeleteDoc = async (doc: WorkspaceDocumentRow) => {
    if (!confirm(`Remove document "${doc.name}" (v${doc.version}) from ${selectedId}?`)) return;
    setError('');
    setSuccessMsg('');
    try {
      await api.deleteUsaM1Document(project.id, doc.documentId);
      if (preview?.doc.documentId === doc.documentId) {
        URL.revokeObjectURL(preview.blobUrl);
        setPreview(null);
      }
      setSuccessMsg(`Removed "${doc.name}".`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingForm(true);
    setError('');
    setSuccessMsg('');
    try {
      await api.submitUsaM1Form(
        project.id,
        formType,
        JSON.stringify({ applicationNumber, sponsorName, notes: formNotes })
      );
      setShowFormModal(false);
      setApplicationNumber('');
      setSponsorName('');
      setFormNotes('');
      setSuccessMsg(`Form "${formType}" saved for m1-1-forms.`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save form');
    } finally {
      setSubmittingForm(false);
    }
  };

  const banners = (
    <>
      {tree && !tree.googleDriveConfigured && (
        <div style={{ padding: '8px 12px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>
          Google Drive credentials are not configured on the backend; using local fallback storage.
        </div>
      )}
      {error && (
        <div style={{ padding: '8px 12px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>
          {error}
        </div>
      )}
      {successMsg && (
        <div style={{ padding: '8px 12px', background: '#ecfdf5', color: '#065f46', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>
          {successMsg}
        </div>
      )}
    </>
  );

  const containerSummary = selectedElement && selectedElement.leavesType === 'NO' ? (
    <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '14px', background: '#f8fafc' }}>
      <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '10px' }}>
        Child Elements ({(childrenMap.get(selectedElement.ectdElementId) || []).length})
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '8px' }}>
        {(childrenMap.get(selectedElement.ectdElementId) || []).map((ch) => (
          <button
            key={ch.ectdElementId}
            type="button"
            onClick={() => {
              setExpandedIds((prev) => new Set(prev).add(selectedElement.ectdElementId));
              setSelectedId(ch.ectdElementId);
              setPreview(null);
            }}
            style={{
              textAlign: 'left',
              padding: '10px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              background: '#fff',
              cursor: 'pointer',
            }}
          >
            <div style={{ fontSize: '12px', fontWeight: 600 }}>{ch.displayLabel}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '2px' }}>
              {ch.ectdElementId} · {ch.leavesType === 'NO' ? 'Folder' : `${ch.documentCount} docs`}
            </div>
          </button>
        ))}
      </div>
    </div>
  ) : null;

  const formExtraControls = selectedElement?.leavesType === 'YES_VIA_FORM' && tree && tree.formSubmissions.length > 0 ? (
    <div style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', fontSize: '12px' }}>
      <strong>Submitted Forms ({tree.formSubmissions.length}):</strong>{' '}
      {tree.formSubmissions.map((f) => `${f.formType} (${f.submittedByEmail})`).join(' · ')}
    </div>
  ) : null;

  return (
    <>
      <input
        ref={multiFileInputRef}
        type="file"
        multiple
        accept=".pdf,.xml"
        style={{ display: 'none' }}
        onChange={async (e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          e.target.value = '';
          if (files.length && pendingUploadElement) {
            await uploadBatchFiles(pendingUploadElement, files);
          }
        }}
      />
      <input
        ref={replaceFileInputRef}
        type="file"
        accept=".pdf,.xml"
        style={{ display: 'none' }}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file || !pendingReplaceDocId) return;
          try {
            setError('');
            const updated = await api.replaceUsaM1Document(project.id, pendingReplaceDocId, file);
            setSuccessMsg(`Replaced with "${updated.originalFilename}" (v${updated.documentVersion}).`);
            await loadTree();
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Replace failed');
          }
        }}
      />

      <ModuleWorkspaceLayout
        title={`Module 1 – USA (FDA): ${project.projectName}`}
        subtitle={`${project.projectCode} · Completed ${tree?.completedLeaves ?? 0} / ${tree?.totalLeaves ?? 0} leaves${project.isDemo ? ' · DEMO' : ''}`}
        onBack={onBack}
        banners={banners}
        loading={loading}
        nodes={workspaceNodes}
        selectedNodeId={selectedId}
        onSelectNode={(id) => {
          setSelectedId(id);
          setPreview(null);
        }}
        expandedIds={expandedIds}
        onToggleExpand={(id) =>
          setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
          })
        }
        onExpandAll={() => tree && setExpandedIds(new Set(tree.elements.filter((e) => e.leavesType === 'NO').map((e) => e.ectdElementId)))}
        onCollapseAll={() => setExpandedIds(new Set(['m1-administrative-information']))}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        visibleNodeIds={visibleNodeIds}
        selectedNode={selectedWorkspaceNode}
        canUploadSelected={Boolean(selectedElement && selectedElement.leavesType !== 'NO')}
        uploadingText={
          uploadProgress && uploadProgress.elementId === selectedId
            ? `Uploading ${uploadProgress.current}/${uploadProgress.total}...`
            : null
        }
        onTriggerUpload={() => {
          if (!selectedId) return;
          setPendingUploadElement(selectedId);
          multiFileInputRef.current?.click();
        }}
        selectedHeaderActions={
          selectedElement?.leavesType === 'YES_VIA_FORM' ? (
            <button
              type="button"
              onClick={() => setShowFormModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #0f4c81',
                background: '#e0f2fe',
                color: '#0f4c81',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              <ClipboardList size={14} /> Open Form ({selectedElement.formSubmissionsCount})
            </button>
          ) : null
        }
        leafExtraControls={formExtraControls}
        containerChildSummary={containerSummary}
        documents={documents}
        onPreviewDoc={handlePreviewDoc}
        onDownloadDoc={handleDownloadDoc}
        onReplaceDoc={(doc) => {
          setPendingReplaceDocId(doc.documentId);
          replaceFileInputRef.current?.click();
        }}
        onViewVersions={handleViewVersions}
        onDeleteDoc={handleDeleteDoc}
        onDropFiles={(files) => selectedId && uploadBatchFiles(selectedId, files)}
        preview={preview}
        onClosePreview={() => {
          if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl);
          setPreview(null);
        }}
      />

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
                    <strong>v{v.documentVersion}</strong> · {v.originalFilename} ({formatWorkspaceBytes(v.fileSize)})
                    <div style={{ color: 'var(--text-muted)' }}>
                      {v.uploadedByName} · {v.uploadedAt ? new Date(v.uploadedAt).toLocaleString() : '—'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => api.downloadUsaM1Document(project.id, v.documentId, v.originalFilename, false)}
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

      {showFormModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 60 }}>
          <form onSubmit={handleSubmitForm} style={{ width: '100%', maxWidth: '480px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '17px', fontWeight: 700 }}>m1-1-forms — FDA Form Submission</h2>
              <button type="button" onClick={() => setShowFormModal(false)} style={{ border: 'none', background: 'none' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Form Type</label>
                <select value={formType} onChange={(e) => setFormType(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  <option value="FDA Form 1571">FDA Form 1571</option>
                  <option value="FDA Form 356h">FDA Form 356h</option>
                  <option value="FDA Form 3674">FDA Form 3674</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Application Number</label>
                <input required value={applicationNumber} onChange={(e) => setApplicationNumber(e.target.value)} placeholder="e.g. NDA 123456" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Sponsor Name</label>
                <input required value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} placeholder="Sponsor / Applicant" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Notes</label>
                <textarea rows={2} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
              <button type="button" onClick={() => setShowFormModal(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '13px', fontWeight: 600 }}>Cancel</button>
              <button type="submit" disabled={submittingForm} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontSize: '13px', fontWeight: 600 }}>
                {submittingForm ? 'Saving...' : 'Save Form'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
