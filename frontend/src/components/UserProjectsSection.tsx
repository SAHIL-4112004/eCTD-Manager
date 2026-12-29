import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Clock, ExternalLink, Eye, FlaskConical, FolderKanban, FolderOpen, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import { ProjectConfigOptions, ProjectDeletionRequest, ProjectSummaryDto } from '../types/auth';
import { UsaModule1View } from './UsaModule1View';
import { EuModule1View } from './EuModule1View';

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

  const handleRegionChange = (newRegionId: string) => {
    setRegionId(newRegionId);
    const nextRegion = options?.regions?.find((r) => r.id === newRegionId);
    if (nextRegion?.code !== 'US_FDA') {
      setApplicationCenter('');
      setApplicationType('');
      setSubmissionType('');
    } else {
      setApplicationCenter('');
      setApplicationType('');
      setSubmissionType('');
    }
  };

  const resetForm = () => {
    setProjectName('');
    setTemplateId('');
    setPublishTypeId('');
    setRegionId('');
    setDepartmentId('');
    setClientId('');
    setProjectTypeId('');
    setApplicationCenter('');
    setApplicationType('');
    setSubmissionType('');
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
                  {options?.templates?.map((t) => (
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
                  {options?.publishTypes?.map((pt) => (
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
                          {(p.regionCode === 'US_FDA' || p.regionCode === 'EU_EMA') && (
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
