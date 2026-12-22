import { Shield, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  adminApi,
  type AdminAuditLogRow,
  type AdminSessionRow,
  type AdminUserAccount,
} from '../services/api';

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF'] as const;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserAccount[]>([]);
  const [sessions, setSessions] = useState<AdminSessionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRow[]>([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<(typeof ROLES)[number]>('MANAGER');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await adminApi.getAdminUsers();
      setUsers(res.users);
      setSessions(res.sessions);
      setAuditLogs(res.auditLogs);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin users');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createAdminUser({ email, fullName, role, password });
      setEmail('');
      setFullName('');
      setPassword('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create admin user');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-pearl">Admin Access, Roles &amp; Audit Logs</h1>
        <p className="mt-1 text-xs text-zinc-muted">
          Role-based access control (Super Admin, Admin, Manager, Staff), active sessions, and activity logs
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={(e) => void handleCreate(e)}
        className="grid gap-4 rounded-lg border border-border-subtle bg-obsidian-surface p-5 text-xs md:grid-cols-5"
      >
        <input
          required
          placeholder="Full Name *"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
        />
        <input
          required
          type="email"
          placeholder="Email *"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as (typeof ROLES)[number])}
          className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <input
          required
          type="password"
          minLength={8}
          placeholder="Password (8+ chars) *"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded border border-border-subtle bg-charcoal px-3 py-2 text-pearl"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded bg-champagne px-4 py-2 font-semibold text-charcoal"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Add Admin User
        </button>
      </form>

      {/* Admin Users Table */}
      <div className="overflow-hidden rounded-lg border border-border-subtle bg-obsidian-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-obsidian-elevated text-zinc-muted uppercase">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Login</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-pearl">{u.fullName}</p>
                    <p className="text-[11px] text-zinc-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) =>
                        void adminApi.updateAdminUser(u.id, { role: e.target.value }).then(load)
                      }
                      className="rounded border border-border-subtle bg-charcoal px-2 py-1 text-xs text-pearl"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        void adminApi
                          .updateAdminUser(u.id, { isActive: !u.isActive })
                          .then(load)
                      }
                      className={`rounded px-2 py-0.5 text-[10px] ${
                        u.isActive
                          ? 'bg-emerald-950/60 text-emerald-300'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {u.isActive ? 'ACTIVE' : 'DISABLED'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-zinc-muted">
                    {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active Sessions */}
        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold text-champagne uppercase">
            <Shield className="h-3.5 w-3.5" />
            Active Login Sessions ({sessions.length})
          </h2>
          <div className="max-h-64 space-y-2 overflow-y-auto text-xs">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 rounded border border-border-subtle bg-charcoal p-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-pearl">
                    {s.adminUser.fullName} ({s.adminUser.role})
                  </p>
                  <p className="truncate text-[10px] text-zinc-muted">
                    {s.ipAddress || 'Local'} · Expires {new Date(s.expiresAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void adminApi.revokeAdminSession(s.id).then(load)}
                  title="Revoke Session"
                  className="rounded border border-red-900/50 p-1 text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Audit Logs */}
        <div className="rounded-lg border border-border-subtle bg-obsidian-surface p-5">
          <h2 className="mb-3 text-xs font-semibold text-champagne uppercase">
            Recent Admin Activity Logs
          </h2>
          <div className="max-h-64 space-y-2 overflow-y-auto text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-zinc-muted">No audit events recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="rounded border border-border-subtle bg-charcoal p-2.5">
                  <p className="font-medium text-pearl">
                    {log.action} · <span className="text-champagne">{log.entityType}</span>
                  </p>
                  <p className="text-[10px] text-zinc-muted">
                    {log.adminUser?.email || 'System'} · {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
