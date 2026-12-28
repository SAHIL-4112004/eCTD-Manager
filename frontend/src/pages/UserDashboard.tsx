import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Edit2, KeyRound, Search, User as UserIcon, Users } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { GroupMemberProfile, MyGroupSummary, UserAccount } from '../types/auth';
import { UserNavBar, UserSectionId } from '../components/UserNavBar';
import { UserProjectsSection } from '../components/UserProjectsSection';
import { UserSubmissionsSection } from '../components/UserSubmissionsSection';
import { UserLogsSection } from '../components/UserLogsSection';

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export function UserDashboard() {
  const { user: authUser, setUser, logout } = useAuth();
  const [activeSection, setActiveSection] = useState<UserSectionId>('user');
  const [profile, setProfile] = useState<UserAccount | null>(authUser);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [profileMsg, setProfileMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [myGroups, setMyGroups] = useState<MyGroupSummary[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<MyGroupSummary | null>(null);
  const [groupMembers, setGroupMembers] = useState<GroupMemberProfile[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [profileData, groupsData] = await Promise.all([
          api.getUserProfile(),
          api.getMyGroups(),
        ]);
        setProfile(profileData);
        setUser(profileData);
        setEmail(profileData.email);
        setContactNumber(profileData.contactNumber);
        setMyGroups(groupsData);
      } catch (err) {
        setProfileMsg({
          type: 'error',
          text: err instanceof Error ? err.message : 'Failed to load profile',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const handleOpenGroup = async (group: MyGroupSummary) => {
    setSelectedGroup(group);
    setMemberSearch('');
    setDepartmentFilter('');
    setMembersLoading(true);
    try {
      const members = await api.getMyGroupMembers(group.type, group.id);
      setGroupMembers(members);
    } catch {
      setGroupMembers([]);
    } finally {
      setMembersLoading(false);
    }
  };

  const departments = useMemo(() => {
    const set = new Set(groupMembers.map((m) => m.department).filter(Boolean));
    return Array.from(set).sort();
  }, [groupMembers]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return groupMembers.filter((m) => {
      const matchesQuery =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.enrollmentNumber.toLowerCase().includes(q);
      const matchesDept =
        !departmentFilter || m.department.toLowerCase() === departmentFilter.toLowerCase();
      return matchesQuery && matchesDept;
    });
  }, [groupMembers, memberSearch, departmentFilter]);

  const handleStartEdit = () => {
    if (!profile) return;
    setEmail(profile.email);
    setContactNumber(profile.contactNumber);
    setProfileMsg(null);
    setEditing(true);
  };

  const handleCancelEdit = () => {
    if (profile) {
      setEmail(profile.email);
      setContactNumber(profile.contactNumber);
    }
    setProfileMsg(null);
    setEditing(false);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const updated = await api.updateUserProfile(email, contactNumber);
      setProfile(updated);
      setUser(updated);
      setEditing(false);
      setProfileMsg({ type: 'success', text: 'Profile details updated successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update profile',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      setPasswordMsg({
        type: 'error',
        text: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await api.changeUserPassword(currentPassword, newPassword);
      setProfile(res.user);
      setUser(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg({ type: 'success', text: res.message });
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update password',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading && !profile) {
    return (
      <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
        Loading profile...
      </div>
    );
  }

  if (!profile) return null;

  const profileFields = [
    ['Full Name', profile.fullName],
    ['Student ID / Enrollment Number', profile.enrollmentNumber],
    ['Email Address', profile.email],
    ['Contact Number', profile.contactNumber],
    ['Department', profile.department],
    ['Pass-out Year', profile.passoutYear ? String(profile.passoutYear) : '-'],
    ['Account Status', profile.status],
    ['Account Creation Date', profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : '—'],
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <UserNavBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        userName={profile.fullName}
        onLogout={logout}
      />

      <main style={{ maxWidth: '1160px', margin: '28px auto', padding: '0 24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {activeSection === 'user' && (
          <>
            {/* 1. My Profile */}
            <section style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '24px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: '#e0f2fe',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <UserIcon size={22} color="#0f4c81" />
                  </div>
                  <div>
                    <h1 style={{ fontSize: '18px', fontWeight: 700 }}>My Profile — {profile.fullName}</h1>
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      {profile.department}{profile.passoutYear ? ` • Batch ${profile.passoutYear}` : ''}
                    </p>
                  </div>
                </div>

                {!editing && (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid var(--border)',
                      background: '#fff',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    <Edit2 size={14} /> Edit Details
                  </button>
                )}
              </div>

              {profileMsg && (
                <div style={{
                  background: profileMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${profileMsg.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
                  color: profileMsg.type === 'success' ? '#166534' : '#b91c1c',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px',
                }}>
                  {profileMsg.text}
                </div>
              )}

              {!editing ? (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '16px',
                  borderTop: '1px solid var(--border)',
                  paddingTop: '18px',
                }}>
                  {profileFields.map(([label, value]) => (
                    <div key={label}>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '2px' }}>{label}</div>
                      <div style={{ fontSize: '14px', fontWeight: 600 }}>{value}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} style={{ borderTop: '1px solid var(--border)', paddingTop: '18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Full Name (Read-only)</label>
                    <input type="text" disabled value={profile.fullName} style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--surface-muted)', fontSize: '13px' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Enrollment Number (Read-only)</label>
                    <input type="text" disabled value={profile.enrollmentNumber} style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--surface-muted)', fontSize: '13px' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Department (Read-only)</label>
                    <input type="text" disabled value={profile.department} style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--surface-muted)', fontSize: '13px' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>Pass-out Year (Read-only)</label>
                    <input type="text" disabled value={profile.passoutYear ?? '-'} style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--surface-muted)', fontSize: '13px' }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Contact Number</label>
                    <input
                      type="text"
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid var(--border)', background: '#fff', fontSize: '13px' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 600, fontSize: '13px' }}
                    >
                      {savingProfile ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* 2. Account Settings — Change Password */}
            <section style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '24px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <KeyRound size={18} color="#0f4c81" />
                <h2 style={{ fontSize: '16px', fontWeight: 700 }}>Account Settings — Change Password</h2>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Use at least 8 characters with uppercase, lowercase, number, and special character. Changing your password signs out other active sessions.
              </p>

              {passwordMsg && (
                <div style={{
                  background: passwordMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                  border: `1px solid ${passwordMsg.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
                  color: passwordMsg.type === 'success' ? '#166534' : '#b91c1c',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px',
                }}>
                  {passwordMsg.text}
                </div>
              )}

              <form onSubmit={handleChangePassword} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>New Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    style={{ width: '100%', padding: '9px 10px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '13px' }}
                  />
                </div>
                <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    disabled={savingPassword}
                    style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', background: 'var(--primary)', color: '#fff', fontWeight: 600, fontSize: '13px' }}
                  >
                    {savingPassword ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </section>

            {/* 3. My Groups */}
            <section style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              padding: '24px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                <Users size={18} color="#0f4c81" />
                <h2 style={{ fontSize: '16px', fontWeight: 700 }}>My Groups</h2>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                View your batch and assigned groups, and connect with other members.
              </p>

              {myGroups.length === 0 ? (
                <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  You are not assigned to any groups yet.
                </p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
                  {myGroups.map((g) => {
                    const isSelected = selectedGroup?.id === g.id && selectedGroup?.type === g.type;
                    return (
                      <div
                        key={`${g.type}-${g.id}`}
                        style={{
                          border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                          background: isSelected ? '#f0f9ff' : 'var(--surface-muted)',
                          borderRadius: '10px',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '12px',
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <strong style={{ fontSize: '15px' }}>{g.name}</strong>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '11px',
                              fontWeight: 600,
                              background: g.type === 'BATCH' ? '#e0f2fe' : '#e0e7ff',
                              color: g.type === 'BATCH' ? '#0f4c81' : '#3730a3',
                            }}>
                              {g.type === 'BATCH' ? 'Pass-out Batch' : g.myRole || 'Group'}
                            </span>
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                            {g.passoutYear ? `Pass-out Year: ${g.passoutYear} • ` : ''}
                            Total Members: <strong>{g.totalMembers}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenGroup(g)}
                          style={{
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--border)',
                            background: '#fff',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: '#0f4c81',
                          }}
                        >
                          {isSelected ? 'Viewing Members' : 'View Members'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedGroup && (
                <div style={{ marginTop: '22px', borderTop: '1px solid var(--border)', paddingTop: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: 700 }}>
                      Other Members in {selectedGroup.name} ({filteredMembers.length})
                    </h3>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <div style={{ position: 'relative' }}>
                        <Search size={14} color="#64748b" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                        <input
                          type="text"
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                          placeholder="Search name or enrollment no..."
                          style={{
                            padding: '7px 10px 7px 30px',
                            border: '1px solid var(--border)',
                            borderRadius: '8px',
                            fontSize: '13px',
                            minWidth: '220px',
                          }}
                        />
                      </div>
                      <select
                        value={departmentFilter}
                        onChange={(e) => setDepartmentFilter(e.target.value)}
                        style={{
                          padding: '7px 10px',
                          border: '1px solid var(--border)',
                          borderRadius: '8px',
                          fontSize: '13px',
                        }}
                      >
                        <option value="">All Departments</option>
                        {departments.map((dept) => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {membersLoading ? (
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Loading members...</p>
                  ) : filteredMembers.length === 0 ? (
                    <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      No other members found in this group.
                    </p>
                  ) : (
                    <div style={{ border: '1px solid var(--border)', borderRadius: '10px', overflow: 'hidden' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ background: 'var(--surface-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                            <th style={{ padding: '10px 12px' }}>Full Name</th>
                            <th style={{ padding: '10px 12px' }}>Enrollment No.</th>
                            <th style={{ padding: '10px 12px' }}>Email</th>
                            <th style={{ padding: '10px 12px' }}>Contact</th>
                            <th style={{ padding: '10px 12px' }}>Department</th>
                            <th style={{ padding: '10px 12px' }}>Pass-out Year</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredMembers.map((m) => (
                            <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                              <td style={{ padding: '10px 12px', fontWeight: 600 }}>{m.fullName}</td>
                              <td style={{ padding: '10px 12px' }}>{m.enrollmentNumber}</td>
                              <td style={{ padding: '10px 12px', wordBreak: 'break-word' }}>{m.email}</td>
                              <td style={{ padding: '10px 12px' }}>{m.contactNumber}</td>
                              <td style={{ padding: '10px 12px' }}>{m.department}</td>
                              <td style={{ padding: '10px 12px' }}>{m.passoutYear ?? '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </section>
          </>
        )}

        {activeSection === 'projects' && <UserProjectsSection />}

        {activeSection === 'submissions' && <UserSubmissionsSection />}

        {activeSection === 'logs' && <UserLogsSection myGroups={myGroups} />}
      </main>
    </div>
  );
}
