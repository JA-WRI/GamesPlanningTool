//no substantial AI generated code
//delete this component once real authentication is implemented.
'use client';
import { useTransition } from 'react';
import type { SessionUser } from '@/server/auth/session';
import { switchDevUser } from '@/server/auth/dev-actions';

export default function DevUserToggle({
  users,
  currentUserId,
}: {
  users: SessionUser[];
  currentUserId: string;
}) {
  const [isPending, startTransition] = useTransition();

  if (users.length === 0) return null;

  return (
    <select
      value={currentUserId}
      disabled={isPending}
      onChange={(e) => {
        const id = e.target.value;
        startTransition(() => switchDevUser(id));
      }}
      aria-label="Switch user"
      className="header-select max-w-28 sm:max-w-56 disabled:opacity-60"
    >
      {users.map((u) => (
        <option key={u.id} value={u.id}>
          {u.name} ({u.role.toUpperCase()})
        </option>
      ))}
    </select>
  );
}
