import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface SendEmailParams {
  to: string
  subject: string
  body: string
  fromName?: string
  replyTo?: string
}

export async function sendEmail(params: SendEmailParams): Promise<{
  success: boolean
  id?: string
  error?: string
}> {
  try {
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'outreach@yourdomain.com'
    const from = params.fromName ? `${params.fromName} <${fromEmail}>` : fromEmail

    // Convert plain text with \n to HTML
    const htmlBody = params.body
      .split('\n')
      .map(line => line.trim() === '' ? '<br/>' : `<p style="margin:0 0 12px 0;line-height:1.6;">${line}</p>`)
      .join('')

    const html = `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#1a1a1a;font-size:15px;">
          ${htmlBody}
        </body>
      </html>
    `

    const { data, error } = await resend.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html,
      text: params.body,
      reply_to: params.replyTo,
    })

    if (error) return { success: false, error: error.message }
    return { success: true, id: data?.id }
  } catch (error: unknown) {
    const err = error as Error
    return { success: false, error: err?.message || 'Failed to send email' }
  }
}

export async function sendBulkEmails(emails: Array<SendEmailParams & { leadId: string }>): Promise<{
  results: Array<{ leadId: string; success: boolean; id?: string; error?: string }>
}> {
  const results = []
  for (const email of emails) {
    const result = await sendEmail(email)
    results.push({ leadId: email.leadId, ...result })
    // Respect rate limits - 2 emails/sec max
    await new Promise(r => setTimeout(r, 500))
  }
  return { results }
}
