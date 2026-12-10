import { NextResponse } from 'next/server';
import { verifyUser, serializeUser } from '@/lib/user-management';
import { verifyDemoUser } from '@/lib/demo-user-management';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ success: false, error: 'Email and password are required.' }, { status: 400 });
    }

    const user = await verifyUser(email, password);
    if (user) {
      return NextResponse.json({ success: true, user: serializeUser(user) });
    }

    const demoUser = await verifyDemoUser(email, password);
    if (!demoUser) {
      return NextResponse.json({ success: false, error: 'Invalid credentials.' }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        createdAt: demoUser.createdAt,
        demo: true,
      },
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
