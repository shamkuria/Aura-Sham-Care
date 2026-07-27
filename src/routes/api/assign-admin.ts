import { createFileRoute } from '@tanstack/react-router';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

export const Route = createFileRoute('/api/assign-admin')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const userId = url.searchParams.get('user_id');
        if (!userId) {
          return new Response(JSON.stringify({ error: 'Missing user_id' }), { status: 400, headers: { 'content-type': 'application/json' } });
        }

        const { error } = await supabaseAdmin.from('user_roles').insert({ user_id: userId, role: 'admin' });
        if (error && !error.message?.includes('duplicate')) {
          return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'content-type': 'application/json' } });
        }

        return new Response(JSON.stringify({ ok: true, user_id: userId }), { status: 200, headers: { 'content-type': 'application/json' } });
      },
    },
  },
});
