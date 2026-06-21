import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const oneWeekAgo = new Date()
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)

    const [leadsResult, leadsWeekResult, emailsResult, campaignsResult] = await Promise.all([
      supabase.from('leads').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
      supabase.from('leads').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', oneWeekAgo.toISOString()),
      supabase.from('emails').select('status').eq('user_id', user.id),
      supabase.from('campaigns').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('status', 'active'),
    ])

    const emails = emailsResult.data || []
    const emailsSent = emails.filter(e => ['sent', 'opened', 'replied'].includes(e.status)).length
    const emailsOpened = emails.filter(e => ['opened', 'replied'].includes(e.status)).length
    const emailsReplied = emails.filter(e => e.status === 'replied').length

    return NextResponse.json({
      total_leads: leadsResult.count || 0,
      leads_this_week: leadsWeekResult.count || 0,
      emails_sent: emailsSent,
      emails_opened: emailsOpened,
      emails_replied: emailsReplied,
      open_rate: emailsSent > 0 ? Math.round((emailsOpened / emailsSent) * 100) : 0,
      reply_rate: emailsSent > 0 ? Math.round((emailsReplied / emailsSent) * 100) : 0,
      active_campaigns: campaignsResult.count || 0,
    })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
