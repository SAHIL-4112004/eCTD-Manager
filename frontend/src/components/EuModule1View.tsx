import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileCode2,
  FileUp,
  History,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import {
  EuEnvelope,
  EuM1DocumentDto,
  EuM1ElementNodeDto,
  EuM1TreeResponse,
  M1DocumentStatus,
  ProjectSummaryDto,
} from '../types/auth';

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
  { code: 'en', label: 'en — English' },
  { code: 'bg', label: 'bg — Bulgarian' },
  { code: 'cs', label: 'cs — Czech' },
  { code: 'da', label: 'da — Danish' },
  { code: 'de', label: 'de — German' },
  { code: 'el', label: 'el — Greek' },
  { code: 'es', label: 'es — Spanish' },
  { code: 'et', label: 'et — Estonian' },
  { code: 'fi', label: 'fi — Finnish' },
  { code: 'fr', label: 'fr — French' },
  { code: 'ga', label: 'ga — Irish' },
  { code: 'hr', label: 'hr — Croatian' },
  { code: 'hu', label: 'hu — Hungarian' },
  { code: 'is', label: 'is — Icelandic' },
  { code: 'it', label: 'it — Italian' },
  { code: 'lt', label: 'lt — Lithuanian' },
  { code: 'lv', label: 'lv — Latvian' },
  { code: 'mt', label: 'mt — Maltese' },
  { code: 'nl', label: 'nl — Dutch' },
  { code: 'no', label: 'no — Norwegian' },
  { code: 'pl', label: 'pl — Polish' },
  { code: 'pt', label: 'pt — Portuguese' },
  { code: 'ro', label: 'ro — Romanian' },
  { code: 'sk', label: 'sk — Slovakian' },
  { code: 'sl', label: 'sl — Slovenian' },
  { code: 'sv', label: 'sv — Swedish' },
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
  'extension', 'rup', 'psur', 'psusa', 'rmp', 'renewal',
  'pam-sob', 'pam-anx', 'pam-mea', 'pam-leg', 'pam-sda', 'pam-capa',
  'pam-p45', 'pam-p46', 'pam-paes', 'pam-rec', 'pass107n', 'pass107q',
  'asmf', 'pmf', 'referral-20', 'referral-294', 'referral-29p', 'referral-30',
  'referral-31', 'referral-35', 'referral-5-3', 'referral-107i', 'referral-16c1c',
  'referral-16c4', 'annual-reassessment', 'usr', 'clin-data-pub-rp',
  'clin-data-pub-fv', 'paed-7-8-30', 'paed-29', 'paed-45', 'paed-46',
  'article-58', 'notification-61-3', 'transfer-ma', 'lifting-suspension',
  'withdrawal', 'cep', 'article-18', 'none',
];

const EU_SUBMISSION_UNIT_TYPES = [
  'initial', 'validation-response', 'response', 'additional-info',
  'closing', 'consolidating', 'corrigendum', 'reformat', 're-examination',
];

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

