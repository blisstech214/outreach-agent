import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendEmail, sendBulkEmails } from '@/lib/email/resend'

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const body = await request.json()
    const { email_id, email_ids, from_name } = body

    // Bulk send
    if (email_ids && Array.isArray(email_ids)) {
      const { data: emails, error: emailsError } = await supabase
        .from('emails')
        .select('*, lead:leads(*)')
        .in('id', email_ids)
        .eq('user_id', user.id)
        .eq('status', 'pending')

      if (emailsError) return NextResponse.json({ error: emailsError.message }, { status: 500 })
      if (!emails?.length) return NextResponse.json({ error: 'No pending emails found' }, { status: 400 })

      const sendParams = emails.map(email => ({
        leadId: email.id,
        to: email.lead?.email || '',
        subject: email.subject,
        body: email.body,
        fromName: from_name,
      })).filter(e => e.to)

      const { results } = await sendBulkEmails(sendParams)

      for (const result of results) {
        const updateData = result.success
          ? { status: 'sent', sent_at: new Date().toISOString(), resend_id: result.id }
          : { status: 'failed', error_message: result.error }

        await supabase.from('emails').update(updateData).eq('id', result.leadId)
      }

      // Update lead statuses for successful sends
      const successIds = results.filter(r => r.success).map(r => r.leadId)
      if (successIds.length) {
        const emailsToUpdate = emails.filter(e => successIds.includes(e.id))
        for (const email of emailsToUpdate) {
          if (email.lead_id) {
            await supabase.from('leads').update({ status: 'contacted' }).eq('id', email.lead_id).eq('status', 'new')
          }
        }
      }

      const sent = results.filter(r => r.success).length
      const failed = results.filter(r => !r.success).length
      return NextResponse.json({ sent, failed, results })
    }

    // Single send
    if (!email_id) return NextResponse.json({ error: 'email_id is required' }, { status: 400 })

    const { data: email, error: emailError } = await supabase
      .from('emails')
      .select('*, lead:leads(*)')
      .eq('id', email_id)
      .eq('user_id', user.id)
      .single()

    if (emailError || !email) return NextResponse.json({ error: 'Email not found' }, { status: 404 })
    if (!email.lead?.email) return NextResponse.json({ error: 'Lead email not found' }, { status: 400 })
    if (email.status === 'sent') return NextResponse.json({ error: 'Email already sent' }, { status: 400 })

    const { success, id: resendId, error: sendError } = await sendEmail({
      to: email.lead.email,
      subject: email.subject,
      body: email.body,
      fromName: from_name,
    })

    if (!success) {
      await supabase.from('emails').update({ status: 'failed', error_message: sendError }).eq('id', email_id)
      return NextResponse.json({ error: sendError }, { status: 500 })
    }

    await supabase.from('emails').update({ status: 'sent', sent_at: new Date().toISOString(), resend_id: resendId }).eq('id', email_id)
    await supabase.from('leads').update({ status: 'contacted' }).eq('id', email.lead_id).eq('status', 'new')

    return NextResponse.json({ success: true, resend_id: resendId })
  } catch (error: unknown) {
    const err = error as Error
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
