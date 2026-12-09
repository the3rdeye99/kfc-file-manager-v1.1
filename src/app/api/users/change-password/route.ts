import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getAdminAuth } from '@/lib/firebase-admin-server';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('session');

    if (!sessionCookie) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { uid, newPassword } = await request.json();

    if (!uid || typeof newPassword !== 'string' || newPassword.length < 6) {
      return NextResponse.json(
        { error: 'A target uid and a password of at least 6 characters are required' },
        { status: 400 }
      );
    }

    const auth = getAdminAuth();
    const decodedClaims = await auth.verifySessionCookie(sessionCookie.value);

    const isSelf = decodedClaims.uid === uid;
    const isSuperAdmin = decodedClaims.email === 'admin@kayodefilani.com';

    if (!isSelf && !isSuperAdmin) {
      return NextResponse.json(
        { error: 'You do not have permission to change this password' },
        { status: 403 }
      );
    }

    await auth.updateUser(uid, { password: newPassword });

    return NextResponse.json({ status: 'success' });
  } catch (error) {
    console.error('Error changing password:', error);
    return NextResponse.json(
      { error: 'Failed to change password' },
      { status: 500 }
    );
  }
}
