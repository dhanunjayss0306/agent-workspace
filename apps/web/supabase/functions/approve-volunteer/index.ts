import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

function sameSecret(left: string, right: string): boolean {
  if (!left || left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

function json(body: Record<string, string>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') return json({ error: 'POST required.' }, 405);

  const expected = Deno.env.get('VOLUNTEER_FORM_SECRET') || '';
  const provided = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!sameSecret(expected, provided)) return json({ error: 'Unauthorized form request.' }, 401);

  let email = '';
  try {
    const body = await request.json() as { email?: unknown };
    email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  } catch {
    return json({ error: 'A valid Google account email is required.' }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'A valid Google account email is required.' }, 400);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return json({ error: 'Volunteer approval service is not configured.' }, 500);

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, role')
    .eq('email', email)
    .maybeSingle();
  if (profileError) return json({ error: 'Unable to verify the applicant account.' }, 500);
  if (profile?.role === 'main_admin') {
    return json({ error: 'Main Admin role cannot be changed by a form.' }, 409);
  }

  const { error: approvalError } = await adminClient
    .from('volunteer_approvals')
    .upsert({ email, source: 'google_form', approved_at: new Date().toISOString() });
  if (approvalError) return json({ error: 'Volunteer approval could not be saved.' }, 500);

  if (profile?.id) {
    const { error: roleError } = await adminClient
      .from('profiles')
      .update({ role: 'volunteer_host' })
      .eq('id', profile.id);
    if (roleError) return json({ error: 'Volunteer role could not be assigned.' }, 500);
    return json({ status: 'role-assigned', next: 'Sign out and sign in again to refresh the account role.' });
  }

  return json({ status: 'approved', next: 'Sign in with this Google account to finish account setup.' });
});
