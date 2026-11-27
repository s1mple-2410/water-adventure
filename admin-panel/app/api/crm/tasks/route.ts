import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { createTask, deleteTask, getCrmDb, updateTask } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({ tasks: db.tasks });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || !String(body.title ?? '').trim()) {
    return NextResponse.json({ error: 'Task title is required.' }, { status: 400 });
  }
  const task = await createTask({
    title: String(body.title).trim(),
    description: body.description ? String(body.description) : undefined,
    status: body.status ?? 'Todo',
    priority: body.priority ?? 'Medium',
    dueDate: body.dueDate || undefined,
    assignedTo: body.assignedTo || auth.session.name,
    recordKind: body.recordKind || undefined,
    recordId: body.recordId || undefined,
    recordLabel: body.recordLabel || undefined,
  });
  return NextResponse.json({ task }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body?.id) return NextResponse.json({ error: 'Task ID is required.' }, { status: 400 });
  const { id, ...patch } = body;
  const task = await updateTask(String(id), patch);
  if (!task) return NextResponse.json({ error: 'Task not found.' }, { status: 404 });
  return NextResponse.json({ task });
}

export async function DELETE(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body?.id) return NextResponse.json({ error: 'Task ID is required.' }, { status: 400 });
  const ok = await deleteTask(String(body.id));
  return NextResponse.json({ ok });
}