export function EuModule1View({ project, onBack }: EuModule1ViewProps) {
  const [tree, setTree] = useState<EuM1TreeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['m1-3-pi', 'm1-4-expert']));
  const [openLeafIds, setOpenLeafIds] = useState<Set<string>>(new Set(['m1-0-cover']));
  const [dragOverLeafId, setDragOverLeafId] = useState<string | null>(null);

  // Per-leaf upload metadata
  const [leafMeta, setLeafMeta] = useState<Record<string, { countryCode: string; languageCode: string; pidocType: string; leafTitle: string }>>({});

  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingUploadElement, setPendingUploadElement] = useState<EuM1ElementNodeDto | null>(null);

  const replaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingReplaceDocId, setPendingReplaceDocId] = useState<string | null>(null);

  const [versionsModal, setVersionsModal] = useState<{ filename: string; versions: EuM1DocumentDto[] } | null>(null);

  // EU Envelope modal state
  const [showEnvelopeModal, setShowEnvelopeModal] = useState(false);
  const [envCountry, setEnvCountry] = useState('ema');
  const [envAgency, setEnvAgency] = useState('EU-EMA');
  const [envProcedure, setEnvProcedure] = useState('centralised');
  const [envSubmissionType, setEnvSubmissionType] = useState('maa');
  const [envSubmissionMode, setEnvSubmissionMode] = useState('');
  const [envSubmissionNumber, setEnvSubmissionNumber] = useState('');
  const [envTracking, setEnvTracking] = useState('');
  const [envUnitType, setEnvUnitType] = useState('initial');
  const [envApplicant, setEnvApplicant] = useState('');
  const [envInventedName, setEnvInventedName] = useState('');
  const [envInn, setEnvInn] = useState('');
  const [envSequence, setEnvSequence] = useState('0000');
  const [envRelatedSeq, setEnvRelatedSeq] = useState('0000');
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
  }, [project.id]);

  const { childrenMap, statsMap } = useMemo(() => {
    const cMap = new Map<string, EuM1ElementNodeDto[]>();
    const sMap = new Map<string, { total: number; completed: number }>();
    if (!tree) return { childrenMap: cMap, statsMap: sMap };

    for (const el of tree.elements) {
      const parent = el.parentKey || '__ROOT__';
      const arr = cMap.get(parent) || [];
      arr.push(el);
      cMap.set(parent, arr);
    }

    const computeStats = (elementKey: string): { total: number; completed: number } => {
      if (sMap.has(elementKey)) return sMap.get(elementKey)!;
      const children = cMap.get(elementKey) || [];
      let total = 0;
      let completed = 0;
      for (const ch of children) {
        if (ch.leavesType === 'NO') {
          const sub = computeStats(ch.elementKey);
          total += sub.total;
          completed += sub.completed;
        } else {
          total += 1;
          if (ch.documentCount > 0) completed += 1;
        }
      }
      const res = { total, completed };
      sMap.set(elementKey, res);
      return res;
    };

    for (const el of tree.elements) {
      if (el.leavesType === 'NO') computeStats(el.elementKey);
    }
    return { childrenMap: cMap, statsMap: sMap };
  }, [tree]);

  const visibleIds = useMemo(() => {
    if (!tree) return new Set<string>();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return new Set(tree.elements.map((e) => e.elementKey));

    const byKey = new Map(tree.elements.map((e) => [e.elementKey, e]));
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
          curr = curr.parentKey ? byKey.get(curr.parentKey) : undefined;
        }
      }
    }
    return matched;
  }, [tree, searchQuery]);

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

  const handleUploadFiles = async (el: EuM1ElementNodeDto, files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const meta = getMeta(el);
    try {
      setError('');
      setSuccessMsg('');
      const uploaded = await api.uploadEuM1Files(project.id, el.elementKey, list, {
        countryCode: el.countryRequired ? meta.countryCode : undefined,
        languageCode: el.languageRequired ? meta.languageCode : undefined,
        pidocType: el.pidocRequired ? meta.pidocType : undefined,
        leafTitle: meta.leafTitle || undefined,
        sequenceNumber: tree?.defaultSequence || '0000',
      });
      setSuccessMsg(`Uploaded ${uploaded.length} file(s) to ${el.sectionNumber} ${el.displayLabel}.`);
      setOpenLeafIds((prev) => new Set(prev).add(el.elementKey));
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'EU upload failed');
    }
  };

  const handleReplaceFile = async (documentId: string, file: File) => {
    try {
      setError('');
      setSuccessMsg('');
      const updated = await api.replaceEuM1Document(project.id, documentId, file);
      setSuccessMsg(`Replaced with v${updated.documentVersion}: ${updated.storedFilename}`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to replace document');
    }
  };

  const handlePreviewOrDownload = async (doc: EuM1DocumentDto, inline: boolean) => {
    try {
      setError('');
      const blob = await api.downloadEuM1DocumentBlob(project.id, doc.documentId, inline);
      const url = URL.createObjectURL(blob);
      if (inline) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.storedFilename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to retrieve document');
    }
  };

  const handleDeleteDoc = async (doc: EuM1DocumentDto) => {
    if (!window.confirm(`Delete "${doc.storedFilename}" from EU Module 1?`)) return;
    try {
      setError('');
      setSuccessMsg('');
      await api.deleteEuM1Document(project.id, doc.documentId);
      setSuccessMsg(`Deleted ${doc.storedFilename}.`);
      await loadTree();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    }
  };

  const handleViewVersions = async (doc: EuM1DocumentDto) => {
    try {
      const versions = await api.getEuM1DocumentVersions(project.id, doc.documentId);
      setVersionsModal({ filename: doc.storedFilename, versions });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load version history');
    }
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
      setSuccessMsg(`Saved EU Envelope for country "${envCountry}" (sequence ${envSequence}).`);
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

  const renderNode = (node: EuM1ElementNodeDto, depth = 0) => {
    if (!visibleIds.has(node.elementKey)) return null;
    const isHeading = node.leavesType === 'NO';
    const isExpanded = expandedIds.has(node.elementKey) || searchQuery.trim().length > 0;
    const isLeafOpen = openLeafIds.has(node.elementKey);
    const children = childrenMap.get(node.elementKey) || [];
    const stats = statsMap.get(node.elementKey);
    const badge = STATUS_BADGE[node.status];
    const meta = getMeta(node);

    return (
      <div key={node.elementKey} style={{ marginLeft: `${depth * 18}px`, marginTop: '6px' }}>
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
            background: isHeading ? 'var(--surface-muted)' : '#fff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: 1, minWidth: '260px' }}>
            {isHeading || children.length > 0 ? (
              <button
                type="button"
                onClick={() =>
                  setExpandedIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(node.elementKey)) next.delete(node.elementKey);
                    else next.add(node.elementKey);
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

            <span style={{ fontWeight: 700, fontSize: '13px', color: '#0f4c81' }}>{node.sectionNumber}</span>
            <span style={{ fontWeight: isHeading ? 700 : 600, fontSize: '13px' }}>{node.displayLabel}</span>
            <code style={{ fontSize: '11px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#334155' }}>
              &lt;{node.xmlElementName}&gt;
            </code>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>m1/eu/{node.folderPath}</span>

            {node.mandatory && (
              <span style={{ padding: '2px 7px', borderRadius: '999px', fontSize: '10px', fontWeight: 700, background: '#fee2e2', color: '#991b1b' }}>
                MANDATORY
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isHeading && stats ? (
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                {stats.completed} / {stats.total} completed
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
                      if (next.has(node.elementKey)) next.delete(node.elementKey);
                      else next.add(node.elementKey);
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
                  <FileUp size={13} /> {isLeafOpen ? 'Hide Files' : 'Upload / Manage'}
                </button>
              </>
            )}
          </div>
        </div>

        {!isHeading && isLeafOpen && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverLeafId(node.elementKey);
            }}
            onDragLeave={() => setDragOverLeafId(null)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOverLeafId(null);
              if (e.dataTransfer.files.length > 0) handleUploadFiles(node, e.dataTransfer.files);
            }}
            style={{
              marginTop: '6px',
              marginLeft: '24px',
              padding: '14px',
              borderRadius: '8px',
              border: dragOverLeafId === node.elementKey ? '2px dashed var(--primary)' : '1px dashed var(--border)',
              background: '#fafafa',
            }}
          >
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px' }}>
              Pattern: <code>{node.filePattern || 'lowercase.pdf'}</code> · {node.notes}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', marginBottom: '12px' }}>
              {node.countryRequired && (
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>
                    Country Folder (CC) *
                  </label>
                  <select
                    value={meta.countryCode}
                    onChange={(e) => updateMeta(node.elementKey, { countryCode: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}
                  >
                    {EU_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {node.languageRequired && (
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>
                    Language Folder (LL / xml:lang) *
                  </label>
                  <select
                    value={meta.languageCode}
                    onChange={(e) => updateMeta(node.elementKey, { languageCode: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}
                  >
                    {EU_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>{l.label}</option>
                    ))}
                  </select>
                </div>
              )}

              {node.pidocRequired && (
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>
                    PI Document Type (PIDOC) *
                  </label>
                  <select
                    value={meta.pidocType}
                    onChange={(e) => updateMeta(node.elementKey, { pidocType: e.target.value })}
                    style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}
                  >
                    {EU_PIDOC_TYPES.map((p) => (
                      <option key={p.code} value={p.code}>{p.label}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, marginBottom: '3px' }}>
                  Leaf Title (optional)
                </label>
                <input
                  type="text"
                  value={meta.leafTitle}
                  onChange={(e) => updateMeta(node.elementKey, { leafTitle: e.target.value })}
                  placeholder={node.displayLabel}
                  style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '12px', background: '#fff' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Drag & drop PDF/XML files here, or click <strong>Upload Files</strong> (max 64 chars filename, lowercase enforced).
              </span>
              <button
                type="button"
                onClick={() => {
                  setPendingUploadElement(node);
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
                <Upload size={13} /> Upload Files
              </button>
            </div>

            {node.documents.length > 0 && (
              <div style={{ overflowX: 'auto', background: '#fff', border: '1px solid var(--border)', borderRadius: '6px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                      <th style={{ padding: '7px 10px' }}>EU File Name</th>
                      <th style={{ padding: '7px 10px' }}>CC / LL / Type</th>
                      <th style={{ padding: '7px 10px' }}>MD5 Checksum</th>
                      <th style={{ padding: '7px 10px' }}>Size</th>
                      <th style={{ padding: '7px 10px' }}>Ver</th>
                      <th style={{ padding: '7px 10px' }}>Uploaded</th>
                      <th style={{ padding: '7px 10px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {node.documents.map((doc) => (
                      <tr key={doc.documentId} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '7px 10px', fontWeight: 600 }}>{doc.storedFilename}</td>
                        <td style={{ padding: '7px 10px' }}>
                          {doc.countryCode || '—'}
                          {doc.languageCode ? ` / ${doc.languageCode}` : ''}
                          {doc.pidocType ? ` / ${doc.pidocType}` : ''}
                        </td>
                        <td style={{ padding: '7px 10px', fontFamily: 'monospace', fontSize: '11px' }} title={doc.checksum || ''}>
                          {doc.checksum ? `${doc.checksum.slice(0, 12)}…` : '—'}
                        </td>
                        <td style={{ padding: '7px 10px' }}>{formatBytes(doc.fileSize)}</td>
                        <td style={{ padding: '7px 10px' }}>v{doc.documentVersion}</td>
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

        {isExpanded && children.map((ch) => renderNode(ch, depth + 1))}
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
              Module 1 – European Union (EMA / NCAs): {project.projectName}
            </h1>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {project.projectCode} · EU M1 v{tree?.specVersion || '3.1.1'} · eCTD v{tree?.ectdVersion || '3.2.2'} · DTD v{tree?.dtdVersion || '3.1'} · Sequence {tree?.defaultSequence || '0000'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowEnvelopeModal(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '13px', fontWeight: 600 }}
          >
            <Plus size={14} /> EU Envelope ({tree?.envelopes.length || 0})
          </button>
          <button
            type="button"
            onClick={handleDownloadXml}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 14px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontSize: '13px', fontWeight: 600 }}
          >
            <FileCode2 size={14} /> Download eu-regional.xml
          </button>
        </div>
      </div>

      {tree && !tree.googleDriveConfigured && (
        <div style={{ padding: '10px 14px', background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', borderRadius: '8px', marginBottom: '12px', fontSize: '12px' }}>
          Google Drive OAuth2 is not configured on the server; files are using local fallback storage.
        </div>
      )}

      {tree?.coverLetterMissing && (
        <div style={{ padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: '8px', marginBottom: '12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={15} /> Section <strong>1.0 Cover letter (m1-0-cover)</strong> is mandatory in EU Module 1. Other sections remain optional (do not upload placeholder documents for empty sections).
        </div>
      )}

      {error && <div style={{ padding: '10px 14px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{error}</div>}
      {successMsg && <div style={{ padding: '10px 14px', background: '#ecfdf5', color: '#065f46', borderRadius: '8px', marginBottom: '12px', fontSize: '13px' }}>{successMsg}</div>}

      {/* EU Envelopes Summary */}
      {tree && tree.envelopes.length > 0 && (
        <div style={{ marginBottom: '16px', padding: '12px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#f8fafc' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '8px' }}>Configured EU Envelopes (&lt;eu-envelope&gt;)</div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {tree.envelopes.map((env) => (
              <div key={env.id} style={{ padding: '8px 12px', borderRadius: '8px', background: '#fff', border: '1px solid var(--border)', fontSize: '12px' }}>
                <div>
                  <strong>{env.country.toUpperCase()}</strong> ({env.agencyCode}) · {env.procedureType} · Seq <code>{env.sequence}</code>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '11px' }}>
                  {env.inventedName} · {env.submissionType} / {env.submissionUnitType} · {env.procedureTrackingNumber}
                </div>
                <div style={{ marginTop: '4px', display: 'flex', gap: '8px' }}>
                  <button type="button" onClick={() => editEnvelope(env)} style={{ border: 'none', background: 'none', color: 'var(--primary)', fontSize: '11px', fontWeight: 600, padding: 0 }}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteEuEnvelope(project.id, env.id);
                      await loadTree();
                    }}
                    style={{ border: 'none', background: 'none', color: '#dc2626', fontSize: '11px', fontWeight: 600, padding: 0 }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
          <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search EU section (e.g. 1.3.1, m1-0-cover, 12-form)..."
            style={{ width: '100%', padding: '8px 10px 8px 32px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px' }}
          />
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Completed Leaves: <strong>{tree?.completedLeaves ?? 0}</strong> / <strong>{tree?.totalLeaves ?? 0}</strong> · Section 1.1 TOC is provided by <code>eu-regional.xml</code>.
        </div>
      </div>

      {loading ? (
        <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading EU Module 1 hierarchy...</div>
      ) : (
        <div>{rootNodes.map((n) => renderNode(n, 0))}</div>
      )}

      {showEnvelopeModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 60 }}>
          <form onSubmit={handleSaveEnvelope} style={{ width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>EU Envelope Metadata (&lt;eu-envelope&gt;)</h2>
              <button type="button" onClick={() => setShowEnvelopeModal(false)} style={{ border: 'none', background: 'none' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Receiving Country (not common) *</label>
                <select required value={envCountry} onChange={(e) => setEnvCountry(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  {EU_COUNTRIES.filter((c) => c.code !== 'common').map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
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
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Submission Mode (optional)</label>
                <select value={envSubmissionMode} onChange={(e) => setEnvSubmissionMode(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }}>
                  <option value="">None</option>
                  <option value="single">single</option>
                  <option value="grouping">grouping</option>
                  <option value="worksharing">worksharing</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Applicant *</label>
                <input required value={envApplicant} onChange={(e) => setEnvApplicant(e.target.value)} placeholder="e.g. PharmaCompany Ltd." style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Product Invented Name *</label>
                <input required value={envInventedName} onChange={(e) => setEnvInventedName(e.target.value)} placeholder="e.g. WonderPill" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>INN (optional)</label>
                <input value={envInn} onChange={(e) => setEnvInn(e.target.value)} placeholder="International non-proprietary name" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Procedure Tracking Number *</label>
                <input required value={envTracking} onChange={(e) => setEnvTracking(e.target.value)} placeholder="e.g. EMEA/H/C/000123" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>High-Level Submission Number</label>
                <input value={envSubmissionNumber} onChange={(e) => setEnvSubmissionNumber(e.target.value)} placeholder="Optional (worksharing/grouping)" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Sequence Number (starts at 0000) *</label>
                <input required pattern="\d{4}" value={envSequence} onChange={(e) => setEnvSequence(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Related Sequence *</label>
                <input required pattern="\d{4}" value={envRelatedSeq} onChange={(e) => setEnvRelatedSeq(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Submission Description</label>
                <input value={envDescription} onChange={(e) => setEnvDescription(e.target.value)} placeholder="e.g. Original MAA Application" style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px' }} />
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
                    <strong>v{v.documentVersion}</strong> · {v.storedFilename} ({formatBytes(v.fileSize)})
                    <div style={{ color: 'var(--text-muted)' }}>MD5: {v.checksum || '—'} · {v.uploadedAt ? new Date(v.uploadedAt).toLocaleString() : '—'}</div>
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
