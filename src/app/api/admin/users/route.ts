import { NextResponse } from 'next/server';
import { createUser, listUsers, serializeUser, updateUser } from '@/lib/user-management';

export async function GET() {
  try {
    const users = await listUsers();
    return NextResponse.json({ success: true, users: users.map((user) => serializeUser(user, true)) });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (body.id) {
      const user = await updateUser(String(body.id), {
        name: body.name ? String(body.name) : undefined,
        email: body.email ? String(body.email) : undefined,
        password: body.password ? String(body.password) : undefined,
        subscriptionStatus: body.subscriptionStatus === 'active' ? 'active' : 'inactive',
        details: body.details !== undefined ? String(body.details) : undefined,
        channelLinks: Array.isArray(body.channelLinks) ? body.channelLinks : undefined,
        packageDetails: body.packageDetails ? body.packageDetails : undefined,
        performanceSummary: body.performanceSummary ? body.performanceSummary : undefined,
      });

      return NextResponse.json({ success: true, user: serializeUser(user, true) });
    }

    const user = await createUser({
      name: String(body.name || ''),
      email: String(body.email || ''),
      password: String(body.password || ''),
      subscriptionStatus: body.subscriptionStatus === 'active' ? 'active' : 'inactive',
      details: String(body.details || ''),
      channelLinks: Array.isArray(body.channelLinks) ? body.channelLinks : [],
      packageDetails: body.packageDetails ? body.packageDetails : undefined,
      performanceSummary: body.performanceSummary ? body.performanceSummary : undefined,
    });

    return NextResponse.json({ success: true, user: serializeUser(user) });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
