import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Clock, ExternalLink, Eye, FlaskConical, FolderKanban, FolderOpen, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import { ProjectConfigOptions, ProjectDeletionRequest, ProjectSummaryDto } from '../types/auth';
import { UsaModule1View } from './UsaModule1View';
import { EuModule1View } from './EuModule1View';
import { JpModule1View } from './JpModule1View';

const EU_PROCEDURE_TYPES = [
  'Centralised Procedure (CP)',
  'Decentralised Procedure (DCP)',
  'Mutual Recognition Procedure (MRP)',
  'National Procedure (NP)',
];

const EU_INITIAL_APPLICATIONS = [
  'Initial Marketing Authorisation Application (MAA)',
  'Generic Application',
  'Hybrid Application',
  'Biosimilar Application',
  'Well-established Use Application',
  'Fixed Combination Application',
  'Informed Consent Application',
];

const EU_POST_AUTH_APPLICATIONS = [
  'Type IA Variation',
  'Type IB Variation',
  'Type II Variation',
  'Extension Application',
  'Renewal Application',
  'Line Extension',
  'Transfer of Marketing Authorisation',
  'Grouped Variations',
  'Worksharing Variation',
];

const EU_SUBMISSION_TYPES = [
  'Original Submission (sequence 0000)',
  'Response to List of Questions (LoQ)',
  'Response to Outstanding Issues',
  'Response to Request for Supplementary Information',
  'Additional Information',
  'Variation Submission',
  'Renewal Submission',
  'Annual Reassessment (where applicable)',
  'Post-authorisation Measure (PAM)',
  'Periodic Safety Update Report (PSUR)',
  'Follow-up Measures (FUM)',
  'Withdrawal Submission',
];

const EU_REGULATORY_ACTIVITIES = [
  'MAA',
  'Variation',
  'Renewal',
  'Extension',
  'PSUR / PSUSA',
  'Post-authorisation Measure (PAM)',
  'Referral',
  'Transfer of MA',
  'Withdrawal',
];

const EU_MEMBER_STATES = [
  'Austria (AT)', 'Belgium (BE)', 'Bulgaria (BG)', 'Croatia (HR)', 'Cyprus (CY)',
  'Czech Republic (CZ)', 'Denmark (DK)', 'Estonia (EE)', 'Finland (FI)', 'France (FR)',
  'Germany (DE)', 'Greece (EL)', 'Hungary (HU)', 'Iceland (IS)', 'Ireland (IE)',
  'Italy (IT)', 'Latvia (LV)', 'Liechtenstein (LI)', 'Lithuania (LT)', 'Luxembourg (LU)',
  'Malta (MT)', 'Netherlands (NL)', 'Norway (NO)', 'Poland (PL)', 'Portugal (PT)',
  'Romania (RO)', 'Slovakia (SK)', 'Slovenia (SI)', 'Spain (ES)', 'Sweden (SE)',
  'UK Northern Ireland (XI)',
];

const JP_APPLICATION_CATEGORIES = [
  'New Drug Application',
  'Generic Drug Application',
  'Partial Change Approval Application',
  'Minor Change Notification',
  'Biosimilar Application',
  'OTC Drug Application',
  'Orphan Drug Application',
  'New Dosage Form Application',
  'New Combination Drug Application',
  'Drug Master File (MF) – Registration',
  'MF – Amendment',
  'MF – Change Notification',
];

const JP_SUBMISSION_TYPES = [
  'Original Submission',
  'Amendment / Revised Submission',
  'Partial Change Approval Submission',
  'Minor Change Notification',
  'Response to PMDA Queries',
  'Additional Information Submission',
  'Revised eCTD Submission',
  'Electronic Study Data Submission',
  'Replacement Submission',
  'Withdrawal Submission',
];

const JP_SUBMISSION_CLASSIFICATIONS = [
  'New application',
  'Partial change',
  'Minor change',
  'Drug Master File (MF)',
];

const JP_SUBMISSION_ROUTES = [
  'PMDA Gateway submission',
  'Electronic media (CD/DVD)',
  'Other applicable route',
];

const JP_REVIEW_STATUSES = ['Active', 'Suspended'];

