import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Eye, FileCheck2, X } from 'lucide-react';
import { api } from '../api/client';
import { SubmissionDetail, SubmissionSummary } from '../types/auth';

export function UserSubmissionsSection() {
  const [view, setView] = useState<'my' | 'group'>('my');
  const [submissions, setSubmissions] = useState<SubmissionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState<SubmissionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadSubmissions = async (mode: 'my' | 'group') => {
    try {
      setLoading(true);
      setError('');
      const data = mode === 'my'
        ? await api.getMySubmissions()
        : await api.getGroupSubmissions();
      setSubmissions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions(view);
  }, [view]);

  const openDetails = async (id: string) => {
    try {
      setDetailLoading(true);
      setError('');
      const data = await api.getSubmissionDetails(id);
      setDetail(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load submission details');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <section style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '24px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <FileCheck2 size={20} color="#0f4c81" />
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700 }}>Finalized eCTD Submissions</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Only completed submissions where all five modules (Modules 1–5) are finalized appear here.
            </p>
          </div>
        </div>

        <div style={{ display: 'inline-flex', background: 'var(--surface-muted)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border)' }}>
          {(['my', 'group'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setView(tab)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: view === tab ? '#fff' : 'transparent',
                color: view === tab ? '#0f4c81' : 'var(--text-muted)',
                fontWeight: 600,
                fontSize: '13px',
                boxShadow: view === tab ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              {tab === 'my' ? 'My Submissions' : 'Group Submissions'}
            </button>
          ))}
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
          marginBottom: '14px',
        }}>
          {error}
        </div>
      )}

      <div style={{ border: '1px solid var(--border)', borderRadius: '10px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
              <th style={{ padding: '11px 12px' }}>Submission ID</th>
              <th style={{ padding: '11px 12px' }}>Submission Name</th>
              <th style={{ padding: '11px 12px' }}>Project Name</th>
              <th style={{ padding: '11px 12px' }}>Type</th>
              {view === 'group' && (
                <>
                  <th style={{ padding: '11px 12px' }}>Group</th>
                  <th style={{ padding: '11px 12px' }}>Created By</th>
                </>
              )}
              <th style={{ padding: '11px 12px' }}>Finalized Date</th>
              <th style={{ padding: '11px 12px' }}>Version</th>
              <th style={{ padding: '11px 12px' }}>Status</th>
              <th style={{ padding: '11px 12px', textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={view === 'group' ? 10 : 8} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading submissions...
                </td>
              </tr>
            ) : submissions.length === 0 ? (
              <tr>
                <td colSpan={view === 'group' ? 10 : 8} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No finalized submissions found.
                </td>
              </tr>
            ) : (
              submissions.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '11px 12px', fontWeight: 600 }}>{s.submissionCode}</td>
                  <td style={{ padding: '11px 12px' }}>{s.submissionName}</td>
                  <td style={{ padding: '11px 12px' }}>{s.projectName}</td>
                  <td style={{ padding: '11px 12px' }}>{s.submissionType}</td>
                  {view === 'group' && (
                    <>
                      <td style={{ padding: '11px 12px' }}>{s.groupName || '-'}</td>
                      <td style={{ padding: '11px 12px' }}>{s.createdByName}</td>
                    </>
                  )}
                  <td style={{ padding: '11px 12px' }}>{new Date(s.finalizedAt).toLocaleString()}</td>
                  <td style={{ padding: '11px 12px' }}>{s.version}</td>
                  <td style={{ padding: '11px 12px' }}>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: '#dcfce7',
                      color: '#166534',
                    }}>
                      {s.status}
                    </span>
                  </td>
                  <td style={{ padding: '11px 12px', textAlign: 'right' }}>
                    <button
                      type="button"
                      disabled={detailLoading}
                      onClick={() => openDetails(s.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        background: '#fff',
                        fontSize: '12px',
                        fontWeight: 600,
                      }}
                    >
                      <Eye size={13} /> Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {detail && (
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
          <div style={{
            width: '100%',
            maxWidth: '700px',
            background: '#fff',
            borderRadius: '12px',
            padding: '24px',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                  {detail.submission.submissionName} ({detail.submission.submissionCode})
                </h2>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  {detail.submission.projectName} • Version {detail.submission.version}
                </p>
              </div>
              <button onClick={() => setDetail(null)} style={{ border: 'none', background: 'none' }}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px', marginBottom: '18px', paddingBottom: '14px', borderBottom: '1px solid var(--border)' }}>
              <div><strong>Submission Type:</strong> {detail.submission.submissionType}</div>
              <div><strong>Finalized Date:</strong> {new Date(detail.submission.finalizedAt).toLocaleString()}</div>
              <div><strong>Creator:</strong> {detail.submission.createdByName} ({detail.submission.createdByEnrollment})</div>
              <div><strong>Creator Email:</strong> {detail.createdByEmail}</div>
              <div><strong>Department:</strong> {detail.createdByDepartment}</div>
              <div><strong>Group:</strong> {detail.submission.groupName || 'Individual'}</div>
            </div>

            <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>Module Completion (Modules 1–5)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px', marginBottom: '18px' }}>
              {[
                ['Module 1', detail.module1Completed],
                ['Module 2', detail.module2Completed],
                ['Module 3', detail.module3Completed],
                ['Module 4', detail.module4Completed],
                ['Module 5', detail.module5Completed],
              ].map(([label, done]) => (
                <div
                  key={String(label)}
                  style={{
                    padding: '8px',
                    borderRadius: '8px',
                    background: done ? '#dcfce7' : '#f1f5f9',
                    color: done ? '#166534' : '#475569',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                >
                  <CheckCircle2 size={14} /> {label}
                </div>
              ))}
            </div>

            <h3 style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px' }}>
              Google Drive Document References ({detail.documents.length})
            </h3>
            {detail.documents.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>No document references attached.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {detail.documents.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 12px',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      fontSize: '13px',
                    }}
                  >
                    <div>
                      <strong>Module {doc.moduleNumber}:</strong> {doc.fileName}{' '}
                      <span style={{
                        marginLeft: '6px',
                        padding: '2px 6px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        background: '#e0f2fe',
                        color: '#0f4c81',
                        fontWeight: 600,
                      }}>
                        {doc.fileType}
                      </span>
                    </div>
                    <a
                      href={doc.googleDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        color: '#0f4c81',
                        fontWeight: 600,
                        textDecoration: 'none',
                      }}
                    >
                      Open in Drive <ExternalLink size={14} />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
