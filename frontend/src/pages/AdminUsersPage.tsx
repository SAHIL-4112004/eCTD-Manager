import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Copy,
  Edit2,
  Eye,
  GraduationCap,
  KeyRound,
  LogOut,
  MoreVertical,
  Plus,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  AccountStatus,
  CreateUserPayload,
  StudentBatchSummary,
  UserAccount,
} from '../types/auth';

const CURRENT_YEAR = new Date().getFullYear();

const EMPTY_FORM: CreateUserPayload = {
  fullName: '',
  enrollmentNumber: '',
  email: '',
  contactNumber: '',
  department: '',
  passoutYear: CURRENT_YEAR + 1,
  status: 'ACTIVE',
};

const STATUS_STYLE: Record<AccountStatus, { bg: string; color: string }> = {
  ACTIVE: { bg: '#dcfce7', color: '#166534' },
  INACTIVE: { bg: '#f1f5f9', color: '#475569' },
  SUSPENDED: { bg: '#fee2e2', color: '#991b1b' },
};

export function AdminUsersPage() {
  const { user: currentAdmin, logout } = useAuth();
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [batches, setBatches] = useState<StudentBatchSummary[]>([]);
  const [selectedBatchYear, setSelectedBatchYear] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [form, setForm] = useState<CreateUserPayload>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [viewingUser, setViewingUser] = useState<UserAccount | null>(null);
  const [credentialsModal, setCredentialsModal] = useState<{
    email: string;
    enrollmentNumber: string;
    temporaryPassword: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const [openMenuYear, setOpenMenuYear] = useState<number | null>(null);
  const [statusDialog, setStatusDialog] = useState<{
    mode: 'INDIVIDUAL' | 'BULK';
    targetUser?: UserAccount;
    batch?: StudentBatchSummary;
    targetStatus: AccountStatus;
    reason: string;
  } | null>(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const loadData = async (batchYear: number | null = selectedBatchYear, search: string = searchQuery) => {
    try {
      setLoading(true);
      const [batchList, userList] = await Promise.all([
        api.listBatches(),
        batchYear !== null ? api.listBatchStudents(batchYear, search) : api.listUsers(),
      ]);
      setBatches(batchList);
      setUsers(userList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedBatchYear, searchQuery);
  }, [selectedBatchYear]);

  const handleBatchSearch = (e: FormEvent) => {
    e.preventDefault();
    loadData(selectedBatchYear, searchQuery);
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowFormModal(true);
  };

  const openEditModal = (u: UserAccount) => {
    setEditingUser(u);
    setForm({
      fullName: u.fullName,
      enrollmentNumber: u.enrollmentNumber,
      email: u.email,
      contactNumber: u.contactNumber,
      department: u.department,
      passoutYear: u.passoutYear ?? CURRENT_YEAR + 1,
      status: u.status,
    });
    setError('');
    setShowFormModal(true);
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (editingUser) {
        await api.updateUser(editingUser.id, form);
        setShowFormModal(false);
      } else {
        const res = await api.createUser(form);
        setShowFormModal(false);
        setCredentialsModal({
          email: res.user.email,
          enrollmentNumber: res.user.enrollmentNumber,
          temporaryPassword: res.temporaryPassword,
        });
      }
      await loadData(selectedBatchYear, searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save student');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmStatusChange = async (e: FormEvent) => {
    e.preventDefault();
    if (!statusDialog) return;
    if (statusDialog.targetStatus === 'SUSPENDED' && !statusDialog.reason.trim()) {
      setError('A reason is required when suspending.');
      return;
    }

    setStatusSubmitting(true);
    setError('');
    try {
      if (statusDialog.mode === 'INDIVIDUAL' && statusDialog.targetUser) {
        await api.updateUserStatus(
          statusDialog.targetUser.id,
          statusDialog.targetStatus,
          statusDialog.reason.trim() || undefined
        );
      } else if (statusDialog.mode === 'BULK' && statusDialog.batch) {
        await api.bulkUpdateBatchStatus(
          statusDialog.batch.passoutYear,
          statusDialog.targetStatus,
          statusDialog.reason.trim() || undefined
        );
      }
      setStatusDialog(null);
      await loadData(selectedBatchYear, searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setStatusSubmitting(false);
    }
  };

  const handleResetPassword = async (u: UserAccount) => {
    try {
      const res = await api.resetUserPassword(u.id);
      setCredentialsModal({
        email: u.email,
        enrollmentNumber: u.enrollmentNumber,
        temporaryPassword: res.temporaryPassword,
      });
      await loadData(selectedBatchYear, searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    }
  };

  const handleDeleteUser = async (u: UserAccount) => {
    if (!confirm(`Are you sure you want to permanently delete ${u.fullName} (${u.enrollmentNumber})? This action cannot be undone.`)) {
      return;
    }
    setError('');
    try {
      await api.deleteUser(u.id);
      await loadData(selectedBatchYear, searchQuery);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    }
  };

  const copyCredentials = () => {
    if (!credentialsModal) return;
    const text = `eCTD Management Login Credentials\nEmail: ${credentialsModal.email}\nEnrollment Number: ${credentialsModal.enrollmentNumber}\nTemporary Password: ${credentialsModal.temporaryPassword}\n(You will be required to change your password on first login.)`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayedUsers = selectedBatchYear === null && searchQuery.trim()
    ? users.filter((u) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          u.fullName.toLowerCase().includes(q) ||
          u.enrollmentNumber.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q)
        );
      })
    : users;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <header style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '14px 28px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Shield size={22} color="#0f4c81" />
            <span style={{ fontWeight: 700, fontSize: '16px' }}>eCTD Management — Admin Portal</span>
          </div>
          <nav style={{ display: 'flex', gap: '8px' }}>
            <Link
              to="/admin/users"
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
                color: 'var(--text-muted)',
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
            onClick={logout}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              background: 'var(--surface-muted)',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </header>

      <main style={{ maxWidth: '1600px', margin: '28px auto', padding: '0 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 700 }}>
              {selectedBatchYear !== null ? `Batch ${selectedBatchYear} Students` : 'Student & User Management'}
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              {selectedBatchYear !== null
                ? `Showing students in Pass-out Year ${selectedBatchYear}`
                : 'Register students, manage statuses, and organize pass-out batches automatically'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {selectedBatchYear !== null && (
              <button
                onClick={() => {
                  setSelectedBatchYear(null);
                  setSearchQuery('');
                }}
                style={{
                  padding: '9px 14px',
                  background: '#fff',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                Show All Users
              </button>
            )}
            <button
              onClick={openCreateModal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                background: 'var(--primary)',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '14px',
              }}
            >
              <Plus size={16} /> Add New Student
            </button>
          </div>
        </div>

        {error && (
          <div style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}

        <div className="admin-grid">
          {/* Left Panel: User Management */}
          <section>
            <form onSubmit={handleBatchSearch} style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} color="#64748b" style={{ position: 'absolute', left: '12px', top: '11px' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, enrollment number, email, or department..."
                  style={{
                    width: '100%',
                    padding: '9px 12px 9px 36px',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    background: '#fff',
                    fontSize: '13px',
                  }}
                />
              </div>
              {selectedBatchYear !== null && (
                <button
                  type="submit"
                  style={{
                    padding: '9px 14px',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                  }}
                >
                  Search
                </button>
              )}
            </form>

            <div style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
            }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                    <th style={{ padding: '12px 10px' }}>Full Name</th>
                    <th style={{ padding: '12px 10px' }}>Enrollment No.</th>
                    <th style={{ padding: '12px 10px' }}>Email</th>
                    <th style={{ padding: '12px 10px' }}>Department</th>
                    <th style={{ padding: '12px 10px' }}>Pass-out</th>
                    <th style={{ padding: '12px 10px' }}>Status</th>
                    <th style={{ padding: '12px 10px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        Loading...
                      </td>
                    </tr>
                  ) : displayedUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    displayedUsers.map((u) => {
                      const st = STATUS_STYLE[u.status];
                      return (
                        <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '12px 10px', fontWeight: 600 }}>
                            {u.fullName}
                            {u.role === 'ADMIN' && (
                              <span style={{
                                marginLeft: '6px',
                                padding: '2px 6px',
                                borderRadius: '999px',
                                fontSize: '10px',
                                background: '#e0e7ff',
                                color: '#3730a3',
                              }}>
                                ADMIN
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '12px 10px' }}>{u.enrollmentNumber}</td>
                          <td style={{ padding: '12px 10px', wordBreak: 'break-word' }}>{u.email}</td>
                          <td style={{ padding: '12px 10px' }}>{u.department}</td>
                          <td style={{ padding: '12px 10px' }}>{u.passoutYear ?? '-'}</td>
                          <td style={{ padding: '12px 10px' }}>
                            <span style={{
                              padding: '3px 8px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 600,
                              background: st.bg,
                              color: st.color,
                            }}>
                              {u.status}
                            </span>
                          </td>
                          <td style={{ padding: '12px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: '5px' }}>
                              <button
                                title="View Details"
                                onClick={() => setViewingUser(u)}
                                style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                title="Edit"
                                onClick={() => openEditModal(u)}
                                style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                              >
                                <Edit2 size={14} />
                              </button>
                              {u.id !== currentAdmin?.id && (
                                <>
                                  {u.status !== 'ACTIVE' && (
                                    <button
                                      title="Activate"
                                      onClick={() => setStatusDialog({ mode: 'INDIVIDUAL', targetUser: u, targetStatus: 'ACTIVE', reason: '' })}
                                      style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                                    >
                                      <UserCheck size={14} color="#16a34a" />
                                    </button>
                                  )}
                                  {u.status !== 'INACTIVE' && (
                                    <button
                                      title="Deactivate"
                                      onClick={() => setStatusDialog({ mode: 'INDIVIDUAL', targetUser: u, targetStatus: 'INACTIVE', reason: '' })}
                                      style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                                    >
                                      <UserX size={14} color="#64748b" />
                                    </button>
                                  )}
                                  {u.status !== 'SUSPENDED' && (
                                    <button
                                      title="Suspend"
                                      onClick={() => setStatusDialog({ mode: 'INDIVIDUAL', targetUser: u, targetStatus: 'SUSPENDED', reason: '' })}
                                      style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                                    >
                                      <AlertTriangle size={14} color="#dc2626" />
                                    </button>
                                  )}
                                  <button
                                    title="Reset Temporary Password"
                                    onClick={() => handleResetPassword(u)}
                                    style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                                  >
                                    <KeyRound size={14} color="#0f4c81" />
                                  </button>
                                  <button
                                    title="Delete User Permanently"
                                    onClick={() => handleDeleteUser(u)}
                                    style={{ padding: '5px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                                  >
                                    <Trash2 size={14} color="#dc2626" />
                                  </button>
                                </>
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
          </section>

          {/* Right Panel: Student Batches */}
          <aside style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '18px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <GraduationCap size={20} color="#0f4c81" />
              <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Student Batches</h2>
            </div>

            {batches.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                No batches yet. Batches are created automatically when you add students.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {batches.map((b) => {
                  const isSelected = selectedBatchYear === b.passoutYear;
                  return (
                    <div
                      key={b.batchId}
                      style={{
                        position: 'relative',
                        border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                        background: isSelected ? '#f0f9ff' : '#fff',
                        borderRadius: '10px',
                        padding: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <button
                          onClick={() => {
                            setSelectedBatchYear(b.passoutYear);
                            setSearchQuery('');
                          }}
                          style={{
                            border: 'none',
                            background: 'none',
                            textAlign: 'left',
                            fontWeight: 700,
                            fontSize: '14px',
                            color: '#0f172a',
                          }}
                        >
                          Batch {b.passoutYear} ({b.totalStudents} {b.totalStudents === 1 ? 'Student' : 'Students'})
                        </button>

                        <button
                          title="Batch Actions"
                          onClick={() => setOpenMenuYear(openMenuYear === b.passoutYear ? null : b.passoutYear)}
                          style={{
                            border: '1px solid var(--border)',
                            background: '#fff',
                            borderRadius: '6px',
                            padding: '4px',
                            display: 'flex',
                          }}
                        >
                          <MoreVertical size={14} />
                        </button>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', fontSize: '11px' }}>
                        <div style={{ background: '#f8fafc', padding: '4px 6px', borderRadius: '6px', textAlign: 'center' }}>
                          <div style={{ color: 'var(--text-muted)' }}>Total</div>
                          <div style={{ fontWeight: 700 }}>{b.totalStudents}</div>
                        </div>
                        <div style={{ background: '#dcfce7', color: '#166534', padding: '4px 6px', borderRadius: '6px', textAlign: 'center' }}>
                          <div>Active</div>
                          <div style={{ fontWeight: 700 }}>{b.activeStudents}</div>
                        </div>
                        <div style={{ background: '#f1f5f9', color: '#475569', padding: '4px 6px', borderRadius: '6px', textAlign: 'center' }}>
                          <div>Inactive</div>
                          <div style={{ fontWeight: 700 }}>{b.inactiveStudents}</div>
                        </div>
                        <div style={{ background: '#fee2e2', color: '#991b1b', padding: '4px 6px', borderRadius: '6px', textAlign: 'center' }}>
                          <div>Susp.</div>
                          <div style={{ fontWeight: 700 }}>{b.suspendedStudents}</div>
                        </div>
                      </div>

                      {openMenuYear === b.passoutYear && (
                        <div style={{
                          position: 'absolute',
                          right: '12px',
                          top: '42px',
                          background: '#fff',
                          border: '1px solid var(--border)',
                          borderRadius: '8px',
                          boxShadow: '0 10px 25px rgba(15, 23, 42, 0.15)',
                          zIndex: 20,
                          minWidth: '165px',
                          overflow: 'hidden',
                        }}>
                          {[
                            { label: 'View Students', action: () => { setSelectedBatchYear(b.passoutYear); setOpenMenuYear(null); } },
                            { label: 'Activate All', action: () => { setStatusDialog({ mode: 'BULK', batch: b, targetStatus: 'ACTIVE', reason: '' }); setOpenMenuYear(null); } },
                            { label: 'Deactivate All', action: () => { setStatusDialog({ mode: 'BULK', batch: b, targetStatus: 'INACTIVE', reason: '' }); setOpenMenuYear(null); } },
                            { label: 'Suspend All', danger: true, action: () => { setStatusDialog({ mode: 'BULK', batch: b, targetStatus: 'SUSPENDED', reason: '' }); setOpenMenuYear(null); } },
                          ].map((item) => (
                            <button
                              key={item.label}
                              onClick={item.action}
                              style={{
                                display: 'block',
                                width: '100%',
                                textAlign: 'left',
                                padding: '9px 12px',
                                border: 'none',
                                background: '#fff',
                                fontSize: '13px',
                                fontWeight: 500,
                                color: item.danger ? '#dc2626' : 'var(--text)',
                                borderBottom: '1px solid var(--border)',
                              }}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Add / Edit Student Modal */}
      {showFormModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 50,
        }}>
          <div style={{
            width: '100%',
            maxWidth: '580px',
            background: '#fff',
            borderRadius: '12px',
            padding: '24px',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                {editingUser ? 'Edit Student' : 'Add New Student'}
              </h2>
              <button onClick={() => setShowFormModal(false)} style={{ border: 'none', background: 'none' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveUser} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Full Name</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Student ID / Enrollment Number</label>
                <input
                  type="text"
                  required
                  value={form.enrollmentNumber}
                  onChange={(e) => setForm({ ...form, enrollmentNumber: e.target.value })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Contact Number</label>
                <input
                  type="text"
                  required
                  value={form.contactNumber}
                  onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Department</label>
                <input
                  type="text"
                  required
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Pass-out Year</label>
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  required
                  value={form.passoutYear}
                  onChange={(e) => setForm({ ...form, passoutYear: Number(e.target.value) })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Account Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as AccountStatus })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
              </div>

              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 600 }}
                >
                  {submitting ? 'Saving...' : editingUser ? 'Save Changes' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Confirmation Dialog (Individual & Bulk) */}
      {statusDialog && (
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
          <div style={{ width: '100%', maxWidth: '460px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
              Confirm Status Change
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              {statusDialog.mode === 'BULK' && statusDialog.batch
                ? `Are you sure you want to set all ${statusDialog.batch.totalStudents} students belonging to Batch ${statusDialog.batch.passoutYear} to ${statusDialog.targetStatus}?`
                : `Are you sure you want to set ${statusDialog.targetUser?.fullName} to ${statusDialog.targetStatus}?`}
            </p>

            <form onSubmit={handleConfirmStatusChange}>
              {statusDialog.targetStatus === 'SUSPENDED' && (
                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                    Suspension Reason (Required)
                  </label>
                  <input
                    type="text"
                    required
                    value={statusDialog.reason}
                    onChange={(e) => setStatusDialog({ ...statusDialog, reason: e.target.value })}
                    placeholder="Enter reason for suspension..."
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setStatusDialog(null)}
                  style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={statusSubmitting}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '8px',
                    border: 'none',
                    background: statusDialog.targetStatus === 'SUSPENDED' ? '#dc2626' : 'var(--primary)',
                    color: '#fff',
                    fontWeight: 600,
                  }}
                >
                  {statusSubmitting ? 'Updating...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-time Temporary Credentials Modal */}
      {credentialsModal && (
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
          <div style={{ width: '100%', maxWidth: '460px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
              Temporary Login Credentials
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
              Share these credentials with the student. This temporary password is shown only once and must be changed on first login.
            </p>
            <div style={{
              background: 'var(--surface-muted)',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '14px',
              fontSize: '13px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              marginBottom: '16px',
            }}>
              <div><strong>Email:</strong> {credentialsModal.email}</div>
              <div><strong>Enrollment Number:</strong> {credentialsModal.enrollmentNumber}</div>
              <div><strong>Temporary Password:</strong> <code>{credentialsModal.temporaryPassword}</code></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={copyCredentials}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: '#fff',
                  fontWeight: 600,
                }}
              >
                {copied ? <Check size={15} color="#16a34a" /> : <Copy size={15} />}
                {copied ? 'Copied' : 'Copy Credentials'}
              </button>
              <button
                onClick={() => setCredentialsModal(null)}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'var(--primary)',
                  color: '#fff',
                  fontWeight: 600,
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View User Details Modal */}
      {viewingUser && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          zIndex: 55,
        }}>
          <div style={{ width: '100%', maxWidth: '520px', background: '#fff', borderRadius: '12px', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>Student Details</h2>
              <button onClick={() => setViewingUser(null)} style={{ border: 'none', background: 'none' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
              <div><strong>Full Name:</strong><div>{viewingUser.fullName}</div></div>
              <div><strong>Enrollment Number:</strong><div>{viewingUser.enrollmentNumber}</div></div>
              <div><strong>Email:</strong><div>{viewingUser.email}</div></div>
              <div><strong>Contact:</strong><div>{viewingUser.contactNumber}</div></div>
              <div><strong>Department:</strong><div>{viewingUser.department}</div></div>
              <div><strong>Pass-out Year:</strong><div>{viewingUser.passoutYear ?? '-'}</div></div>
              <div><strong>Status / Role:</strong><div>{viewingUser.status} ({viewingUser.role})</div></div>
              <div><strong>Status Reason:</strong><div>{viewingUser.statusReason || '-'}</div></div>
              <div><strong>Created By:</strong><div>{viewingUser.createdBy || '-'}</div></div>
              <div><strong>Status Updated By:</strong><div>{viewingUser.statusUpdatedBy || '-'}</div></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
