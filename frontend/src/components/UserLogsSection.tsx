import { useEffect, useState } from 'react';
import { Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api/client';
import { ActivityLogDto, MyGroupSummary } from '../types/auth';

interface UserLogsSectionProps {
  myGroups: MyGroupSummary[];
}

export function UserLogsSection({ myGroups }: UserLogsSectionProps) {
  const [view, setView] = useState<'my' | 'group'>('my');
  const [logs, setLogs] = useState<ActivityLogDto[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('');

  const loadLogs = async (targetPage: number) => {
    try {
      setLoading(true);
      setError('');
      const res = view === 'my'
        ? await api.getMyLogs({
            page: targetPage,
            size: 15,
            from: fromDate,
            to: toDate,
            module: moduleFilter,
            actionType: actionFilter,
          })
        : await api.getGroupLogs({
            page: targetPage,
            size: 15,
            groupId: groupFilter,
            from: fromDate,
            to: toDate,
            module: moduleFilter,
            actionType: actionFilter,
          });
      setLogs(res.items);
      setPage(res.page);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs(0);
  }, [view, fromDate, toDate, moduleFilter, actionFilter, groupFilter]);

  return (
    <section style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: '12px',
      padding: '24px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Activity size={20} color="#0f4c81" />
          <div>
            <h1 style={{ fontSize: '18px', fontWeight: 700 }}>Activity Logs</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Immutable audit trail of your activities and authorized group activities ({totalElements} records).
            </p>
          </div>
        </div>

        <div style={{ display: 'inline-flex', background: 'var(--surface-muted)', padding: '4px', borderRadius: '8px', border: '1px solid var(--border)' }}>
          {(['my', 'group'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setView(tab);
                setGroupFilter('');
              }}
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
              {tab === 'my' ? 'My Activity' : 'Group Activity'}
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '10px',
        marginBottom: '16px',
      }}>
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>From Date</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            style={{ width: '100%', padding: '7px 9px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>To Date</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            style={{ width: '100%', padding: '7px 9px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>Module</label>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            style={{ width: '100%', padding: '7px 9px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
          >
            <option value="">All Modules</option>
            <option value="AUTHENTICATION">Authentication</option>
            <option value="PROFILE_MANAGEMENT">Profile Management</option>
            <option value="DOCUMENTS">Documents</option>
            <option value="ECTD">eCTD</option>
            <option value="GROUPS">Groups</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>Activity Type</label>
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="e.g. LOGIN_SUCCESS"
            style={{ width: '100%', padding: '7px 9px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
          />
        </div>
        {view === 'group' && (
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>Group</label>
            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              style={{ width: '100%', padding: '7px 9px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
            >
              <option value="">All My Groups</option>
              {myGroups.map((g) => (
                <option key={`${g.type}-${g.id}`} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
        )}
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
              <th style={{ padding: '11px 12px' }}>Date & Time</th>
              <th style={{ padding: '11px 12px' }}>User Name</th>
              <th style={{ padding: '11px 12px' }}>Activity</th>
              <th style={{ padding: '11px 12px' }}>Module</th>
              <th style={{ padding: '11px 12px' }}>Description</th>
              <th style={{ padding: '11px 12px' }}>Result</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading activity logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  No activity records found.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '11px 12px', whiteSpace: 'nowrap' }}>
                    {log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}
                  </td>
                  <td style={{ padding: '11px 12px', fontWeight: 600 }}>{log.userName}</td>
                  <td style={{ padding: '11px 12px' }}>
                    <code style={{ fontSize: '12px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>
                      {log.actionType}
                    </code>
                  </td>
                  <td style={{ padding: '11px 12px' }}>{log.moduleSection}</td>
                  <td style={{ padding: '11px 12px' }}>
                    <div>{log.description}</div>
                    {log.remark && (
                      <div style={{ fontSize: '11px', color: '#0f4c81', marginTop: '3px' }}>
                        <strong>Remark:</strong> {log.remark}
                        {log.previousStatus && log.updatedStatus && (
                          <span style={{ color: 'var(--text-muted)', marginLeft: '6px' }}>
                            ({log.previousStatus} → {log.updatedStatus})
                          </span>
                        )}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '11px 12px' }}>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: '999px',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: log.result === 'SUCCESS' ? '#dcfce7' : '#fee2e2',
                      color: log.result === 'SUCCESS' ? '#166534' : '#991b1b',
                    }}>
                      {log.result}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '14px', fontSize: '13px' }}>
          <span style={{ color: 'var(--text-muted)' }}>
            Page {page + 1} of {totalPages}
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              disabled={page === 0}
              onClick={() => loadLogs(page - 1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid var(--border)',
                background: '#fff',
                opacity: page === 0 ? 0.5 : 1,
              }}
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => loadLogs(page + 1)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid var(--border)',
                background: '#fff',
                opacity: page + 1 >= totalPages ? 0.5 : 1,
              }}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
