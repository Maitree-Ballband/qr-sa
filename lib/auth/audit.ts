import type { SupabaseClient } from '@supabase/supabase-js'

export async function recordAudit(
  supabase: SupabaseClient,
  actorUserId: string,
  action: string,
  entityType: string,
  entityId?: string | null,
  details: Record<string, unknown> = {}
) {
  const { error } = await supabase.from('audit_logs').insert({
    actor_user_id: actorUserId,
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    details,
  })
  if (error) console.error('Audit log failed:', error.message)
}
