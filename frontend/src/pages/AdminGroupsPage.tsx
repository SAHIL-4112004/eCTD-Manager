import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit2, LogOut, Plus, Shield, Trash2, Users, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { GroupMemberRole, GroupPayload, UserAccount, UserGroup } from '../types/auth';

const EMPTY_GROUP: GroupPayload = {
  name: '',
  description: '',
  maxMembers: 5,
  members: [],
};

export function AdminGroupsPage() {
  const { user: currentAdmin, logout } = useAuth();
  const [groups, setGroups] = useState<UserGroup[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<UserGroup | null>(null);
  const [form, setForm] = useState<GroupPayload>(EMPTY_GROUP);
  const [submitting, setSubmitting] = useState(false);

  const loadGroups = async () => {
    try {
      setLoading(true);
      const groupList = await api.listGroups();
      setGroups(groupList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const openCreateModal = async () => {
    setError('');
    try {
      const users = await api.listAvailableUsers();
      setAvailableUsers(users);
      setEditingGroup(null);
      setForm(EMPTY_GROUP);
      setShowModal(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load available users');
    }
  };

  const openEditModal = async (g: UserGroup) => {
    setError('');
    try {
      const users = await api.listAvailableUsers(g.id);
      setAvailableUsers(users);
      setEditingGroup(g);
      setForm({
        name: g.name,
        description: g.description || '',
        maxMembers: g.maxMembers,
        members: g.members.map((m) => ({ userId: m.id, role: m.role })),
      });
      setShowModal(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load available users');
    }
  };

  const toggleMember = (userId: string) => {
    const exists = form.members.some((m) => m.userId === userId);
    if (exists) {
      setForm({ ...form, members: form.members.filter((m) => m.userId !== userId) });
    } else {
      if (form.members.length >= form.maxMembers) {
        return;
      }
      setForm({ ...form, members: [...form.members, { userId, role: 'CREATE' }] });
    }
  };

  const updateMemberRole = (userId: string, role: GroupMemberRole) => {
    setForm({
      ...form,
      members: form.members.map((m) => (m.userId === userId ? { ...m, role } : m)),
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.members.length > form.maxMembers) {
      setError(`Selected members (${form.members.length}) exceed the limit of ${form.maxMembers}`);
      return;
    }
    setSubmitting(true);
    try {
      if (editingGroup) {
        await api.updateGroup(editingGroup.id, form);
      } else {
        await api.createGroup(form);
      }
      setShowModal(false);
      await loadGroups();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save group');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (g: UserGroup) => {
    if (!confirm(`Delete group "${g.name}"?`)) return;
    try {
      await api.deleteGroup(g.id);
      await loadGroups();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete group');
    }
  };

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
                color: 'var(--text-muted)',
                fontSize: '13px',
                fontWeight: 600,
              }}
            >
              Users
            </Link>
            <Link
              to="/admin/groups"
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

      <main style={{ maxWidth: '1180px', margin: '28px auto', padding: '0 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 700 }}>User Groups</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Organize unassigned users into groups with Create or Review roles
            </p>
          </div>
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
            <Plus size={16} /> Create Group
          </button>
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

        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px',
          overflow: 'hidden',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                <th style={{ padding: '12px 16px' }}>Group Name</th>
                <th style={{ padding: '12px 16px' }}>Description</th>
                <th style={{ padding: '12px 16px' }}>Capacity (Members / Limit)</th>
                <th style={{ padding: '12px 16px' }}>Members & Roles</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading groups...
                  </td>
                </tr>
              ) : groups.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '28px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No groups created yet.
                  </td>
                </tr>
              ) : (
                groups.map((g) => (
                  <tr key={g.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{g.name}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--text-muted)' }}>{g.description || '-'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 600,
                        background: '#e0f2fe',
                        color: '#0f4c81',
                      }}>
                        <Users size={12} /> {g.members.length} / {g.maxMembers}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {g.members.length === 0 ? (
                        <span style={{ color: 'var(--text-muted)' }}>None</span>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {g.members.map((m) => (
                            <span
                              key={m.id}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                background: '#f1f5f9',
                                fontSize: '12px',
                              }}
                            >
                              <span>{m.fullName}</span>
                              <span style={{
                                padding: '1px 6px',
                                borderRadius: '999px',
                                fontSize: '10px',
                                fontWeight: 700,
                                background: m.role === 'CREATE' ? '#dcfce7' : '#fef3c7',
                                color: m.role === 'CREATE' ? '#166534' : '#92400e',
                              }}>
                                {m.role}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button
                          title="Edit Group"
                          onClick={() => openEditModal(g)}
                          style={{ padding: '6px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          title="Delete Group"
                          onClick={() => handleDelete(g)}
                          style={{ padding: '6px', borderRadius: '6px', border: '1px solid var(--border)', background: '#fff' }}
                        >
                          <Trash2 size={14} color="#dc2626" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>

      {showModal && (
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
            maxWidth: '600px',
            background: '#fff',
            borderRadius: '12px',
            padding: '24px',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700 }}>
                {editingGroup ? 'Edit Group' : 'Create New Group'}
              </h2>
              <button onClick={() => setShowModal(false)} style={{ border: 'none', background: 'none' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Group Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Regulatory Reviewers"
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Description
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional description"
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                  Number of People (Max Members)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.maxMembers}
                  onChange={(e) => setForm({ ...form, maxMembers: Math.max(1, Number(e.target.value) || 1) })}
                  style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  <span>Select Unassigned Users & Assign Role</span>
                  <span style={{ color: form.members.length >= form.maxMembers ? '#d97706' : 'var(--text-muted)' }}>
                    Selected: {form.members.length} / {form.maxMembers}
                  </span>
                </div>
                <div style={{
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  maxHeight: '220px',
                  overflowY: 'auto',
                  padding: '6px',
                }}>
                  {availableUsers.length === 0 ? (
                    <div style={{ padding: '14px', textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>
                      No unassigned users available.
                    </div>
                  ) : (
                    availableUsers.map((u) => {
                      const selected = form.members.find((m) => m.userId === u.id);
                      const disabled = !selected && form.members.length >= form.maxMembers;
                      return (
                        <div
                          key={u.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '7px 8px',
                            borderRadius: '6px',
                            opacity: disabled ? 0.5 : 1,
                            fontSize: '13px',
                          }}
                        >
                          <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: disabled ? 'not-allowed' : 'pointer', flex: 1 }}>
                            <input
                              type="checkbox"
                              checked={Boolean(selected)}
                              disabled={disabled}
                              onChange={() => toggleMember(u.id)}
                            />
                            <span>
                              <strong>{u.fullName}</strong> ({u.enrollmentNumber}) — {u.department}
                            </span>
                          </label>
                          {selected && (
                            <select
                              value={selected.role}
                              onChange={(e) => updateMemberRole(u.id, e.target.value as GroupMemberRole)}
                              style={{
                                padding: '4px 8px',
                                border: '1px solid var(--border)',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: 600,
                              }}
                            >
                              <option value="CREATE">Create</option>
                              <option value="REVIEW">Review</option>
                            </select>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 600 }}
                >
                  {submitting ? 'Saving...' : editingGroup ? 'Save Changes' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
