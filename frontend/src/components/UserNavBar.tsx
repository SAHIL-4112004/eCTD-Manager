import { Activity, FileCheck2, FolderKanban, LogOut, Shield, User as UserIcon } from 'lucide-react';
import React from 'react';

export type UserSectionId = 'user' | 'projects' | 'submissions' | 'logs';

interface NavItem {
  id: UserSectionId;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'user', label: 'User', icon: UserIcon },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'submissions', label: 'Submissions', icon: FileCheck2 },
  { id: 'logs', label: 'Logs', icon: Activity },
];

interface UserNavBarProps {
  activeSection: UserSectionId;
  onSelectSection: (section: UserSectionId) => void;
  userName: string;
  onLogout: () => void;
}

export function UserNavBar({
  activeSection,
  onSelectSection,
  userName,
  onLogout,
}: UserNavBarProps) {
  return (
    <header style={{
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      padding: '12px 24px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '12px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Shield size={22} color="#0f4c81" />
          <span style={{ fontWeight: 700, fontSize: '16px' }}>eCTD Management</span>
        </div>

        <nav aria-label="User sections" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: isActive ? '#e0f2fe' : 'transparent',
                  color: isActive ? '#0f4c81' : 'var(--text-muted)',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                <Icon size={15} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          {userName}
        </span>
        <button
          type="button"
          onClick={onLogout}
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
  );
}
