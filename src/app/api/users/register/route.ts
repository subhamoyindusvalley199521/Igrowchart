import { NextResponse } from 'next/server';
import { createDemoUser, DuplicateDemoEmailError } from '@/lib/demo-user-management';
import { listUsers } from '@/lib/user-management';

export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const name = String(body.name || '').trim();
  const address = String(body.address || '').trim();
  const contactNumber = String(body.contactNumber || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!name || !address || !contactNumber || !email || !password) {
    return NextResponse.json({ success: false, error: 'All fields are required.' }, { status: 400 });
  }

  if (name.length > 255 || address.length > 1000 || contactNumber.length > 40 || email.length > 254 || password.length > 128) {
    return NextResponse.json({ success: false, error: 'One or more fields exceed the allowed length.' }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ success: false, error: 'Enter a valid email address.' }, { status: 400 });
  }

  if (password.length < 8) {
    return NextResponse.json({ success: false, error: 'Password must be at least 8 characters.' }, { status: 400 });
  }

  try {
    const existingUsers = await listUsers();
    if (existingUsers.some((user) => user.email.toLowerCase() === email)) {
      return NextResponse.json({ success: false, error: 'A user with this email already exists.' }, { status: 409 });
    }

    const user = await createDemoUser({
      name,
      address,
      contactNumber,
      email,
      password,
    });

    return NextResponse.json({ success: true, user: serializeUser(user) }, { status: 201 });
  } catch (error) {
    if (error instanceof DuplicateDemoEmailError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 409 });
    }
    const message = error instanceof Error ? error.message : 'Unable to create account.';
    console.error('Demo user registration failed:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

function serializeUser(user: { id: string; name: string; email: string; createdAt: string }) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt, demo: true };
}
