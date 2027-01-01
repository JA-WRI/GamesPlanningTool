// Less than 50% AI generated to healp create fake sessions for temporary role toggle
// temporary: delete this file once real authentication is implemented
// (it becomes the auth provider's login/logout actions).
'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { DEV_USER_COOKIE, listDevUsers } from './session';

export async function switchDevUser(userId: string) {
  const users = await listDevUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) throw new Error('Unknown user.');

  (await cookies()).set(DEV_USER_COOKIE, userId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });

  // The current URL may be off-limits for the new role (e.g. /admin as NSO),
  // so let the home page pick the new user's dashboard.
  redirect('/');
}
