import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { searchApolloLeads, mapApolloLeadToLead } from '@/lib/apollo'
import { ApolloSearchParams } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: ApolloSearchParams & { import_to_db?: boolean; campaign_id?: string } = await request.json()
    const { import_to_db, campaign_id, ...searchParams } = body

    if (!searchParams.job_titles?.length && !searchParams.industries?.length && !searchParams.keywords?.length) {
      return NextResponse.json({ error: 'Please provide at least one search criterion' }, { status: 400 })
    }

    const { leads: apolloLeads, total, error: searchError } = await searchApolloLeads(searchParams)
    if (searchError) return NextResponse.json({ error: searchError }, { status: 400 })

    const mappedLeads = apolloLeads
      .filter(l => l.email)
      .map(l => mapApolloLeadToLead(l, user.id))

    if (!import_to_db) {
      return NextResponse.json({ leads: mappedLeads, total, preview: true })
    }

    if (!mappedLeads.length) {
      return NextResponse.json({ leads: [], total: 0, imported: 0 })
    }

    const leadsToInsert = campaign_id
      ? mappedLeads.map(l => ({ ...l, campaign_id }))
      : mappedLeads

    // Check for duplicates by email
    const emails = leadsToInsert.map(l => l.email)
    const { data: existing } = await supabase
      .from('leads')
      .select('email')
      .in('email', emails)
      .eq('user_id', user.id)

    const existingEmails = new Set(existing?.map(e => e.email) || [])
    const newLeads = leadsToInsert.filter(l => !existingEmails.has(l.email))

    if (!newLeads.length) {
      return NextResponse.json({ leads: [], total, imported: 0, skipped: leadsToInsert.length, message: 'All leads already exist' })
    }

    const { data: inserted, error: insertError } = await supabase
      .from('leads')
      .insert(newLeads)
      .select()

    if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 })

    // Update campaign leads count if campaign_id provided
    if (campaign_id && inserted?.length) {
      await supabase.rpc('increment_campaign_leads', {
        p_campaign_id: campaign_id,
        p_count: inserted.length
      }).then(() => {}).catch(() => {})
    }

    return NextResponse.json({
      leads: inserted,
      total,
      imported: inserted?.length || 0,
      skipped: existingEmails.size,
    })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
