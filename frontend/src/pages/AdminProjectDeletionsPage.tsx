import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, LogOut, ShieldCheck, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ProjectDeletionRequest } from '../types/auth';

export function AdminProjectDeletionsPage() {
  const { user: currentAdmin, logout } = useAuth();
  const [requests, setRequests] = useState<ProjectDeletionRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [reviewTarget, setReviewTarget] = useState<{
    req: ProjectDeletionRequest;
    action: 'approve' | 'reject';
  } | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = async (filter = statusFilter) => {
    try {
      setLoading(true);
      setError('');
      const data = await api.listProjectDeletionRequests(filter);
      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load deletion requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests(statusFilter);
  }, [statusFilter]);

  const handleConfirmReview = async () => {
    if (!reviewTarget) return;
    try {
      setSubmitting(true);
      setError('');
      setSuccessMsg('');
      if (reviewTarget.action === 'approve') {
        await api.approveProjectDeletion(reviewTarget.req.id, reviewNote);
        setSuccessMsg(
          `Approved deletion of "${reviewTarget.req.projectName}" (${reviewTarget.req.projectCode}) and removed its Google Drive folder.`
        );
      } else {
        await api.rejectProjectDeletion(reviewTarget.req.id, reviewNote);
        setSuccessMsg(
          `Rejected deletion request for "${reviewTarget.req.projectName}" (${reviewTarget.req.projectCode}).`
        );
      }
      setReviewTarget(null);
      setReviewNote('');
      await loadRequests(statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process deletion request');
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (status: ProjectDeletionRequest['status']) => {
    if (status === 'APPROVED') return { bg: '#dcfce7', color: '#166534' };
    if (status === 'REJECTED') return { bg: '#fee2e2', color: '#991b1b' };
    return { bg: '#fef3c7', color: '#92400e' };
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header
        style={{
          background: '#fff',
          borderBottom: '1px solid var(--border)',
          padding: '14px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={22} color="#0f4c81" />
            <span style={{ fontWeight: 700, fontSize: '16px' }}>eCTD Management — Admin Portal</span>
          </div>
          <nav style={{ display: 'flex', gap: '8px' }}>
            <Link
              to="/admin/users"
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                textDecoration: 'none',
                color: 'var(--text-muted)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              Users & Batches
            </Link>
            <Link
              to="/admin/groups"
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                textDecoration: 'none',
                color: 'var(--text-muted)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              Groups
            </Link>
            <Link
              to="/admin/project-deletions"
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                textDecoration: 'none',
                background: '#e0f2fe',
                color: '#0f4c81',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              Deletion Requests
            </Link>
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Signed in as <strong>{currentAdmin?.fullName}</strong>
          </span>
          <button
            type="button"
            onClick={logout}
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
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <main style={{ maxWidth: '1280px', margin: '28px auto', padding: '0 24px' }}>
        <div
          style={{
            background: '#fff',
            borderRadius: '12px',
            border: '1px solid var(--border)',
            padding: '24px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '18px',
            }}
          >
            <div>
              <h1 style={{ fontSize: '20px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Trash2 size={20} color="#dc2626" /> Project Deletion Approval Requests
              </h1>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Approving a request permanently deletes the project record and removes its entire folder from Google Drive.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--border)',
                    background: statusFilter === tab ? 'var(--primary)' : '#fff',
                    color: statusFilter === tab ? '#fff' : 'var(--text)',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div style={{ padding: '10px 14px', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', marginBottom: '14px', fontSize: '13px' }}>
              {error}
            </div>
          )}
          {successMsg && (
            <div style={{ padding: '10px 14px', background: '#ecfdf5', color: '#065f46', borderRadius: '8px', marginBottom: '14px', fontSize: '13px' }}>
              {successMsg}
            </div>
          )}

          <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: '10px' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Project</th>
                  <th style={{ padding: '10px 12px' }}>Region / Client</th>
                  <th style={{ padding: '10px 12px' }}>Requested By</th>
                  <th style={{ padding: '10px 12px' }}>Reason</th>
                  <th style={{ padding: '10px 12px' }}>Requested At</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      Loading deletion requests...
                    </td>
                  </tr>
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No project deletion requests found.
                    </td>
                  </tr>
                ) : (
                  requests.map((r) => {
                    const badge = statusBadge(r.status);
                    return (
                      <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ fontWeight: 700 }}>{r.projectName}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.projectCode}</div>
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <div>{r.regionName}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.clientName}</div>
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ fontWeight: 600 }}>{r.requestedByName}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{r.requestedByEmail}</div>
                        </td>
                        <td style={{ padding: '10px 12px', maxWidth: '240px' }}>
                          {r.reason || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                        </td>
                        <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                          {new Date(r.requestedAt).toLocaleString()}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 700,
                              background: badge.bg,
                              color: badge.color,
                            }}
                          >
                            {r.status}
                          </span>
                          {r.reviewedByAdminName && (
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>
                              by {r.reviewedByAdminName}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {r.status === 'PENDING' ? (
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget({ req: r, action: 'approve' });
                                  setReviewNote('');
                                }}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  padding: '6px 10px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  background: '#dc2626',
                                  color: '#fff',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                }}
                              >
                                <Check size={13} /> Approve & Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget({ req: r, action: 'reject' });
                                  setReviewNote('');
                                }}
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
                                <X size={13} /> Reject
                              </button>
                            </div>
                          ) : (
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              {r.reviewNote || 'Processed'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {reviewTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 60,
          }}
        >
          <div style={{ width: '100%', maxWidth: '480px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <h2
              style={{
                fontSize: '18px',
                fontWeight: 700,
                marginBottom: '10px',
                color: reviewTarget.action === 'approve' ? '#b91c1c' : 'var(--text)',
              }}
            >
              {reviewTarget.action === 'approve' ? 'Approve Project Deletion' : 'Reject Deletion Request'}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.5 }}>
              {reviewTarget.action === 'approve' ? (
                <>
                  Are you sure you want to permanently delete <strong>{reviewTarget.req.projectName}</strong> (
                  {reviewTarget.req.projectCode})? This will remove the project from the database and delete its
                  folder from <strong>Google Drive</strong>.
                </>
              ) : (
                <>
                  Reject the deletion request for <strong>{reviewTarget.req.projectName}</strong> (
                  {reviewTarget.req.projectCode})? The project and its Google Drive files will remain intact.
                </>
              )}
            </p>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                Admin Note (optional)
              </label>
              <textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Optional note for audit record..."
                style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: '#fff',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmReview}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: reviewTarget.action === 'approve' ? '#dc2626' : 'var(--primary)',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {submitting
                  ? 'Processing...'
                  : reviewTarget.action === 'approve'
                    ? 'Approve & Delete Project'
                    : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
