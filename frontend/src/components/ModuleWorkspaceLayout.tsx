import { ReactNode, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Download,
  ExternalLink,
  Eye,
  FileText,
  History,
  Maximize2,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { M1DocumentStatus, M1LeavesType } from '../types/auth';

export interface WorkspaceTreeNode {
  id: string;
  sectionLabel?: string;
  title: string;
  parentId: string | null;
  leavesType: M1LeavesType;
  status: M1DocumentStatus;
  documentCount: number;
  mandatory?: boolean;
  subtitle?: string;
}

export interface WorkspaceDocumentRow {
  documentId: string;
  name: string;
  storedFilename: string;
  mimeType: string;
  fileSize: number;
  uploadedByName: string;
  uploadedAt: string;
  version: number;
  reviewStatus: M1DocumentStatus;
  extraBadges?: string[];
}

export interface WorkspacePreviewState {
  doc: WorkspaceDocumentRow;
  blobUrl: string;
  xmlText?: string;
}

export interface PendingWorkspaceCommit {
  id: string;
  type: 'UPLOAD' | 'REPLACE' | 'DELETE' | 'REVIEW';
  title: string;
  summary: string;
  isDestructive?: boolean;
  initialStatus?: M1DocumentStatus;
  onCommit: (remark: string, reviewStatus?: M1DocumentStatus) => Promise<void>;
}

interface ModuleWorkspaceLayoutProps {
  title: string;
  subtitle: string;
  onBack: () => void;
  headerActions?: ReactNode;
  banners?: ReactNode;
  loading: boolean;
  nodes: WorkspaceTreeNode[];
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
  expandedIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onExpandAll?: () => void;
  onCollapseAll?: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  visibleNodeIds: Set<string>;
  // Right panel
  selectedNode: WorkspaceTreeNode | null;
  canUploadSelected: boolean;
  uploadingText?: string | null;
  onTriggerUpload?: () => void;
  selectedHeaderActions?: ReactNode;
  leafExtraControls?: ReactNode;
  containerChildSummary?: ReactNode;
  documents: WorkspaceDocumentRow[];
  canDelete?: boolean;
  canReplace?: boolean;
  onPreviewDoc: (doc: WorkspaceDocumentRow) => void;
  onDownloadDoc: (doc: WorkspaceDocumentRow) => void;
  onReplaceDoc: (doc: WorkspaceDocumentRow) => void;
  onViewVersions: (doc: WorkspaceDocumentRow) => void;
  onReviewDoc?: (doc: WorkspaceDocumentRow) => void;
  onDeleteDoc: (doc: WorkspaceDocumentRow) => void;
  onDropFiles?: (files: File[]) => void;
  pendingCommit?: PendingWorkspaceCommit | null;
  onCancelCommit?: () => void;
  preview: WorkspacePreviewState | null;
  onClosePreview: () => void;
}

export const WORKSPACE_STATUS_BADGE: Record<M1DocumentStatus, { bg: string; color: string; label: string }> = {
  NOT_STARTED: { bg: '#f1f5f9', color: '#475569', label: 'Not Started' },
  UPLOADED: { bg: '#dcfce7', color: '#166534', label: 'Uploaded' },
  UPDATED: { bg: '#dbeafe', color: '#1e40af', label: 'Updated' },
  VALIDATION_REQUIRED: { bg: '#fef3c7', color: '#92400e', label: 'Validation Required' },
  VALIDATED: { bg: '#d1fae5', color: '#065f46', label: 'Validated' },
};

export function formatWorkspaceBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getWorkspaceFileType(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.substring(idx + 1).toUpperCase() : 'FILE';
}

export function ModuleWorkspaceLayout({
  title,
  subtitle,
  onBack,
  headerActions,
  banners,
  loading,
  nodes,
  selectedNodeId,
  onSelectNode,
  expandedIds,
  onToggleExpand,
  onExpandAll,
  onCollapseAll,
  searchQuery,
  onSearchChange,
  visibleNodeIds,
  selectedNode,
  canUploadSelected,
  uploadingText,
  onTriggerUpload,
  selectedHeaderActions,
  leafExtraControls,
  containerChildSummary,
  documents,
  canDelete = true,
  canReplace = true,
  onPreviewDoc,
  onDownloadDoc,
  onReplaceDoc,
  onViewVersions,
  onReviewDoc,
  onDeleteDoc,
  onDropFiles,
  pendingCommit,
  onCancelCommit,
  preview,
  onClosePreview,
}: ModuleWorkspaceLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pdfZoom, setPdfZoom] = useState<number | 'page-width'>('page-width');
  const [remark, setRemark] = useState('');
  const [reviewStatus, setReviewStatus] = useState<M1DocumentStatus>('VALIDATION_REQUIRED');
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [remarkError, setRemarkError] = useState('');
  const [committing, setCommitting] = useState(false);

  useEffect(() => {
    setRemark('');
    setDeleteConfirmed(false);
    setRemarkError('');
    setReviewStatus(pendingCommit?.initialStatus || 'VALIDATION_REQUIRED');
  }, [pendingCommit?.id]);

  const handleCommitSubmit = async () => {
    const trimmed = remark.trim();
    if (!trimmed) {
      setRemarkError('Reason for Change / Remarks is required before committing.');
      return;
    }
    if (pendingCommit?.isDestructive && !deleteConfirmed) {
      setRemarkError('Please confirm permanent deletion before committing.');
      return;
    }
    if (!pendingCommit) return;
    setRemarkError('');
    setCommitting(true);
    try {
      await pendingCommit.onCommit(trimmed, pendingCommit.type === 'REVIEW' ? reviewStatus : undefined);
      setRemark('');
      setDeleteConfirmed(false);
    } finally {
      setCommitting(false);
    }
  };

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 960;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    setPdfZoom('page-width');
  }, [preview?.doc.documentId]);

  const childrenMap = new Map<string, WorkspaceTreeNode[]>();
  for (const n of nodes) {
    const p = n.parentId || '__ROOT__';
    const arr = childrenMap.get(p) || [];
    arr.push(n);
    childrenMap.set(p, arr);
  }

  const renderTreeItem = (node: WorkspaceTreeNode, depth = 0) => {
    if (!visibleNodeIds.has(node.id)) return null;
    const children = childrenMap.get(node.id) || [];
    const hasChildren = children.length > 0;
    const isContainer = node.leavesType === 'NO';
    const isExpanded = expandedIds.has(node.id) || searchQuery.trim().length > 0;
    const isSelected = selectedNodeId === node.id;
    const hasDocs = node.documentCount > 0;

    return (
      <div key={node.id}>
        <div
          onClick={() => {
            onSelectNode(node.id);
            if (isMobile && !isContainer) setSidebarOpen(false);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 10px',
            paddingLeft: `${10 + depth * 14}px`,
            cursor: 'pointer',
            borderRadius: '6px',
            marginBottom: '2px',
            background: isSelected ? '#eff6ff' : 'transparent',
            borderLeft: isSelected ? '3px solid #0f4c81' : '3px solid transparent',
            color: isSelected ? '#0f4c81' : 'var(--text)',
          }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleExpand(node.id);
              }}
              style={{
                border: 'none',
                background: 'none',
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
                color: 'var(--text-muted)',
                flexShrink: 0,
              }}
            >
              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
          ) : (
            <span
              title={hasDocs ? 'Documents uploaded' : 'No documents'}
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '999px',
                background: hasDocs ? '#16a34a' : '#cbd5e1',
                flexShrink: 0,
                marginLeft: '3px',
                marginRight: '4px',
              }}
            />
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: isSelected || isContainer ? 700 : 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={`${node.sectionLabel ? node.sectionLabel + ' ' : ''}${node.title} (${node.id})`}
            >
              {node.sectionLabel ? `${node.sectionLabel} ` : ''}
              {node.title}
            </div>
            <div
              style={{
                fontSize: '10px',
                color: 'var(--text-muted)',
                fontFamily: 'monospace',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {node.id}
            </div>
          </div>

          {!isContainer && (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: '999px',
                background: hasDocs ? '#dcfce7' : '#f1f5f9',
                color: hasDocs ? '#166534' : '#64748b',
                flexShrink: 0,
              }}
            >
              {node.documentCount}
            </span>
          )}
        </div>
        {hasChildren && isExpanded && children.map((ch) => renderTreeItem(ch, depth + 1))}
      </div>
    );
  };

  const rootNodes = childrenMap.get('__ROOT__') || [];
  const selectedStatus = selectedNode ? WORKSPACE_STATUS_BADGE[selectedNode.status] : null;
  const zoomParam = pdfZoom === 'page-width' ? 'page-width' : `${pdfZoom}`;

  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid var(--border)',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Workspace Header */}
      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid var(--border)',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 10px',
              borderRadius: '7px',
              border: '1px solid var(--border)',
              background: '#fff',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            <ArrowLeft size={13} /> Projects
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? 'Collapse Module Structure' : 'Expand Module Structure'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 10px',
              borderRadius: '7px',
              border: '1px solid var(--border)',
              background: '#f8fafc',
              fontSize: '12px',
              fontWeight: 600,
            }}
          >
            {isMobile ? <Menu size={14} /> : sidebarOpen ? <PanelLeftClose size={14} /> : <PanelLeftOpen size={14} />}
            <span>{sidebarOpen ? 'Hide Structure' : 'Module Structure'}</span>
          </button>

          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, lineHeight: 1.2 }}>{title}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{subtitle}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {headerActions}
        </div>
      </div>

      {banners && <div style={{ padding: '10px 18px 0 18px' }}>{banners}</div>}

      {/* Split Panel Body */}
      <div
        style={{
          display: 'flex',
          position: 'relative',
          height: isMobile ? 'auto' : 'calc(100vh - 220px)',
          minHeight: '560px',
        }}
      >
        {/* Left Panel: Module Structure */}
        {sidebarOpen && (
          <aside
            style={{
              width: isMobile ? '100%' : '330px',
              maxWidth: isMobile ? '100%' : '330px',
              flexShrink: 0,
              borderRight: isMobile ? 'none' : '1px solid var(--border)',
              borderBottom: isMobile ? '1px solid var(--border)' : 'none',
              background: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              height: isMobile ? '320px' : '100%',
            }}
          >
            <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-muted)' }}>
                  Module Structure
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {onExpandAll && (
                    <button type="button" onClick={onExpandAll} style={{ border: 'none', background: 'none', fontSize: '11px', color: '#0f4c81', fontWeight: 600, padding: 0 }}>
                      Expand
                    </button>
                  )}
                  {onCollapseAll && (
                    <button type="button" onClick={onCollapseAll} style={{ border: 'none', background: 'none', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, padding: 0 }}>
                      Collapse
                    </button>
                  )}
                </div>
              </div>
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: '9px', top: '9px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search element ID or name..."
                  style={{
                    width: '100%',
                    padding: '6px 8px 6px 28px',
                    borderRadius: '6px',
                    border: '1px solid var(--border)',
                    fontSize: '12px',
                    background: '#fff',
                  }}
                />
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '8px' }}>
              {loading ? (
                <div style={{ padding: '20px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                  Loading hierarchy...
                </div>
              ) : (
                rootNodes.map((n) => renderTreeItem(n, 0))
              )}
            </div>
          </aside>
        )}

        {/* Right Panel: Document Workspace */}
        <main
          style={{
            flex: 1,
            minWidth: 0,
            overflowY: 'auto',
            padding: '18px 20px',
            background: '#fff',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {!selectedNode ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
              Select any element from the <strong>Module Structure</strong> on the left to view or manage its documents.
            </div>
          ) : (
            <>
              {/* Selected Element Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '12px',
                  paddingBottom: '12px',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h2 style={{ fontSize: '17px', fontWeight: 700, margin: 0 }}>
                      {selectedNode.sectionLabel ? `${selectedNode.sectionLabel} ` : ''}
                      {selectedNode.title}
                    </h2>
                    {selectedNode.mandatory && (
                      <span style={{ padding: '2px 7px', borderRadius: '999px', fontSize: '10px', fontWeight: 700, background: '#fee2e2', color: '#991b1b' }}>
                        MANDATORY
                      </span>
                    )}
                    {selectedStatus && (
                      <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, background: selectedStatus.bg, color: selectedStatus.color }}>
                        {selectedStatus.label}
                      </span>
                    )}
                  </div>
                  <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '12px', color: 'var(--text-muted)' }}>
                    <code style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#334155' }}>
                      {selectedNode.id}
                    </code>
                    {selectedNode.leavesType !== 'NO' && (
                      <span>
                        Documents: <strong>{selectedNode.documentCount}</strong>
                      </span>
                    )}
                    {selectedNode.subtitle && <span>{selectedNode.subtitle}</span>}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selectedHeaderActions}
                  {canUploadSelected && onTriggerUpload && (
                    <button
                      type="button"
                      disabled={Boolean(uploadingText)}
                      onClick={onTriggerUpload}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        background: 'var(--primary)',
                        color: '#fff',
                        fontSize: '13px',
                        fontWeight: 600,
                      }}
                    >
                      <Upload size={14} /> {uploadingText || 'Upload Files'}
                    </button>
                  )}
                </div>
              </div>

              {/* Embedded PDF / XML Preview Pane */}
              {preview && (
                <div
                  style={{
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    background: '#f8fafc',
                    minHeight: '480px',
                  }}
                >
                  <div
                    style={{
                      padding: '8px 12px',
                      background: '#f1f5f9',
                      borderBottom: '1px solid #cbd5e1',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700 }}>
                      <FileText size={15} color="#0f4c81" />
                      <span>{preview.doc.name}</span>
                      <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>
                        (v{preview.doc.version})
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {!preview.xmlText && (
                        <>
                          <button
                            type="button"
                            title="Zoom Out"
                            onClick={() => setPdfZoom((z) => Math.max(50, (typeof z === 'number' ? z : 100) - 25))}
                            style={{ padding: '4px 7px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff' }}
                          >
                            <ZoomOut size={13} />
                          </button>
                          <span style={{ fontSize: '11px', fontWeight: 600, minWidth: '48px', textAlign: 'center' }}>
                            {pdfZoom === 'page-width' ? 'Fit' : `${pdfZoom}%`}
                          </span>
                          <button
                            type="button"
                            title="Zoom In"
                            onClick={() => setPdfZoom((z) => Math.min(200, (typeof z === 'number' ? z : 100) + 25))}
                            style={{ padding: '4px 7px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff' }}
                          >
                            <ZoomIn size={13} />
                          </button>
                          <button
                            type="button"
                            title="Fit to Width"
                            onClick={() => setPdfZoom('page-width')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff', fontSize: '11px', fontWeight: 600 }}
                          >
                            <Maximize2 size={12} /> Fit Width
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => window.open(preview.blobUrl, '_blank', 'noopener,noreferrer')}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff', fontSize: '11px', fontWeight: 600 }}
                      >
                        <ExternalLink size={12} /> New Tab
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadDoc(preview.doc)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px', borderRadius: '5px', border: '1px solid var(--border)', background: '#fff', fontSize: '11px', fontWeight: 600 }}
                      >
                        <Download size={12} /> Download
                      </button>
                      <button
                        type="button"
                        onClick={onClosePreview}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 9px', borderRadius: '5px', border: 'none', background: '#0f4c81', color: '#fff', fontSize: '11px', fontWeight: 600 }}
                      >
                        <X size={12} /> Close Preview
                      </button>
                    </div>
                  </div>

                  {preview.xmlText !== undefined ? (
                    <pre
                      style={{
                        margin: 0,
                        padding: '14px',
                        fontSize: '12px',
                        overflow: 'auto',
                        maxHeight: '520px',
                        background: '#0f172a',
                        color: '#e2e8f0',
                      }}
                    >
                      {preview.xmlText}
                    </pre>
                  ) : (
                    <iframe
                      key={`${preview.doc.documentId}-${zoomParam}`}
                      title={preview.doc.name}
                      src={`${preview.blobUrl}#zoom=${zoomParam}&toolbar=1`}
                      style={{ width: '100%', height: '540px', border: 'none', background: '#525659' }}
                    />
                  )}
                </div>
              )}

              {/* Container View vs Leaf Workspace */}
              {selectedNode.leavesType === 'NO' ? (
                containerChildSummary || (
                  <div style={{ padding: '18px', borderRadius: '8px', border: '1px solid var(--border)', background: '#f8fafc', fontSize: '13px', color: 'var(--text-muted)' }}>
                    This is a container section. Select a child element from the Module Structure on the left to upload or view documents.
                  </div>
                )
              ) : (
                <>
                  {leafExtraControls}

                  {pendingCommit && (
                    <div
                      style={{
                        border: pendingCommit.isDestructive ? '1px solid #fca5a5' : '1px solid #93c5fd',
                        background: pendingCommit.isDestructive ? '#fef2f2' : '#eff6ff',
                        borderRadius: '10px',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: pendingCommit.isDestructive ? '#991b1b' : '#0f4c81' }}>
                            {pendingCommit.title}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {pendingCommit.summary}
                          </div>
                        </div>
                        {onCancelCommit && (
                          <button
                            type="button"
                            onClick={onCancelCommit}
                            style={{ border: 'none', background: 'none', color: 'var(--text-muted)', padding: '2px' }}
                            title="Cancel pending change"
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>

                      {pendingCommit.type === 'REVIEW' && (
                        <div>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                            Target Review Status *
                          </label>
                          <select
                            value={reviewStatus}
                            onChange={(e) => setReviewStatus(e.target.value as M1DocumentStatus)}
                            style={{ width: '100%', maxWidth: '320px', padding: '7px 9px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}
                          >
                            <option value="VALIDATION_REQUIRED">Submit for Review (Validation Required)</option>
                            <option value="VALIDATED">Approve / Validated</option>
                            <option value="UPDATED">Return for Update (Updated)</option>
                          </select>
                        </div>
                      )}

                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <label style={{ fontSize: '12px', fontWeight: 700 }}>
                            Reason for Change / Remarks <span style={{ color: '#dc2626' }}>*</span>
                          </label>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            {remark.trim().length} / 500
                          </span>
                        </div>
                        <textarea
                          rows={3}
                          maxLength={500}
                          value={remark}
                          onChange={(e) => {
                            setRemark(e.target.value);
                            if (remarkError && e.target.value.trim()) setRemarkError('');
                          }}
                          placeholder="Enter the regulatory reason or comment for this change (mandatory)..."
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: remarkError ? '1px solid #dc2626' : '1px solid var(--border)',
                            fontSize: '13px',
                            background: '#fff',
                            fontFamily: 'inherit',
                          }}
                        />
                        {remarkError && (
                          <div style={{ fontSize: '12px', color: '#dc2626', marginTop: '4px', fontWeight: 600 }}>
                            {remarkError}
                          </div>
                        )}
                      </div>

                      {pendingCommit.isDestructive && (
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#991b1b', fontWeight: 600, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={deleteConfirmed}
                            onChange={(e) => setDeleteConfirmed(e.target.checked)}
                          />
                          Confirm permanent deletion of this document (audit log will be preserved).
                        </label>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        {onCancelCommit && (
                          <button
                            type="button"
                            disabled={committing}
                            onClick={onCancelCommit}
                            style={{ padding: '7px 14px', borderRadius: '7px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={committing || remark.trim().length === 0 || (pendingCommit.isDestructive && !deleteConfirmed)}
                          onClick={handleCommitSubmit}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '7px 14px',
                            borderRadius: '7px',
                            border: 'none',
                            background: pendingCommit.isDestructive ? '#dc2626' : '#0f4c81',
                            color: '#fff',
                            fontSize: '12px',
                            fontWeight: 600,
                            opacity: committing || remark.trim().length === 0 || (pendingCommit.isDestructive && !deleteConfirmed) ? 0.55 : 1,
                          }}
                        >
                          <CheckCircle2 size={14} /> {committing ? 'Committing...' : 'Commit Changes'}
                        </button>
                      </div>
                    </div>
                  )}

                  {onDropFiles && onTriggerUpload && (
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        const files = Array.from(e.dataTransfer.files);
                        if (files.length > 0) onDropFiles(files);
                      }}
                      onClick={onTriggerUpload}
                      style={{
                        padding: '14px',
                        borderRadius: '8px',
                        border: dragOver ? '2px dashed #0f4c81' : '1px dashed #cbd5e1',
                        background: dragOver ? '#eff6ff' : '#fafafa',
                        textAlign: 'center',
                        cursor: 'pointer',
                        fontSize: '12px',
                        color: 'var(--text-muted)',
                      }}
                    >
                      Drag and drop PDF/XML files here, or <strong>click to select multiple files</strong> (existing documents will be preserved).
                    </div>
                  )}

                  {/* Documents Table */}
                  <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '8px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                      <thead>
                        <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                          <th style={{ padding: '9px 10px' }}>Document Name</th>
                          <th style={{ padding: '9px 10px' }}>File Type</th>
                          <th style={{ padding: '9px 10px' }}>File Size</th>
                          <th style={{ padding: '9px 10px' }}>Uploaded By</th>
                          <th style={{ padding: '9px 10px' }}>Upload Date</th>
                          <th style={{ padding: '9px 10px' }}>Version</th>
                          <th style={{ padding: '9px 10px' }}>Review Status</th>
                          <th style={{ padding: '9px 10px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {documents.length === 0 ? (
                          <tr>
                            <td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                              No documents uploaded for this element yet.
                            </td>
                          </tr>
                        ) : (
                          documents.map((doc) => {
                            const st = WORKSPACE_STATUS_BADGE[doc.reviewStatus];
                            return (
                              <tr key={doc.documentId} style={{ borderBottom: '1px solid var(--border)' }}>
                                <td style={{ padding: '9px 10px', fontWeight: 600 }}>
                                  <button
                                    type="button"
                                    onClick={() => onPreviewDoc(doc)}
                                    style={{
                                      border: 'none',
                                      background: 'none',
                                      padding: 0,
                                      color: '#0f4c81',
                                      fontWeight: 600,
                                      fontSize: '12px',
                                      textAlign: 'left',
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {doc.name}
                                  </button>
                                  {doc.extraBadges && doc.extraBadges.length > 0 && (
                                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                      {doc.extraBadges.join(' · ')}
                                    </div>
                                  )}
                                </td>
                                <td style={{ padding: '9px 10px' }}>{getWorkspaceFileType(doc.name)}</td>
                                <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>{formatWorkspaceBytes(doc.fileSize)}</td>
                                <td style={{ padding: '9px 10px' }}>{doc.uploadedByName}</td>
                                <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                                  {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleString() : '—'}
                                </td>
                                <td style={{ padding: '9px 10px' }}>v{doc.version}</td>
                                <td style={{ padding: '9px 10px' }}>
                                  <span style={{ padding: '2px 7px', borderRadius: '999px', fontSize: '10px', fontWeight: 600, background: st.bg, color: st.color }}>
                                    {st.label}
                                  </span>
                                </td>
                                <td style={{ padding: '9px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                  <div style={{ display: 'inline-flex', gap: '4px' }}>
                                    <button type="button" title="Open / View" onClick={() => onPreviewDoc(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}>
                                      <Eye size={12} />
                                    </button>
                                    <button type="button" title="Download" onClick={() => onDownloadDoc(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}>
                                      <Download size={12} />
                                    </button>
                                    {canReplace && (
                                      <button type="button" title="Replace (New Version)" onClick={() => onReplaceDoc(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}>
                                        <RefreshCw size={12} />
                                      </button>
                                    )}
                                    {onReviewDoc && (
                                      <button type="button" title="Review / Update Status" onClick={() => onReviewDoc(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#0f4c81' }}>
                                        <ClipboardCheck size={12} />
                                      </button>
                                    )}
                                    <button type="button" title="Version History" onClick={() => onViewVersions(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid var(--border)', background: '#fff' }}>
                                      <History size={12} />
                                    </button>
                                    {canDelete && (
                                      <button type="button" title="Delete" onClick={() => onDeleteDoc(doc)} style={{ padding: '4px 7px', borderRadius: '4px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c' }}>
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
