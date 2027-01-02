import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../api/client';
import {
  JpM1DocumentDto,
  JpM1ElementNodeDto,
  JpM1TreeResponse,
  ProjectSummaryDto,
} from '../types/auth';
import {
  formatWorkspaceBytes,
  ModuleWorkspaceLayout,
  PendingWorkspaceCommit,
  WorkspaceDocumentRow,
  WorkspacePreviewState,
  WorkspaceTreeNode,
} from './ModuleWorkspaceLayout';

interface JpModule1ViewProps {
  project: ProjectSummaryDto;
  onBack: () => void;
}

export function JpModule1View({ project, onBack }: JpModule1ViewProps) {
  const [tree, setTree] = useState<JpM1TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['m1-jp', 'm1-1-toc', 'm1-13-other', 'm1-13-4-1-pmda']));
  const [selectedId, setSelectedId] = useState<string | null>('m1-0-cover');
  const [uploading, setUploading] = useState(false);

  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReplaceDocId, setPendingReplaceDocId] = useState<string | null>(null);

  const [preview, setPreview] = useState<WorkspacePreviewState | null>(null);
  const [pendingCommit, setPendingCommit] = useState<PendingWorkspaceCommit | null>(null);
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
    return () => {
      if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl);
    };
  }, [project.id]);

  const { workspaceNodes, elementById, childrenMap } = useMemo(() => {
    const nodes: WorkspaceTreeNode[] = [];
    const byId = new Map<string, JpM1ElementNodeDto>();
    const cMap = new Map<string, JpM1ElementNodeDto[]>();
    if (!tree) return { workspaceNodes: nodes, elementById: byId, childrenMap: cMap };

    for (const el of tree.elements) {
      byId.set(el.ectdElementId, el);
      nodes.push({
        id: el.ectdElementId,
        sectionLabel: el.sectionNumber,
        title: el.displayLabel,
        parentId: el.parentElementId,
        leavesType: el.leavesType,
        status: el.status,
        documentCount: el.documentCount,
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
      if (
        el.ectdElementId.toLowerCase().includes(q) ||
        el.displayLabel.toLowerCase().includes(q) ||
        el.sectionNumber.toLowerCase().includes(q)
      ) {
        let curr: JpM1ElementNodeDto | undefined = el;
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

  const stageUploadFiles = (elementId: string, files: File[]) => {
    if (files.length === 0) return;
    setError('');
    setSuccessMsg('');
    setPendingCommit({
      id: `upload-${elementId}-${Date.now()}`,
      type: 'UPLOAD',
      title: `Stage Upload to ${elementId}`,
      summary: `${files.length} file(s): ${files.map((f) => f.name).join(', ')}`,
      onCommit: async (remark) => {
        try {
          setUploading(true);
          setError('');
          setSuccessMsg('');
          const uploaded = await api.uploadJpM1Files(project.id, elementId, files, remark);
          setPendingCommit(null);
          setSuccessMsg(`Uploaded ${uploaded.length} file(s) to ${elementId} — Remark: "${remark}"`);
          await loadTree();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Japan Module 1 upload failed');
          throw err;
        } finally {
          setUploading(false);
        }
      },
    });
  };

  const handlePreviewDoc = async (doc: WorkspaceDocumentRow) => {
    try {
      setError('');
      if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl);
      const blob = await api.downloadJpM1DocumentBlob(project.id, doc.documentId, true);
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
      const blob = await api.downloadJpM1DocumentBlob(project.id, doc.documentId, false);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download document');
    }
  };

  const handleViewVersions = async (doc: WorkspaceDocumentRow) => {
    try {
      const versions = await api.getJpM1DocumentVersions(project.id, doc.documentId);
      setVersionsModal({ filename: doc.name, versions });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load version history');
    }
  };

  const handleDeleteDoc = (doc: WorkspaceDocumentRow) => {
    setError('');
    setSuccessMsg('');
    setPendingCommit({
      id: `delete-${doc.documentId}-${Date.now()}`,
      type: 'DELETE',
      title: `Stage Japan Document Deletion`,
      summary: `Delete "${doc.name}" (v${doc.version}) from ${selectedId}`,
      isDestructive: true,
      onCommit: async (remark) => {
        try {
          setError('');
          setSuccessMsg('');
          await api.deleteJpM1Document(project.id, doc.documentId, remark);
          if (preview?.doc.documentId === doc.documentId) {
            URL.revokeObjectURL(preview.blobUrl);
            setPreview(null);
          }
          setPendingCommit(null);
          setSuccessMsg(`Deleted ${doc.name} — Remark: "${remark}"`);
          await loadTree();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to delete document');
          throw err;
        }
      },
    });
  };

  const handleReviewDoc = (doc: WorkspaceDocumentRow) => {
    setError('');
    setSuccessMsg('');
    setPendingCommit({
      id: `review-${doc.documentId}-${Date.now()}`,
      type: 'REVIEW',
      title: `Review / Update Status`,
      summary: `Document "${doc.name}" (v${doc.version}, current: ${doc.reviewStatus})`,
      initialStatus: doc.reviewStatus,
      onCommit: async (remark, reviewStatus) => {
        const nextStatus = reviewStatus || doc.reviewStatus;
        try {
          setError('');
          setSuccessMsg('');
          const updated = await api.updateJpM1DocumentStatus(project.id, doc.documentId, nextStatus, remark);
          setPendingCommit(null);
          setSuccessMsg(`Updated "${updated.originalFilename}" status to ${updated.documentStatus} — Remark: "${remark}"`);
          await loadTree();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Status update failed');
          throw err;
        }
      },
    });
  };

  const banners = (
    <>
      {tree && !tree.googleDriveConfigured && (
        <div style={{ padding: '8px 12px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>
          Google Drive OAuth2 is not configured on the server; files are using local fallback storage.
        </div>
      )}
      {error && <div style={{ padding: '8px 12px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>{error}</div>}
      {successMsg && <div style={{ padding: '8px 12px', background: '#ecfdf5', color: '#065f46', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>{successMsg}</div>}
    </>
  );

  const containerSummary = selectedElement && selectedElement.leavesType === 'NO' ? (
    <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '14px', background: '#f8fafc' }}>
      <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '10px' }}>
        Child Elements ({(childrenMap.get(selectedElement.ectdElementId) || []).length})
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '8px' }}>
        {(childrenMap.get(selectedElement.ectdElementId) || []).map((ch) => (
          <button
            key={ch.ectdElementId}
            type="button"
            onClick={() => {
              setExpandedIds((prev) => new Set(prev).add(selectedElement.ectdElementId));
              setSelectedId(ch.ectdElementId);
              setPreview(null);
              setPendingCommit(null);
            }}
            style={{ textAlign: 'left', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', cursor: 'pointer' }}
          >
            <div style={{ fontSize: '12px', fontWeight: 600 }}>{ch.sectionNumber} {ch.displayLabel}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '2px' }}>
              {ch.ectdElementId} · {ch.leavesType === 'NO' ? 'Folder' : `${ch.documentCount} docs`}
            </div>
          </button>
        ))}
      </div>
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
        onChange={(e) => {
          if (selectedId && e.target.files) {
            stageUploadFiles(selectedId, Array.from(e.target.files));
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
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file || !pendingReplaceDocId) return;
          const targetDocId = pendingReplaceDocId;
          const targetDoc = documents.find((d) => d.documentId === targetDocId);
          setError('');
          setSuccessMsg('');
          setPendingCommit({
            id: `replace-${targetDocId}-${Date.now()}`,
            type: 'REPLACE',
            title: `Stage Japan Document Replacement`,
            summary: `Replace "${targetDoc?.name || targetDocId}" with "${file.name}"`,
            onCommit: async (remark) => {
              try {
                setError('');
                setSuccessMsg('');
                const updated = await api.replaceJpM1Document(project.id, targetDocId, file, remark);
                setPendingCommit(null);
                setSuccessMsg(`Replaced with v${updated.documentVersion}: ${updated.originalFilename} — Remark: "${remark}"`);
                await loadTree();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Replace failed');
                throw err;
              }
            },
          });
        }}
      />

      <ModuleWorkspaceLayout
        title={`Module 1 – Japan (PMDA): ${project.projectName}`}
        subtitle={`${project.projectCode} · ${tree?.specificationLabel || project.templateName} · Seq ${tree?.sequenceNumber || '0000'} · ${tree?.completedLeaves ?? 0}/${tree?.totalLeaves ?? 0} leaves`}
        onBack={onBack}
        banners={banners}
        loading={loading}
        nodes={workspaceNodes}
        selectedNodeId={selectedId}
        onSelectNode={(id) => {
          setSelectedId(id);
          setPreview(null);
          setPendingCommit(null);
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
        onCollapseAll={() => setExpandedIds(new Set(['m1-jp']))}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        visibleNodeIds={visibleNodeIds}
        selectedNode={selectedWorkspaceNode}
        canUploadSelected={Boolean(selectedElement && selectedElement.leavesType !== 'NO')}
        uploadingText={uploading ? 'Uploading...' : null}
        onTriggerUpload={() => multiFileInputRef.current?.click()}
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
        onReviewDoc={handleReviewDoc}
        pendingCommit={pendingCommit}
        onCancelCommit={() => setPendingCommit(null)}
        onDropFiles={(files) => selectedId && stageUploadFiles(selectedId, files)}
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
                      Uploaded by {v.uploadedByName} on {v.uploadedAt ? new Date(v.uploadedAt).toLocaleString() : '—'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc({ documentId: v.documentId, name: v.originalFilename, storedFilename: v.storedFilename, mimeType: v.mimeType, fileSize: v.fileSize, uploadedByName: v.uploadedByName, uploadedAt: v.uploadedAt, version: v.documentVersion, reviewStatus: v.documentStatus })}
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
    </>
  );
}
