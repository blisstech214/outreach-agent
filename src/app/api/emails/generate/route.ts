import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateColdEmail, generateBulkEmails } from '@/lib/ai/email-generator'

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { lead_id, lead_ids, campaign_id, goal, tone, save_to_db } = body

    // Bulk generation
    if (lead_ids && Array.isArray(lead_ids)) {
      const { data: leads, error: leadsError } = await supabase.from('leads').select('*').in('id', lead_ids).eq('user_id', user.id)
      if (leadsError) return NextResponse.json({ error: leadsError.message }, { status: 500 })

      let campaign = null
      if (campaign_id) {
        const { data } = await supabase.from('campaigns').select('*').eq('id', campaign_id).eq('user_id', user.id).single()
        campaign = data
      }

      const params = (leads || []).map(lead => ({ lead, campaign, goal, tone }))
      const { results } = await generateBulkEmails(params)

      if (save_to_db) {
        const emailsToInsert = results
          .filter(r => !r.error && r.subject)
          .map(r => ({
            user_id: user.id,
            lead_id: r.leadId,
            campaign_id: campaign_id || null,
            subject: r.subject,
            body: r.body,
            status: 'pending',
          }))

        if (emailsToInsert.length) {
          await supabase.from('emails').insert(emailsToInsert)
        }
      }

      return NextResponse.json({ results })
    }

    // Single generation
    if (!lead_id) return NextResponse.json({ error: 'lead_id is required' }, { status: 400 })

    const { data: lead, error: leadError } = await supabase.from('leads').select('*').eq('id', lead_id).eq('user_id', user.id).single()
    if (leadError) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

    let campaign = null
    if (campaign_id) {
      const { data } = await supabase.from('campaigns').select('*').eq('id', campaign_id).eq('user_id', user.id).single()
      campaign = data
    }

    const { subject, body: emailBody, error: genError } = await generateColdEmail({ lead, campaign, goal, tone })
    if (genError) return NextResponse.json({ error: genError }, { status: 500 })

    if (save_to_db) {
      const { data: emailData } = await supabase.from('emails').insert({
        user_id: user.id,
        lead_id,
        campaign_id: campaign_id || null,
        subject,
        body: emailBody,
        status: 'pending',
      }).select().single()
      return NextResponse.json({ subject, body: emailBody, email: emailData })
    }

    return NextResponse.json({ subject, body: emailBody })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
