import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const campaign_id = searchParams.get('campaign_id')
    const source = searchParams.get('source')
    const search = searchParams.get('search')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = (page - 1) * limit

    let query = supabase
      .from('leads')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (status) query = query.eq('status', status)
    if (campaign_id) query = query.eq('campaign_id', campaign_id)
    if (source) query = query.eq('source', source)
    if (search) query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%,company.ilike.%${search}%`)

    const { data, error, count } = await query
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ leads: data, total: count, page, limit })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { leads, ...singleLead } = body

    // Bulk import
    if (leads && Array.isArray(leads)) {
      const leadsWithUser = leads.map((l: Record<string, unknown>) => ({ ...l, user_id: user.id, source: l.source || 'csv' }))

      const emails = leadsWithUser.map((l: Record<string, unknown>) => l.email)
      const { data: existing } = await supabase.from('leads').select('email').in('email', emails as string[]).eq('user_id', user.id)
      const existingEmails = new Set(existing?.map(e => e.email) || [])
      const newLeads = leadsWithUser.filter((l: Record<string, unknown>) => !existingEmails.has(l.email as string))

      if (!newLeads.length) return NextResponse.json({ leads: [], imported: 0, skipped: leadsWithUser.length })

      const { data, error } = await supabase.from('leads').insert(newLeads).select()
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json({ leads: data, imported: data?.length || 0, skipped: existingEmails.size })
    }

    // Single lead
    const { data, error } = await supabase
      .from('leads')
      .insert({ ...singleLead, user_id: user.id, source: 'manual' })
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ lead: data })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
