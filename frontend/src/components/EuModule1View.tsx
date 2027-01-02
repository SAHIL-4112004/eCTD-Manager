import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FileCode2, Plus, X } from 'lucide-react';
import { api } from '../api/client';
import {
  EuEnvelope,
  EuM1DocumentDto,
  EuM1ElementNodeDto,
  EuM1TreeResponse,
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

interface EuModule1ViewProps {
  project: ProjectSummaryDto;
  onBack: () => void;
}

const EU_COUNTRIES = [
  { code: 'ema', label: 'ema — EMA (Centralised)' },
  { code: 'common', label: 'common — All countries (MRP/DCP)' },
  { code: 'at', label: 'at — Austria' },
  { code: 'be', label: 'be — Belgium' },
  { code: 'bg', label: 'bg — Bulgaria' },
  { code: 'cy', label: 'cy — Cyprus' },
  { code: 'cz', label: 'cz — Czech Republic' },
  { code: 'de', label: 'de — Germany' },
  { code: 'dk', label: 'dk — Denmark' },
  { code: 'edqm', label: 'edqm — EDQM' },
  { code: 'ee', label: 'ee — Estonia' },
  { code: 'el', label: 'el — Greece' },
  { code: 'es', label: 'es — Spain' },
  { code: 'fi', label: 'fi — Finland' },
  { code: 'fr', label: 'fr — France' },
  { code: 'hr', label: 'hr — Croatia' },
  { code: 'hu', label: 'hu — Hungary' },
  { code: 'ie', label: 'ie — Ireland' },
  { code: 'is', label: 'is — Iceland' },
  { code: 'it', label: 'it — Italy' },
  { code: 'li', label: 'li — Liechtenstein' },
  { code: 'lt', label: 'lt — Lithuania' },
  { code: 'lu', label: 'lu — Luxembourg' },
  { code: 'lv', label: 'lv — Latvia' },
  { code: 'mt', label: 'mt — Malta' },
  { code: 'nl', label: 'nl — Netherlands' },
  { code: 'no', label: 'no — Norway' },
  { code: 'pl', label: 'pl — Poland' },
  { code: 'pt', label: 'pt — Portugal' },
  { code: 'ro', label: 'ro — Romania' },
  { code: 'se', label: 'se — Sweden' },
  { code: 'si', label: 'si — Slovenia' },
  { code: 'sk', label: 'sk — Slovakia' },
  { code: 'xi', label: 'xi — UK Northern Ireland' },
];

const EU_LANGUAGES = [
  { code: 'en', label: 'en — English' }, { code: 'bg', label: 'bg — Bulgarian' },
  { code: 'cs', label: 'cs — Czech' }, { code: 'da', label: 'da — Danish' },
  { code: 'de', label: 'de — German' }, { code: 'el', label: 'el — Greek' },
  { code: 'es', label: 'es — Spanish' }, { code: 'et', label: 'et — Estonian' },
  { code: 'fi', label: 'fi — Finnish' }, { code: 'fr', label: 'fr — French' },
  { code: 'ga', label: 'ga — Irish' }, { code: 'hr', label: 'hr — Croatian' },
  { code: 'hu', label: 'hu — Hungarian' }, { code: 'is', label: 'is — Icelandic' },
  { code: 'it', label: 'it — Italian' }, { code: 'lt', label: 'lt — Lithuanian' },
  { code: 'lv', label: 'lv — Latvian' }, { code: 'mt', label: 'mt — Maltese' },
  { code: 'nl', label: 'nl — Dutch' }, { code: 'no', label: 'no — Norwegian' },
  { code: 'pl', label: 'pl — Polish' }, { code: 'pt', label: 'pt — Portuguese' },
  { code: 'ro', label: 'ro — Romanian' }, { code: 'sk', label: 'sk — Slovakian' },
  { code: 'sl', label: 'sl — Slovenian' }, { code: 'sv', label: 'sv — Swedish' },
];

const EU_PIDOC_TYPES = [
  { code: 'spc', label: 'spc — Summary of Product Characteristics' },
  { code: 'annex2', label: 'annex2 — Annex II' },
  { code: 'outer', label: 'outer — Outer packaging' },
  { code: 'interpack', label: 'interpack — Intermediate packaging' },
  { code: 'impack', label: 'impack — Immediate packaging' },
  { code: 'other', label: 'other — Other product information' },
  { code: 'pl', label: 'pl — Package leaflet' },
  { code: 'combined', label: 'combined — Combined (spc+annex2+labelling+pl)' },
];

const EU_AGENCIES = [
  'EU-EMA', 'EU-EDQM', 'AT-BASG', 'BE-FAMHP', 'BG-BDA', 'CY-PHS', 'CZ-SUKL',
  'DE-BFARM', 'DE-PEI', 'DK-DKMA', 'EE-SAM', 'EL-EOF', 'ES-AEMPS', 'FI-FIMEA',
  'FR-ANSM', 'HR-HALMED', 'HU-OGYI', 'IE-HPRA', 'IS-IMCA', 'IT-AIFA', 'LI-LLV',
  'LT-SMCA', 'LU-MINSANT', 'LV-ZVA', 'MT-MEDAUTH', 'NL-MEB', 'NO-NOMA', 'PL-URPL',
  'PT-INFARMED', 'RO-ANMMD', 'SE-MPA', 'SI-JAZMP', 'SK-SIDC', 'UK-MHRA',
];

const EU_SUBMISSION_TYPES = [
  'maa', 'var-type1a', 'var-type1ain', 'var-type1b', 'var-type2', 'var-nat',
  'extension', 'rup', 'psur', 'psusa', 'rmp', 'renewal', 'pam-sob', 'pam-anx',
  'pam-mea', 'pam-leg', 'pam-sda', 'pam-capa', 'pam-p45', 'pam-p46', 'pam-paes',
  'pam-rec', 'pass107n', 'pass107q', 'asmf', 'pmf', 'referral-20', 'referral-294',
  'referral-29p', 'referral-30', 'referral-31', 'referral-35', 'referral-5-3',
  'referral-107i', 'referral-16c1c', 'referral-16c4', 'annual-reassessment', 'usr',
  'clin-data-pub-rp', 'clin-data-pub-fv', 'paed-7-8-30', 'paed-29', 'paed-45',
  'paed-46', 'article-58', 'notification-61-3', 'transfer-ma', 'lifting-suspension',
  'withdrawal', 'cep', 'article-18', 'none',
];

const EU_SUBMISSION_UNIT_TYPES = [
  'initial', 'validation-response', 'response', 'additional-info',
  'closing', 'consolidating', 'corrigendum', 'reformat', 're-examination',
];

export function EuModule1View({ project, onBack }: EuModule1ViewProps) {
  const [tree, setTree] = useState<EuM1TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['m1-3-pi', 'm1-4-expert']));
  const [selectedKey, setSelectedKey] = useState<string | null>('m1-0-cover');
  const [uploading, setUploading] = useState(false);

  const [leafMeta, setLeafMeta] = useState<Record<string, { countryCode: string; languageCode: string; pidocType: string; leafTitle: string }>>({});
  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReplaceDocId, setPendingReplaceDocId] = useState<string | null>(null);

  const [preview, setPreview] = useState<WorkspacePreviewState | null>(null);
  const [pendingCommit, setPendingCommit] = useState<PendingWorkspaceCommit | null>(null);
  const [versionsModal, setVersionsModal] = useState<{ filename: string; versions: EuM1DocumentDto[] } | null>(null);

  const [showEnvelopeModal, setShowEnvelopeModal] = useState(false);
  const [envCountry, setEnvCountry] = useState('ema');
  const [envAgency, setEnvAgency] = useState('EU-EMA');
  const [envProcedure, setEnvProcedure] = useState('centralised');
  const [envSubmissionType, setEnvSubmissionType] = useState('maa');
  const [envSubmissionMode, setEnvSubmissionMode] = useState('');
  const [envSubmissionNumber, setEnvSubmissionNumber] = useState('');
  const [envTracking, setEnvTracking] = useState(project.euProcedureNumber || '');
  const [envUnitType, setEnvUnitType] = useState('initial');
  const [envApplicant, setEnvApplicant] = useState(project.euMah || '');
  const [envInventedName, setEnvInventedName] = useState(project.euProductName || '');
  const [envInn, setEnvInn] = useState(project.euInn || '');
  const [envSequence, setEnvSequence] = useState(project.euSequenceNumber || '0000');
  const [envRelatedSeq, setEnvRelatedSeq] = useState(project.euRelatedSequence || '0000');
  const [envDescription, setEnvDescription] = useState('');
  const [savingEnv, setSavingEnv] = useState(false);

  const loadTree = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getEuM1Tree(project.id);
      setTree(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load EU Module 1 hierarchy');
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

  const { workspaceNodes, elementByKey, childrenMap } = useMemo(() => {
    const nodes: WorkspaceTreeNode[] = [];
    const byKey = new Map<string, EuM1ElementNodeDto>();
    const cMap = new Map<string, EuM1ElementNodeDto[]>();
    if (!tree) return { workspaceNodes: nodes, elementByKey: byKey, childrenMap: cMap };

    for (const el of tree.elements) {
      byKey.set(el.elementKey, el);
      nodes.push({
        id: el.elementKey,
        sectionLabel: el.sectionNumber,
        title: el.displayLabel,
        parentId: el.parentKey,
        leavesType: el.leavesType,
        status: el.status,
        documentCount: el.documentCount,
        mandatory: el.mandatory,
        subtitle: `m1/eu/${el.folderPath}${el.filePattern ? ` · ${el.filePattern}` : ''}`,
      });
      const p = el.parentKey || '__ROOT__';
      const arr = cMap.get(p) || [];
      arr.push(el);
      cMap.set(p, arr);
    }
    return { workspaceNodes: nodes, elementByKey: byKey, childrenMap: cMap };
  }, [tree]);

  const visibleNodeIds = useMemo(() => {
    if (!tree) return new Set<string>();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return new Set(tree.elements.map((e) => e.elementKey));
    const matched = new Set<string>();
    for (const el of tree.elements) {
      if (
        el.sectionNumber.toLowerCase().includes(q) ||
        el.displayLabel.toLowerCase().includes(q) ||
        el.xmlElementName.toLowerCase().includes(q) ||
        el.folderPath.toLowerCase().includes(q)
      ) {
        let curr: EuM1ElementNodeDto | undefined = el;
        while (curr) {
          matched.add(curr.elementKey);
          curr = curr.parentKey ? elementByKey.get(curr.parentKey) : undefined;
        }
      }
    }
    return matched;
  }, [tree, searchQuery, elementByKey]);

  const selectedElement = selectedKey ? elementByKey.get(selectedKey) || null : null;
  const selectedWorkspaceNode = workspaceNodes.find((n) => n.id === selectedKey) || null;

  const documents: WorkspaceDocumentRow[] = useMemo(() => {
    if (!selectedElement) return [];
    return selectedElement.documents.map((d) => {
      const badges: string[] = [];
      if (d.countryCode) badges.push(`CC: ${d.countryCode}`);
      if (d.languageCode) badges.push(`LL: ${d.languageCode}`);
      if (d.pidocType) badges.push(`Type: ${d.pidocType}`);
      if (d.checksum) badges.push(`MD5: ${d.checksum.slice(0, 10)}…`);
      return {
        documentId: d.documentId,
        name: d.storedFilename,
        storedFilename: d.storedFilename,
        mimeType: d.mimeType,
        fileSize: d.fileSize,
        uploadedByName: d.uploadedByName,
        uploadedAt: d.uploadedAt,
        version: d.documentVersion,
        reviewStatus: d.documentStatus,
        extraBadges: badges,
      };
    });
  }, [selectedElement]);

  const getMeta = (el: EuM1ElementNodeDto) => {
    const existing = leafMeta[el.elementKey];
    const defaultCountry = tree?.envelopes?.[0]?.country || 'ema';
    return {
      countryCode: existing?.countryCode ?? (el.countryRequired ? defaultCountry : ''),
      languageCode: existing?.languageCode ?? (el.languageRequired ? 'en' : ''),
      pidocType: existing?.pidocType ?? (el.pidocRequired ? 'spc' : ''),
      leafTitle: existing?.leafTitle ?? '',
    };
  };

  const updateMeta = (elementKey: string, patch: Partial<{ countryCode: string; languageCode: string; pidocType: string; leafTitle: string }>) => {
    setLeafMeta((prev) => ({
      ...prev,
      [elementKey]: {
        countryCode: prev[elementKey]?.countryCode ?? (tree?.envelopes?.[0]?.country || 'ema'),
        languageCode: prev[elementKey]?.languageCode ?? 'en',
        pidocType: prev[elementKey]?.pidocType ?? 'spc',
        leafTitle: prev[elementKey]?.leafTitle ?? '',
        ...patch,
      },
    }));
  };

  const stageUploadFiles = (el: EuM1ElementNodeDto, files: File[]) => {
    if (files.length === 0) return;
    const meta = getMeta(el);
    setError('');
    setSuccessMsg('');
    setPendingCommit({
      id: `upload-${el.elementKey}-${Date.now()}`,
      type: 'UPLOAD',
      title: `Stage Upload to ${el.sectionNumber} ${el.displayLabel}`,
      summary: `${files.length} file(s): ${files.map((f) => f.name).join(', ')}`,
      onCommit: async (remark) => {
        try {
          setUploading(true);
          setError('');
          setSuccessMsg('');
          const uploaded = await api.uploadEuM1Files(project.id, el.elementKey, files, {
            countryCode: el.countryRequired ? meta.countryCode : undefined,
            languageCode: el.languageRequired ? meta.languageCode : undefined,
            pidocType: el.pidocRequired ? meta.pidocType : undefined,
            leafTitle: meta.leafTitle || undefined,
            sequenceNumber: tree?.defaultSequence || '0000',
            remark,
          });
          setPendingCommit(null);
          setSuccessMsg(`Uploaded ${uploaded.length} file(s) to ${el.sectionNumber} ${el.displayLabel} — Remark: "${remark}"`);
          await loadTree();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'EU upload failed');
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
      const blob = await api.downloadEuM1DocumentBlob(project.id, doc.documentId, true);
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
      const blob = await api.downloadEuM1DocumentBlob(project.id, doc.documentId, false);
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
      const versions = await api.getEuM1DocumentVersions(project.id, doc.documentId);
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
      title: `Stage EU Document Deletion`,
      summary: `Delete "${doc.name}" (v${doc.version}) from EU Module 1`,
      isDestructive: true,
      onCommit: async (remark) => {
        try {
          setError('');
          setSuccessMsg('');
          await api.deleteEuM1Document(project.id, doc.documentId, remark);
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
          const updated = await api.updateEuM1DocumentStatus(project.id, doc.documentId, nextStatus, remark);
          setPendingCommit(null);
          setSuccessMsg(`Updated "${updated.storedFilename}" status to ${updated.documentStatus} — Remark: "${remark}"`);
          await loadTree();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Status update failed');
          throw err;
        }
      },
    });
  };

  const handleSaveEnvelope = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSavingEnv(true);
      setError('');
      await api.saveEuEnvelope(project.id, {
        country: envCountry,
        agencyCode: envAgency,
        procedureType: envProcedure,
        submissionType: envSubmissionType,
        submissionMode: envSubmissionMode || undefined,
        submissionNumber: envSubmissionNumber || undefined,
        procedureTrackingNumber: envTracking,
        submissionUnitType: envUnitType,
        applicant: envApplicant,
        inventedName: envInventedName,
        inn: envInn || undefined,
        sequence: envSequence,
        relatedSequence: envRelatedSeq,
        submissionDescription: envDescription || undefined,
      });
      setShowEnvelopeModal(false);
      setSuccessMsg(`Saved EU Envelope for "${envCountry}" (sequence ${envSequence}).`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save EU envelope');
    } finally {
      setSavingEnv(false);
    }
  };

  const handleDownloadXml = async () => {
    try {
      const blob = await api.downloadEuBackboneXml(project.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'eu-regional.xml';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to download eu-regional.xml');
    }
  };

  const editEnvelope = (env: EuEnvelope) => {
    setEnvCountry(env.country);
    setEnvAgency(env.agencyCode);
    setEnvProcedure(env.procedureType);
    setEnvSubmissionType(env.submissionType);
    setEnvSubmissionMode(env.submissionMode || '');
    setEnvSubmissionNumber(env.submissionNumber || '');
    setEnvTracking(env.procedureTrackingNumber);
    setEnvUnitType(env.submissionUnitType);
    setEnvApplicant(env.applicant);
    setEnvInventedName(env.inventedName);
    setEnvInn(env.inn || '');
    setEnvSequence(env.sequence);
    setEnvRelatedSeq(env.relatedSequence);
    setEnvDescription(env.submissionDescription || '');
    setShowEnvelopeModal(true);
  };

  const banners = (
    <>
      {tree && !tree.googleDriveConfigured && (
        <div style={{ padding: '8px 12px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>
          Google Drive OAuth2 is not configured on the server; files are using local fallback storage.
        </div>
      )}
      {tree?.coverLetterMissing && (
        <div style={{ padding: '8px 12px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: '8px', marginBottom: '8px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={14} /> Section <strong>1.0 Cover letter (m1-0-cover)</strong> is mandatory in EU Module 1.
        </div>
      )}
      {error && <div style={{ padding: '8px 12px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>{error}</div>}
      {successMsg && <div style={{ padding: '8px 12px', background: '#ecfdf5', color: '#065f46', borderRadius: '8px', marginBottom: '8px', fontSize: '12px' }}>{successMsg}</div>}
    </>
  );

  const leafExtraControls = selectedElement && selectedElement.leavesType !== 'NO' ? (() => {
    const meta = getMeta(selectedElement);
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#f8fafc' }}>
        {selectedElement.countryRequired && (
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>Country Folder (CC) *</label>
            <select value={meta.countryCode} onChange={(e) => updateMeta(selectedElement.elementKey, { countryCode: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}>
              {EU_COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </div>
        )}
        {selectedElement.languageRequired && (
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>Language Folder (LL) *</label>
            <select value={meta.languageCode} onChange={(e) => updateMeta(selectedElement.elementKey, { languageCode: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}>
              {EU_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </div>
        )}
        {selectedElement.pidocRequired && (
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>PI Document Type (PIDOC) *</label>
            <select value={meta.pidocType} onChange={(e) => updateMeta(selectedElement.elementKey, { pidocType: e.target.value })} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}>
              {EU_PIDOC_TYPES.map((p) => <option key={p.code} value={p.code}>{p.label}</option>)}
            </select>
          </div>
        )}
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>Leaf Title (optional)</label>
          <input type="text" value={meta.leafTitle} onChange={(e) => updateMeta(selectedElement.elementKey, { leafTitle: e.target.value })} placeholder={selectedElement.displayLabel} style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }} />
        </div>
      </div>
    );
  })() : null;

  const containerSummary = selectedElement && selectedElement.leavesType === 'NO' ? (
    <div style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '14px', background: '#f8fafc' }}>
      <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '10px' }}>
        Subsections ({(childrenMap.get(selectedElement.elementKey) || []).length})
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '8px' }}>
        {(childrenMap.get(selectedElement.elementKey) || []).map((ch) => (
          <button
            key={ch.elementKey}
            type="button"
            onClick={() => {
              setExpandedIds((prev) => new Set(prev).add(selectedElement.elementKey));
              setSelectedKey(ch.elementKey);
              setPreview(null);
              setPendingCommit(null);
            }}
            style={{ textAlign: 'left', padding: '10px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', cursor: 'pointer' }}
          >
            <div style={{ fontSize: '12px', fontWeight: 600 }}>{ch.sectionNumber} {ch.displayLabel}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace', marginTop: '2px' }}>
              {ch.elementKey} · {ch.documentCount} docs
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
          if (selectedElement && e.target.files) {
            stageUploadFiles(selectedElement, Array.from(e.target.files));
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
            title: `Stage EU Document Replacement`,
            summary: `Replace "${targetDoc?.name || targetDocId}" with "${file.name}"`,
            onCommit: async (remark) => {
              try {
                setError('');
                setSuccessMsg('');
                const updated = await api.replaceEuM1Document(project.id, targetDocId, file, remark);
                setPendingCommit(null);
                setSuccessMsg(`Replaced with v${updated.documentVersion}: ${updated.storedFilename} — Remark: "${remark}"`);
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
        title={`Module 1 – European Union (EMA): ${project.projectName}`}
        subtitle={`${project.projectCode} · EU M1 v${tree?.specVersion || '3.1.1'} · eCTD v${tree?.ectdVersion || '3.2.2'} · Seq ${tree?.defaultSequence || '0000'} · ${tree?.completedLeaves ?? 0}/${tree?.totalLeaves ?? 0} leaves`}
        onBack={onBack}
        headerActions={
          <>
            <button
              type="button"
              onClick={() => setShowEnvelopeModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '12px', fontWeight: 600 }}
            >
              <Plus size={13} /> EU Envelope ({tree?.envelopes.length || 0})
            </button>
            <button
              type="button"
              onClick={handleDownloadXml}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 12px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontSize: '12px', fontWeight: 600 }}
            >
              <FileCode2 size={13} /> eu-regional.xml
            </button>
          </>
        }
        banners={
          <>
            {banners}
            {tree && tree.envelopes.length > 0 && (
              <div style={{ marginBottom: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {tree.envelopes.map((env) => (
                  <div key={env.id} style={{ padding: '5px 10px', borderRadius: '6px', background: '#f8fafc', border: '1px solid var(--border)', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <span><strong>{env.country.toUpperCase()}</strong> ({env.agencyCode}) · {env.submissionType} · Seq {env.sequence}</span>
                    <button type="button" onClick={() => editEnvelope(env)} style={{ border: 'none', background: 'none', color: '#0f4c81', fontWeight: 600, padding: 0, fontSize: '11px' }}>Edit</button>
                  </div>
                ))}
              </div>
            )}
          </>
        }
        loading={loading}
        nodes={workspaceNodes}
        selectedNodeId={selectedKey}
        onSelectNode={(id) => {
          setSelectedKey(id);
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
        onExpandAll={() => tree && setExpandedIds(new Set(tree.elements.filter((e) => e.leavesType === 'NO').map((e) => e.elementKey)))}
        onCollapseAll={() => setExpandedIds(new Set())}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        visibleNodeIds={visibleNodeIds}
        selectedNode={selectedWorkspaceNode}
        canUploadSelected={Boolean(selectedElement && selectedElement.leavesType !== 'NO')}
        uploadingText={uploading ? 'Uploading...' : null}
        onTriggerUpload={() => multiFileInputRef.current?.click()}
        leafExtraControls={leafExtraControls}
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
        onDropFiles={(files) => selectedElement && stageUploadFiles(selectedElement, files)}
        preview={preview}
        onClosePreview={() => {
          if (preview?.blobUrl) URL.revokeObjectURL(preview.blobUrl);
          setPreview(null);
        }}
      />

      {showEnvelopeModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 60 }}>
          <form onSubmit={handleSaveEnvelope} style={{ width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>EU Envelope Metadata (&lt;eu-envelope&gt;)</h2>
              <button type="button" onClick={() => setShowEnvelopeModal(false)} style={{ border: 'none', background: 'none' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Receiving Country *</label>
                <select required value={envCountry} onChange={(e) => setEnvCountry(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  {EU_COUNTRIES.filter((c) => c.code !== 'common').map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Regulatory Agency *</label>
                <select required value={envAgency} onChange={(e) => setEnvAgency(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  {EU_AGENCIES.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Procedure Type *</label>
                <select required value={envProcedure} onChange={(e) => setEnvProcedure(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  <option value="centralised">centralised</option>
                  <option value="national">national</option>
                  <option value="mutual-recognition">mutual-recognition</option>
                  <option value="decentralised">decentralised</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Submission Type *</label>
                <select required value={envSubmissionType} onChange={(e) => setEnvSubmissionType(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  {EU_SUBMISSION_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Submission Unit Type *</label>
                <select required value={envUnitType} onChange={(e) => setEnvUnitType(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  {EU_SUBMISSION_UNIT_TYPES.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Submission Mode</label>
                <select value={envSubmissionMode} onChange={(e) => setEnvSubmissionMode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  <option value="">None</option>
                  <option value="single">single</option>
                  <option value="grouping">grouping</option>
                  <option value="worksharing">worksharing</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Applicant *</label>
                <input required value={envApplicant} onChange={(e) => setEnvApplicant(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Product Invented Name *</label>
                <input required value={envInventedName} onChange={(e) => setEnvInventedName(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>INN</label>
                <input value={envInn} onChange={(e) => setEnvInn(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Procedure Tracking Number *</label>
                <input required value={envTracking} onChange={(e) => setEnvTracking(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Sequence *</label>
                <input required pattern="\d{4}" value={envSequence} onChange={(e) => setEnvSequence(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Related Sequence *</label>
                <input required pattern="\d{4}" value={envRelatedSeq} onChange={(e) => setEnvRelatedSeq(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Submission Description</label>
                <input value={envDescription} onChange={(e) => setEnvDescription(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
              <button type="button" onClick={() => setShowEnvelopeModal(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '13px', fontWeight: 600 }}>Cancel</button>
              <button type="submit" disabled={savingEnv} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontSize: '13px', fontWeight: 600 }}>
                {savingEnv ? 'Saving...' : 'Save EU Envelope'}
              </button>
            </div>
          </form>
        </div>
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
                    <strong>v{v.documentVersion}</strong> · {v.storedFilename} ({formatWorkspaceBytes(v.fileSize)})
                    <div style={{ color: 'var(--text-muted)' }}>MD5: {v.checksum || '—'} · {v.uploadedAt ? new Date(v.uploadedAt).toLocaleString() : '—'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc({ documentId: v.documentId, name: v.storedFilename, storedFilename: v.storedFilename, mimeType: v.mimeType, fileSize: v.fileSize, uploadedByName: v.uploadedByName, uploadedAt: v.uploadedAt, version: v.documentVersion, reviewStatus: v.documentStatus })}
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
