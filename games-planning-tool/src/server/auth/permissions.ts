//No substantial AI generated Code
import { getSession } from './session';

export async function canEditNso(nsoId: string): Promise<boolean> {
  const session = await getSession();
  if (!session?.user) return false;
  // UUIDs from the URL may be typed in either case.
  if (session.user.role === 'nso')
    return session.user.nsoId?.toLowerCase() === nsoId.toLowerCase();
  return true;
}

export async function isAdmin(): Promise<boolean> {
  const session = await getSession();
  return session.user.role === 'admin';
}

// For actions that report failures by throwing.
export async function assertAdmin(
  message = 'You do not have permission to do this.',
): Promise<void> {
  if (!(await isAdmin())) throw new Error(message);
}