export function UserProjectsSection() {
  const [subTab, setSubTab] = useState<'my' | 'shared' | 'create'>('my');
  const [projects, setProjects] = useState<ProjectSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [viewingProject, setViewingProject] = useState<ProjectSummaryDto | null>(null);
  const [activeM1Project, setActiveM1Project] = useState<ProjectSummaryDto | null>(null);
  const [deletionRequests, setDeletionRequests] = useState<ProjectDeletionRequest[]>([]);
  const [deletingProject, setDeletingProject] = useState<ProjectSummaryDto | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const [options, setOptions] = useState<ProjectConfigOptions | null>(null);

  const [projectName, setProjectName] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [publishTypeId, setPublishTypeId] = useState('');
  const [regionId, setRegionId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [clientId, setClientId] = useState('');
  const [projectTypeId, setProjectTypeId] = useState('');

  const [applicationCenter, setApplicationCenter] = useState('');
  const [applicationType, setApplicationType] = useState('');
  const [submissionType, setSubmissionType] = useState('');

  // EU (EMA) state
  const [euProcedureType, setEuProcedureType] = useState('');
  const [euApplicationCategory, setEuApplicationCategory] = useState<'INITIAL' | 'POST_AUTH' | ''>('');
  const [euApplicationType, setEuApplicationType] = useState('');
  const [euSubmissionType, setEuSubmissionType] = useState('');
  const [euProcedureNumber, setEuProcedureNumber] = useState('');
  const [euProductName, setEuProductName] = useState('');
  const [euInn, setEuInn] = useState('');
  const [euMah, setEuMah] = useState('');
  const [euRms, setEuRms] = useState('');
  const [euCms, setEuCms] = useState<string[]>([]);
  const [euRegulatoryActivity, setEuRegulatoryActivity] = useState('');
  const [euRelatedSequence, setEuRelatedSequence] = useState('');
  const [euSequenceNumber, setEuSequenceNumber] = useState('');

  // Japan (PMDA) state
  const [jpApplicationCategory, setJpApplicationCategory] = useState('');
  const [jpSubmissionType, setJpSubmissionType] = useState('');
  const [jpReceiptNumber, setJpReceiptNumber] = useState('');
  const [jpApplicationNumber, setJpApplicationNumber] = useState('');
  const [jpProductName, setJpProductName] = useState('');
  const [jpGenericName, setJpGenericName] = useState('');
  const [jpApplicantName, setJpApplicantName] = useState('');
  const [jpSubmissionClassification, setJpSubmissionClassification] = useState('');
  const [jpSequenceNumber, setJpSequenceNumber] = useState('');
  const [jpPreviousSequence, setJpPreviousSequence] = useState('');
  const [jpSubmissionRoute, setJpSubmissionRoute] = useState('');
  const [jpReviewStatus, setJpReviewStatus] = useState('');

  const [remarks, setRemarks] = useState('');
  const [adminSearch, setAdminSearch] = useState('');
  const [defaultAdminId, setDefaultAdminId] = useState('');
  const [copyUserRights, setCopyUserRights] = useState<'YES' | 'NO' | ''>('');
  const [submitting, setSubmitting] = useState(false);

  const loadProjects = async (tab: 'my' | 'shared') => {
    try {
      setLoading(true);
      setError('');
      const [data, reqs] = await Promise.all([
        tab === 'my' ? api.getMyProjects() : api.getSharedProjects(),
        tab === 'my' ? api.getMyProjectDeletionRequests().catch(() => []) : Promise.resolve([]),
      ]);
      setProjects(data);
      if (tab === 'my') {
        setDeletionRequests(reqs);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  const pendingDeletionProjectIds = useMemo(
    () => new Set(deletionRequests.filter((r) => r.status === 'PENDING').map((r) => r.projectId)),
    [deletionRequests]
  );

  const handleRequestDeletion = async (e: FormEvent) => {
    e.preventDefault();
    if (!deletingProject) return;
    try {
      setDeleteSubmitting(true);
      setError('');
      setSuccessMsg('');
      await api.requestProjectDeletion(deletingProject.id, deleteReason);
      setSuccessMsg(`Deletion request for "${deletingProject.projectName}" sent to Admin for approval.`);
      setDeletingProject(null);
      setDeleteReason('');
      await loadProjects('my');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send deletion request');
    } finally {
      setDeleteSubmitting(false);
    }
  };

  useEffect(() => {
    api.getProjectConfigOptions()
      .then(setOptions)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (subTab === 'my' || subTab === 'shared') {
      loadProjects(subTab);
    }
  }, [subTab]);

  const selectedRegionObj = options?.regions?.find((r) => r.id === regionId) || null;
  const isUsFda = selectedRegionObj?.code === 'US_FDA';
  const isEuEma = selectedRegionObj?.code === 'EU_EMA';
  const isJpPmda = selectedRegionObj?.code === 'JP_PMDA';

  const regionTemplates = useMemo(() => {
    if (!options?.templates) return [];
    if (!selectedRegionObj) return options.templates;
    return options.templates.filter((t) => !t.regionCode || t.regionCode === selectedRegionObj.code);
  }, [options, selectedRegionObj]);

  const regionPublishTypes = useMemo(() => {
    if (!options?.publishTypes) return [];
    if (isEuEma || isJpPmda) {
      return options.publishTypes.filter((pt) => pt.name.toLowerCase() === 'ectd');
    }
    return options.publishTypes;
  }, [options, isEuEma, isJpPmda]);

  const selectedTemplateObj = options?.templates?.find((t) => t.id === templateId) || null;
  const selectedEctdVersion = selectedTemplateObj?.extra || '';

  const clearRegionSpecificFields = () => {
    setApplicationCenter('');
    setApplicationType('');
    setSubmissionType('');
    setEuProcedureType('');
    setEuApplicationCategory('');
    setEuApplicationType('');
    setEuSubmissionType('');
    setEuProcedureNumber('');
    setEuProductName('');
    setEuInn('');
    setEuMah('');
    setEuRms('');
    setEuCms([]);
    setEuRegulatoryActivity('');
    setEuRelatedSequence('');
    setEuSequenceNumber('');
    setJpApplicationCategory('');
    setJpSubmissionType('');
    setJpReceiptNumber('');
    setJpApplicationNumber('');
    setJpProductName('');
    setJpGenericName('');
    setJpApplicantName('');
    setJpSubmissionClassification('');
    setJpSequenceNumber('');
    setJpPreviousSequence('');
    setJpSubmissionRoute('');
    setJpReviewStatus('');
  };

  const handleRegionChange = (newRegionId: string) => {
    setRegionId(newRegionId);
    setTemplateId('');
    setPublishTypeId('');
    clearRegionSpecificFields();
  };

  const resetForm = () => {
    setProjectName('');
    setTemplateId('');
    setPublishTypeId('');
    setRegionId('');
    setDepartmentId('');
    setClientId('');
    setProjectTypeId('');
    clearRegionSpecificFields();
    setRemarks('');
    setAdminSearch('');
    setDefaultAdminId('');
    setCopyUserRights('');
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (isUsFda && (!applicationCenter || !applicationType || !submissionType)) {
      setError('Center, Application, and Submission are required for US (FDA) projects.');
      return;
    }

    if (isEuEma) {
      if (!euProcedureType || !euApplicationCategory || !euApplicationType || !euSubmissionType) {
        setError('Procedure Type, Application Category, Application Type, and Submission Type are required for EU (EMA) projects.');
        return;
      }
      if (euSequenceNumber && selectedEctdVersion === '3.2.2' && !/^\d{4}$/.test(euSequenceNumber.trim())) {
        setError('EU eCTD v3.2.2 Sequence Number must be a 4-digit number (e.g. 0000).');
        return;
      }
      if (euSubmissionType === 'Original Submission (sequence 0000)' && euSequenceNumber && euSequenceNumber.trim() !== '0000') {
        setError('EU Original Submission must start with sequence 0000.');
        return;
      }
      if (euSubmissionType.startsWith('Response to ') && !euRelatedSequence.trim()) {
        setError('Related Sequence is required for EU response submissions.');
        return;
      }
    }

    if (isJpPmda) {
      if (!jpApplicationCategory || !jpSubmissionType) {
        setError('Application Category and Submission Type are required for Japan (PMDA) projects.');
        return;
      }
      if (jpSequenceNumber && selectedEctdVersion === '3.2.2' && !/^\d{4}$/.test(jpSequenceNumber.trim())) {
        setError('Japan eCTD v3.2.2 Sequence Number must be a 4-digit number (e.g. 0000).');
        return;
      }
      if (jpPreviousSequence && jpSequenceNumber && jpPreviousSequence.trim() === jpSequenceNumber.trim()) {
        setError('Previous Sequence cannot be identical to the current Sequence Number.');
        return;
      }
    }

    if (!copyUserRights) {
      setError('Please select Yes or No for Copy User Rights.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createProject({
        projectName,
        templateId,
        publishTypeId,
        regionId,
        departmentId,
        clientId,
        projectTypeId,
        applicationCenter: isUsFda ? applicationCenter : null,
        applicationType: isUsFda ? applicationType : null,
        submissionType: isUsFda ? submissionType : null,
        euProcedureType: isEuEma ? euProcedureType : null,
        euApplicationCategory: isEuEma ? euApplicationCategory : null,
        euApplicationType: isEuEma ? euApplicationType : null,
        euSubmissionType: isEuEma ? euSubmissionType : null,
        euProcedureNumber: isEuEma ? euProcedureNumber || null : null,
        euProductName: isEuEma ? euProductName || null : null,
        euInn: isEuEma ? euInn || null : null,
        euMah: isEuEma ? euMah || null : null,
        euRms: isEuEma ? euRms || null : null,
        euCms: isEuEma && euCms.length > 0 ? euCms : null,
        euRegulatoryActivity: isEuEma ? euRegulatoryActivity || null : null,
        euRelatedSequence: isEuEma ? euRelatedSequence || null : null,
        euSequenceNumber: isEuEma ? euSequenceNumber || null : null,
        jpApplicationCategory: isJpPmda ? jpApplicationCategory : null,
        jpSubmissionType: isJpPmda ? jpSubmissionType : null,
        jpReceiptNumber: isJpPmda ? jpReceiptNumber || null : null,
        jpApplicationNumber: isJpPmda ? jpApplicationNumber || null : null,
        jpProductName: isJpPmda ? jpProductName || null : null,
        jpGenericName: isJpPmda ? jpGenericName || null : null,
        jpApplicantName: isJpPmda ? jpApplicantName || null : null,
        jpSubmissionClassification: isJpPmda ? jpSubmissionClassification || null : null,
        jpSequenceNumber: isJpPmda ? jpSequenceNumber || null : null,
        jpPreviousSequence: isJpPmda ? jpPreviousSequence || null : null,
        jpSubmissionRoute: isJpPmda ? jpSubmissionRoute || null : null,
        jpReviewStatus: isJpPmda ? jpReviewStatus || null : null,
        remarks,
        defaultAdminId,
        copyUserRights: copyUserRights === 'YES',
      });
      resetForm();
      setSuccessMsg(`Project "${created.projectName}" (${created.projectCode}) created successfully.`);
      setSubTab('my');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunchDemo = async () => {
    setError('');
    setSuccessMsg('');
    try {
      const demo = await api.createOrGetDemoProject();
      setActiveM1Project(demo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to launch demo project');
    }
  };

  const handleResetDemo = async (p: ProjectSummaryDto) => {
    if (!confirm(`Reset "${p.projectName}"? All uploaded documents and forms in this demo project will be cleared.`)) return;
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.resetDemoProject(p.id);
      setSuccessMsg(res.message);
      await loadProjects(subTab === 'shared' ? 'shared' : 'my');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset demo project');
    }
  };

  const filteredAdmins = useMemo(() => {
    if (!options) return [];
    const q = adminSearch.trim().toLowerCase();
    if (!q) return options.admins;
    return options.admins.filter(
      (a) => a.name.toLowerCase().includes(q) || (a.extra ?? '').toLowerCase().includes(q)
    );
  }, [options, adminSearch]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((p) => {
      const matchesSearch =
        !q ||
        p.projectName.toLowerCase().includes(q) ||
        p.projectCode.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q);
      const matchesRegion = !regionFilter || p.regionCode === regionFilter;
      return matchesSearch && matchesRegion;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.projectName.localeCompare(b.projectName);
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [projects, searchQuery, regionFilter, sortBy]);

  if (activeM1Project) {
    if (activeM1Project.regionCode === 'EU_EMA') {
      return (
        <EuModule1View
          project={activeM1Project}
          onBack={() => setActiveM1Project(null)}
        />
      );
    }
    if (activeM1Project.regionCode === 'JP_PMDA') {
      return (
        <JpModule1View
          project={activeM1Project}
          onBack={() => setActiveM1Project(null)}
        />
      );
    }
    return (
      <UsaModule1View
        project={activeM1Project}
        onBack={() => setActiveM1Project(null)}
      />
    );
  }

  return (
    <section style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '24px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FolderKanban size={20} color="#0f4c81" />
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700 }}>eCTD Projects</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Manage regulatory projects for US (FDA), EU (EMA), and Japan (PMDA).
            </p>
          </div>
        </div>

        <div style={{ display: 'inline-flex', background: 'var(--surface-muted)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border)', gap: '4px', flexWrap: 'wrap' }}>
          {[
            { id: 'my', label: 'My Projects' },
            { id: 'shared', label: 'Projects Shared With Me' },
            { id: 'create', label: 'Create New Project' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setError('');
                setSubTab(t.id as 'my' | 'shared' | 'create');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: subTab === t.id ? '#fff' : 'transparent',
                color: subTab === t.id ? '#0f4c81' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '13px',
                boxShadow: subTab === t.id ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              {t.id === 'create' && <Plus size={14} />}
              {t.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleLaunchDemo}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              border: '1px solid #f59e0b',
              background: '#fffbeb',
              color: '#92400e',
              fontWeight: 600,
              fontSize: '13px',
            }}
          >
            <FlaskConical size={14} /> Launch Demo Project (USA)
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#b91c1c',
          padding: '10px 12px',
          borderRadius: '8px',
          fontSize: '13px',
          marginBottom: '16px',
        }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{
          background: '#f0fdf4',
          border: '1px solid #bbf7d0',
          color: '#166534',
          padding: '10px 12px',
          borderRadius: '8px',
          fontSize: '13px',
          marginBottom: '16px',
        }}>
          {successMsg}
        </div>
      )}

      {subTab === 'create' ? (
        <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Basic Project Information */}
          <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '18px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px' }}>Basic Project Information</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Project Name *
                </label>
                <input
                  type="text"
                  required
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Enter project name"
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Template Name *
                </label>
                <select
                  required
                  value={templateId}
                  onChange={(e) => setTemplateId(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                >
                  <option value="">Select an option</option>
                  {regionTemplates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Publish Type *
                </label>
                <select
                  required
                  value={publishTypeId}
                  onChange={(e) => setPublishTypeId(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                >
                  <option value="">Select an option</option>
                  {regionPublishTypes.map((pt) => (
                    <option key={pt.id} value={pt.id}>{pt.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Regulatory Classification */}
          <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '18px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px' }}>Regulatory Classification</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Region *
                </label>
                <select
                  required
                  value={regionId}
                  onChange={(e) => handleRegionChange(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                >
                  <option value="">Select an option</option>
                  {options?.regions?.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Department *
                </label>
                <select
                  required
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                >
                  <option value="">Select an option</option>
                  {options?.departments?.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Client *
                </label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                >
                  <option value="">Select an option</option>
                  {options?.clients?.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Project Type *
                </label>
                <select
                  required
                  value={projectTypeId}
                  onChange={(e) => setProjectTypeId(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                >
                  <option value="">Select an option</option>
                  {options?.projectTypes?.map((pt) => (
                    <option key={pt.id} value={pt.id}>{pt.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {selectedRegionObj && (
              <div style={{
                marginTop: '14px',
                padding: '10px 12px',
                background: 'var(--surface-muted)',
                borderRadius: '8px',
                fontSize: '12px',
              }}>
                <strong>Authority:</strong> {selectedRegionObj.authorityName}{' '}
                (<a href={selectedRegionObj.referenceUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#0f4c81' }}>
                  Official Reference <ExternalLink size={11} />
                </a>)
              </div>
            )}
          </div>

          {/* FDA Application Configuration — US (FDA) Only */}
          {isUsFda && (
            <div style={{ border: '1px solid #bfdbfe', background: '#f8fafc', borderRadius: '10px', padding: '18px' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px', color: '#0f4c81' }}>
                FDA Application Configuration
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Center *
                  </label>
                  <select
                    required={isUsFda}
                    value={applicationCenter}
                    onChange={(e) => setApplicationCenter(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {options?.fdaCenters?.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Application *
                  </label>
                  <select
                    required={isUsFda}
                    value={applicationType}
                    onChange={(e) => setApplicationType(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {options?.fdaApplications?.map((a) => (
                      <option key={a.id} value={a.name}>{a.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Submission *
                  </label>
                  <select
                    required={isUsFda}
                    value={submissionType}
                    onChange={(e) => setSubmissionType(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {options?.fdaSubmissions?.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* EU (EMA) Application Configuration */}
          {isEuEma && (
            <div style={{ border: '1px solid #bfdbfe', background: '#f8fafc', borderRadius: '10px', padding: '18px' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px', color: '#0f4c81' }}>
                European Union (EMA) Application Configuration
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Procedure Type *
                  </label>
                  <select
                    required={isEuEma}
                    value={euProcedureType}
                    onChange={(e) => setEuProcedureType(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {EU_PROCEDURE_TYPES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Application Category *
                  </label>
                  <select
                    required={isEuEma}
                    value={euApplicationCategory}
                    onChange={(e) => {
                      setEuApplicationCategory(e.target.value as 'INITIAL' | 'POST_AUTH' | '');
                      setEuApplicationType('');
                    }}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    <option value="INITIAL">Initial / Marketing Authorisation Application</option>
                    <option value="POST_AUTH">Post-authorisation Application</option>
                  </select>
                </div>

                {euApplicationCategory === 'INITIAL' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                      Application *
                    </label>
                    <select
                      required={isEuEma && euApplicationCategory === 'INITIAL'}
                      value={euApplicationType}
                      onChange={(e) => setEuApplicationType(e.target.value)}
                      style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                    >
                      <option value="">Select an option</option>
                      {EU_INITIAL_APPLICATIONS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                )}

                {euApplicationCategory === 'POST_AUTH' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                      Post-authorisation Application *
                    </label>
                    <select
                      required={isEuEma && euApplicationCategory === 'POST_AUTH'}
                      value={euApplicationType}
                      onChange={(e) => setEuApplicationType(e.target.value)}
                      style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                    >
                      <option value="">Select an option</option>
                      {EU_POST_AUTH_APPLICATIONS.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Submission Type *
                  </label>
                  <select
                    required={isEuEma}
                    value={euSubmissionType}
                    onChange={(e) => setEuSubmissionType(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {EU_SUBMISSION_TYPES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Procedure Number
                  </label>
                  <input
                    type="text"
                    value={euProcedureNumber}
                    onChange={(e) => setEuProcedureNumber(e.target.value)}
                    placeholder="e.g. EMEA/H/C/000123"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={euProductName}
                    onChange={(e) => setEuProductName(e.target.value)}
                    placeholder="Enter medicinal product name"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    INN
                  </label>
                  <input
                    type="text"
                    value={euInn}
                    onChange={(e) => setEuInn(e.target.value)}
                    placeholder="Enter International Nonproprietary Name"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Marketing Authorisation Holder
                  </label>
                  <input
                    type="text"
                    value={euMah}
                    onChange={(e) => setEuMah(e.target.value)}
                    placeholder="Enter MAH"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    RMS (Reference Member State)
                  </label>
                  <select
                    value={euRms}
                    onChange={(e) => setEuRms(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {EU_MEMBER_STATES.map((ms) => (
                      <option key={ms} value={ms}>{ms}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Regulatory Activity
                  </label>
                  <select
                    value={euRegulatoryActivity}
                    onChange={(e) => setEuRegulatoryActivity(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {EU_REGULATORY_ACTIVITIES.map((act) => (
                      <option key={act} value={act}>{act}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Sequence Number {selectedEctdVersion === '3.2.2' ? '(4-digit, e.g. 0000)' : selectedEctdVersion === '4.0' ? '(v4.0 sequence)' : ''}
                  </label>
                  <input
                    type="text"
                    value={euSequenceNumber}
                    onChange={(e) => setEuSequenceNumber(e.target.value)}
                    placeholder={selectedEctdVersion === '4.0' ? 'Enter v4.0 sequence identifier' : 'e.g. 0000'}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Related Sequence {euSubmissionType.startsWith('Response to ') ? '*' : ''}
                  </label>
                  <input
                    type="text"
                    required={isEuEma && euSubmissionType.startsWith('Response to ')}
                    value={euRelatedSequence}
                    onChange={(e) => setEuRelatedSequence(e.target.value)}
                    placeholder="e.g. 0000"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                    CMS (Concerned Member States — Multi-select)
                  </label>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                    gap: '6px',
                    maxHeight: '140px',
                    overflowY: 'auto',
                    padding: '10px',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    background: '#fff',
                    fontSize: '12px',
                  }}>
                    {EU_MEMBER_STATES.map((ms) => {
                      const checked = euCms.includes(ms);
                      return (
                        <label key={ms} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEuCms((prev) =>
                                prev.includes(ms) ? prev.filter((x) => x !== ms) : [...prev, ms]
                              )
                            }
                          />
                          <span>{ms}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Japan (PMDA) Application Configuration */}
          {isJpPmda && (
            <div style={{ border: '1px solid #bfdbfe', background: '#f8fafc', borderRadius: '10px', padding: '18px' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px', color: '#0f4c81' }}>
                Japan (PMDA) Application Configuration
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Application Category *
                  </label>
                  <select
                    required={isJpPmda}
                    value={jpApplicationCategory}
                    onChange={(e) => setJpApplicationCategory(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {JP_APPLICATION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Submission Type *
                  </label>
                  <select
                    required={isJpPmda}
                    value={jpSubmissionType}
                    onChange={(e) => setJpSubmissionType(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {JP_SUBMISSION_TYPES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    PMDA eCTD Receipt Number
                  </label>
                  <input
                    type="text"
                    value={jpReceiptNumber}
                    onChange={(e) => setJpReceiptNumber(e.target.value)}
                    placeholder="Enter PMDA eCTD Receipt Number"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Application Number
                  </label>
                  <input
                    type="text"
                    value={jpApplicationNumber}
                    onChange={(e) => setJpApplicationNumber(e.target.value)}
                    placeholder="Enter application reference"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Product Name
                  </label>
                  <input
                    type="text"
                    value={jpProductName}
                    onChange={(e) => setJpProductName(e.target.value)}
                    placeholder="Enter brand name"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Generic Name
                  </label>
                  <input
                    type="text"
                    value={jpGenericName}
                    onChange={(e) => setJpGenericName(e.target.value)}
                    placeholder="Enter active ingredient"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Applicant Name
                  </label>
                  <input
                    type="text"
                    value={jpApplicantName}
                    onChange={(e) => setJpApplicantName(e.target.value)}
                    placeholder="Enter applicant / sponsor"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Submission Classification
                  </label>
                  <select
                    value={jpSubmissionClassification}
                    onChange={(e) => setJpSubmissionClassification(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {JP_SUBMISSION_CLASSIFICATIONS.map((sc) => (
                      <option key={sc} value={sc}>{sc}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Sequence Number {selectedEctdVersion === '3.2.2' ? '(4-digit, e.g. 0000)' : selectedEctdVersion === '4.0' ? '(v4.0 sequence)' : ''}
                  </label>
                  <input
                    type="text"
                    value={jpSequenceNumber}
                    onChange={(e) => setJpSequenceNumber(e.target.value)}
                    placeholder={selectedEctdVersion === '4.0' ? 'Enter v4.0 sequence identifier' : 'e.g. 0000'}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Previous Sequence
                  </label>
                  <input
                    type="text"
                    value={jpPreviousSequence}
                    onChange={(e) => setJpPreviousSequence(e.target.value)}
                    placeholder="Reference to previous submitted version"
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Submission Route
                  </label>
                  <select
                    value={jpSubmissionRoute}
                    onChange={(e) => setJpSubmissionRoute(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {JP_SUBMISSION_ROUTES.map((sr) => (
                      <option key={sr} value={sr}>{sr}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Review Status
                  </label>
                  <select
                    value={jpReviewStatus}
                    onChange={(e) => setJpReviewStatus(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                  >
                    <option value="">Select an option</option>
                    {JP_REVIEW_STATUSES.map((rs) => (
                      <option key={rs} value={rs}>{rs}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Additional Information */}
          <div style={{ border: '1px solid var(--border)', borderRadius: '10px', padding: '18px' }}>
            <h2 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '14px' }}>Additional Information</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Default Admin *
                </label>
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Search administrator..."
                  style={{ width: '100%', padding: '7px 10px', border: '1px solid var(--border)', borderRadius: '8px 8px 0 0', fontSize: '12px', borderBottom: 'none' }}
                />
                <select
                  required
                  value={defaultAdminId}
                  onChange={(e) => setDefaultAdminId(e.target.value)}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '0 0 8px 8px', fontSize: '13px' }}
                >
                  <option value="">Select an option</option>
                  {filteredAdmins.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.extra})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '8px' }}>
                  Copy User Rights *
                </label>
                <div style={{ display: 'flex', gap: '18px', alignItems: 'center', fontSize: '13px', paddingTop: '6px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="copyUserRights"
                      checked={copyUserRights === 'YES'}
                      onChange={() => setCopyUserRights('YES')}
                    />
                    Yes
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="copyUserRights"
                      checked={copyUserRights === 'NO'}
                      onChange={() => setCopyUserRights('NO')}
                    />
                    No
                  </label>
                </div>
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Remarks
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter additional project information."
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px', fontFamily: 'inherit' }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              onClick={resetForm}
              style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '13px' }}
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 600, fontSize: '13px' }}
            >
              {submitting ? 'Creating Project...' : 'Create Project'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Search, Filter, Sort */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', flex: '1 1 240px' }}>
              <Search size={14} color="#64748b" style={{ position: 'absolute', left: '10px', top: '11px' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by project name, ID, or client..."
                style={{ width: '100%', padding: '8px 10px 8px 32px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
              />
            </div>
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
            >
              <option value="">All Regions</option>
              {options?.regions?.map((r) => (
                <option key={r.id} value={r.code}>{r.name}</option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'name')}
              style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Project Name (A–Z)</option>
            </select>
          </div>

          <div style={{ border: '1px solid var(--border)', borderRadius: '10px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Project ID</th>
                  <th style={{ padding: '10px 12px' }}>Project Name</th>
                  <th style={{ padding: '10px 12px' }}>Region</th>
                  <th style={{ padding: '10px 12px' }}>Template / eCTD</th>
                  <th style={{ padding: '10px 12px' }}>Department</th>
                  <th style={{ padding: '10px 12px' }}>Client</th>
                  <th style={{ padding: '10px 12px' }}>Type</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      Loading projects...
                    </td>
                  </tr>
                ) : filteredProjects.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No projects found.
                    </td>
                  </tr>
                ) : (
                  filteredProjects.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>{p.projectCode}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                        {p.projectName}
                        {p.isDemo && (
                          <span style={{
                            marginLeft: '8px',
                            padding: '2px 7px',
                            borderRadius: '999px',
                            fontSize: '10px',
                            fontWeight: 700,
                            background: '#fef3c7',
                            color: '#92400e',
                          }}>
                            DEMO
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px' }}>{p.regionName}</td>
                      <td style={{ padding: '10px 12px' }}>{p.templateName}</td>
                      <td style={{ padding: '10px 12px' }}>{p.department}</td>
                      <td style={{ padding: '10px 12px' }}>{p.client}</td>
                      <td style={{ padding: '10px 12px' }}>{p.projectType}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 600,
                          background: p.isDemo ? '#fef3c7' : '#dcfce7',
                          color: p.isDemo ? '#92400e' : '#166534',
                        }}>
                          {p.status}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          {(p.regionCode === 'US_FDA' || p.regionCode === 'EU_EMA' || p.regionCode === 'JP_PMDA') && (
                            <button
                              type="button"
                              onClick={() => setActiveM1Project(p)}
                              title="Open Module 1"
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
                              <FolderOpen size={13} /> Open
                            </button>
                          )}
                          {p.isDemo && (
                            <button
                              type="button"
                              title="Reset Demo Project"
                              onClick={() => handleResetDemo(p)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '5px 10px',
                                borderRadius: '6px',
                                border: '1px solid #f59e0b',
                                background: '#fffbeb',
                                color: '#92400e',
                                fontSize: '12px',
                                fontWeight: 600,
                              }}
                            >
                              <RotateCcw size={13} /> Reset
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingProject(p)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '5px 10px',
                              borderRadius: '6px',
                              border: '1px solid var(--border)',
                              background: '#fff',
                              fontSize: '12px',
                              fontWeight: 600,
                            }}
                          >
                            <Eye size={13} /> View
                          </button>
                          {subTab === 'my' && (
                            pendingDeletionProjectIds.has(p.id) ? (
                              <span
                                title="Deletion request is pending admin approval"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: '5px 9px',
                                  borderRadius: '6px',
                                  background: '#fef3c7',
                                  color: '#92400e',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                }}
                              >
                                <Clock size={12} /> Pending Delete
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setDeletingProject(p);
                                  setDeleteReason('');
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '5px 10px',
                                  borderRadius: '6px',
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  color: '#b91c1c',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                }}
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {viewingProject && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 60,
        }}>
          <div style={{ width: '100%', maxWidth: '640px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                {viewingProject.projectName} ({viewingProject.projectCode})
              </h2>
              <button onClick={() => setViewingProject(null)} style={{ border: 'none', background: 'none' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
              <div><strong>Regulatory Region:</strong><div>{viewingProject.regionName}</div></div>
              <div><strong>Template Name:</strong><div>{viewingProject.templateName}</div></div>
              <div><strong>Publish Type:</strong><div>{viewingProject.publishType}</div></div>
              <div><strong>Project Type:</strong><div>{viewingProject.projectType}</div></div>
              <div><strong>Department:</strong><div>{viewingProject.department}</div></div>
              <div><strong>Client:</strong><div>{viewingProject.client}</div></div>
              {viewingProject.regionCode === 'US_FDA' && (
                <>
                  <div><strong>FDA Center:</strong><div>{viewingProject.applicationCenter || '-'}</div></div>
                  <div><strong>FDA Application:</strong><div>{viewingProject.applicationType || '-'}</div></div>
                  <div><strong>FDA Submission:</strong><div>{viewingProject.submissionType || '-'}</div></div>
                </>
              )}
              {viewingProject.regionCode === 'EU_EMA' && (
                <>
                  <div><strong>Procedure Type:</strong><div>{viewingProject.euProcedureType || '-'}</div></div>
                  <div><strong>Application Category:</strong><div>{viewingProject.euApplicationCategory || '-'}</div></div>
                  <div><strong>Application Type:</strong><div>{viewingProject.euApplicationType || '-'}</div></div>
                  <div><strong>Submission Type:</strong><div>{viewingProject.euSubmissionType || '-'}</div></div>
                  <div><strong>Procedure Number:</strong><div>{viewingProject.euProcedureNumber || '-'}</div></div>
                  <div><strong>Product Name:</strong><div>{viewingProject.euProductName || '-'}</div></div>
                  <div><strong>INN:</strong><div>{viewingProject.euInn || '-'}</div></div>
                  <div><strong>MAH:</strong><div>{viewingProject.euMah || '-'}</div></div>
                  <div><strong>RMS:</strong><div>{viewingProject.euRms || '-'}</div></div>
                  <div><strong>CMS:</strong><div>{viewingProject.euCms?.join(', ') || '-'}</div></div>
                  <div><strong>Regulatory Activity:</strong><div>{viewingProject.euRegulatoryActivity || '-'}</div></div>
                  <div><strong>Sequence Number:</strong><div>{viewingProject.euSequenceNumber || '-'}</div></div>
                  <div><strong>Related Sequence:</strong><div>{viewingProject.euRelatedSequence || '-'}</div></div>
                </>
              )}
              {viewingProject.regionCode === 'JP_PMDA' && (
                <>
                  <div><strong>Application Category:</strong><div>{viewingProject.jpApplicationCategory || '-'}</div></div>
                  <div><strong>Submission Type:</strong><div>{viewingProject.jpSubmissionType || '-'}</div></div>
                  <div><strong>PMDA Receipt Number:</strong><div>{viewingProject.jpReceiptNumber || '-'}</div></div>
                  <div><strong>Application Number:</strong><div>{viewingProject.jpApplicationNumber || '-'}</div></div>
                  <div><strong>Product Name:</strong><div>{viewingProject.jpProductName || '-'}</div></div>
                  <div><strong>Generic Name:</strong><div>{viewingProject.jpGenericName || '-'}</div></div>
                  <div><strong>Applicant Name:</strong><div>{viewingProject.jpApplicantName || '-'}</div></div>
                  <div><strong>Submission Classification:</strong><div>{viewingProject.jpSubmissionClassification || '-'}</div></div>
                  <div><strong>Sequence Number:</strong><div>{viewingProject.jpSequenceNumber || '-'}</div></div>
                  <div><strong>Previous Sequence:</strong><div>{viewingProject.jpPreviousSequence || '-'}</div></div>
                  <div><strong>Submission Route:</strong><div>{viewingProject.jpSubmissionRoute || '-'}</div></div>
                  <div><strong>Review Status:</strong><div>{viewingProject.jpReviewStatus || '-'}</div></div>
                </>
              )}
              <div><strong>Default Admin:</strong><div>{viewingProject.defaultAdminName}</div></div>
              <div><strong>Created By:</strong><div>{viewingProject.createdByName}</div></div>
              <div><strong>Creation Date:</strong><div>{viewingProject.createdAt ? new Date(viewingProject.createdAt).toLocaleString() : '—'}</div></div>
              <div><strong>Copy User Rights:</strong><div>{viewingProject.copyUserRights ? 'Yes' : 'No'}</div></div>
              <div><strong>Status:</strong><div>{viewingProject.status}</div></div>
              <div style={{ gridColumn: '1 / -1' }}><strong>Remarks:</strong><div>{viewingProject.remarks || '-'}</div></div>
            </div>
          </div>
        </div>
      )}

      {deletingProject && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 60,
        }}>
          <form
            onSubmit={handleRequestDeletion}
            style={{ width: '100%', maxWidth: '480px', background: '#fff', borderRadius: '12px', padding: '24px' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#b91c1c' }}>Request Project Deletion</h2>
              <button type="button" onClick={() => setDeletingProject(null)} style={{ border: 'none', background: 'none' }}>
                <X size={20} />
              </button>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.5 }}>
              Deleting <strong>{deletingProject.projectName}</strong> ({deletingProject.projectCode}) requires{' '}
              <strong>Admin approval</strong>. Once approved, the project and all its files in Google Drive will be permanently deleted.
            </p>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Reason for deletion (optional)
              </label>
              <textarea
                rows={3}
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Explain why this project should be deleted..."
                style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setDeletingProject(null)}
                style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '13px', fontWeight: 600 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleteSubmitting}
                style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#dc2626', color: '#fff', fontSize: '13px', fontWeight: 600 }}
              >
                {deleteSubmitting ? 'Sending Request...' : 'Send Delete Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
