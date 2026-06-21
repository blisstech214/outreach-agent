'use client'

import { useEffect, useState, useCallback } from 'react'
import { Mail, Zap, Send, Loader2, Search, Filter, CheckCircle, XCircle, Clock, Eye, MessageSquare, RefreshCw, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Email, EmailStatus, Lead, Campaign } from '@/types'

const STATUS_ICONS: Record<EmailStatus, React.ReactNode> = {
  pending: <Clock size={13} className="text-amber-500" />,
  sent: <CheckCircle size={13} className="text-blue-500" />,
  opened: <Eye size={13} className="text-violet-500" />,
  replied: <MessageSquare size={13} className="text-green-500" />,
  bounced: <XCircle size={13} className="text-red-500" />,
  failed: <XCircle size={13} className="text-red-500" />,
}

const STATUS_LABELS: Record<EmailStatus, string> = {
  pending: 'Pending',
  sent: 'Sent',
  opened: 'Opened',
  replied: 'Replied',
  bounced: 'Bounced',
  failed: 'Failed',
}

export default function OutboxPage() {
  const [emails, setEmails] = useState<Email[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sending, setSending] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [previewEmail, setPreviewEmail] = useState<Email | null>(null)

  const fetchEmails = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter) params.set('status', statusFilter)
      const res = await fetch(`/api/emails?${params}`)
      const data = await res.json()
      setEmails(data.emails || [])
      setTotal(data.total || 0)
    } catch { toast.error('Failed to load emails') }
    finally { setLoading(false) }
  }, [statusFilter])

  useEffect(() => { fetchEmails() }, [fetchEmails])

  const handleSendSelected = async () => {
    if (!selected.size) return
    setSending(true)
    try {
      const res = await fetch('/api/emails/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email_ids: Array.from(selected) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      toast.success(`Sent ${data.sent} emails! ${data.failed > 0 ? `(${data.failed} failed)` : ''}`)
      setSelected(new Set())
      fetchEmails()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    } finally {
      setSending(false)
    }
  }

  const handleDelete = async (ids: string[]) => {
    const res = await fetch('/api/emails', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email_ids: ids }),
    })
    if (res.ok) { toast.success('Deleted'); setSelected(new Set()); fetchEmails() }
  }

  const toggleSelect = (id: string) => {
    setSelected(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }

  const pendingSelected = Array.from(selected).filter(id => emails.find(e => e.id === id)?.status === 'pending')

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Outbox</h1>
          <p className="text-muted-foreground text-sm mt-1">{total} emails total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowGenerateModal(true)} className="btn-secondary">
            <Zap size={16} /> Generate Emails
          </button>
          {pendingSelected.length > 0 && (
            <button onClick={handleSendSelected} disabled={sending} className="btn-primary">
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              {sending ? 'Sending...' : `Send ${pendingSelected.length} Email${pendingSelected.length > 1 ? 's' : ''}`}
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <select className="input-field w-36" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {(['pending','sent','opened','replied','bounced','failed'] as EmailStatus[]).map(s => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        {selected.size > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-muted-foreground">{selected.size} selected</span>
            <button onClick={() => handleDelete(Array.from(selected))} className="btn-secondary text-xs py-2 text-red-600">
              <Trash2 size={13} /> Delete
            </button>
          </div>
        )}
        <button onClick={fetchEmails} className="btn-ghost p-2.5 ml-auto">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Emails Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-10">
                  <input type="checkbox"
                    checked={selected.size === emails.length && emails.length > 0}
                    onChange={() => setSelected(prev => prev.size === emails.length ? new Set() : new Set(emails.map(e => e.id)))}
                    className="rounded" />
                </th>
                <th>Recipient</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}><td colSpan={6}><div className="h-4 bg-muted/50 rounded animate-pulse my-1" /></td></tr>
                ))
              ) : emails.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-muted-foreground">
                    <Mail size={32} className="mx-auto mb-2 opacity-30" />
                    No emails yet. Generate emails from your leads.
                  </td>
                </tr>
              ) : emails.map(email => (
                <tr key={email.id} className={selected.has(email.id) ? 'bg-primary/5' : ''}>
                  <td>
                    <input type="checkbox" checked={selected.has(email.id)} onChange={() => toggleSelect(email.id)} className="rounded" />
                  </td>
                  <td>
                    <div className="font-medium text-foreground text-sm">
                      {email.lead ? `${(email.lead as Lead).first_name} ${(email.lead as Lead).last_name}` : 'Unknown'}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {email.lead ? (email.lead as Lead).email : ''} · {email.lead ? (email.lead as Lead).company : ''}
                    </div>
                  </td>
                  <td>
                    <div className="text-sm text-foreground max-w-xs truncate">{email.subject}</div>
                  </td>
                  <td>
                    <div className="flex items-center gap-1.5">
                      {STATUS_ICONS[email.status]}
                      <span className="text-xs font-medium text-foreground/70">{STATUS_LABELS[email.status]}</span>
                    </div>
                  </td>
                  <td className="text-xs text-muted-foreground">
                    {email.sent_at ? new Date(email.sent_at).toLocaleDateString() : new Date(email.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setPreviewEmail(email)} className="btn-ghost text-xs py-1 px-2">
                        <Eye size={12} /> Preview
                      </button>
                      {email.status === 'pending' && (
                        <button onClick={async () => {
                          const res = await fetch('/api/emails/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email_id: email.id }) })
                          const data = await res.json()
                          if (!res.ok) { toast.error(data.error); return }
                          toast.success('Email sent!'); fetchEmails()
                        }} className="btn-ghost text-xs py-1 px-2 text-primary">
                          <Send size={12} /> Send
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showGenerateModal && <GenerateEmailsModal onClose={() => setShowGenerateModal(false)} onSuccess={() => { setShowGenerateModal(false); fetchEmails() }} />}
      {previewEmail && <EmailPreviewModal email={previewEmail} onClose={() => setPreviewEmail(null)} />}
    </div>
  )
}

function GenerateEmailsModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [leads, setLeads] = useState<Lead[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set())
  const [campaignId, setCampaignId] = useState('')
  const [tone, setTone] = useState<'professional' | 'friendly' | 'direct'>('professional')
  const [goal, setGoal] = useState('')
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/leads?status=new&limit=100').then(r => r.json()),
      fetch('/api/campaigns').then(r => r.json()),
    ]).then(([leadsData, campaignsData]) => {
      setLeads(leadsData.leads || [])
      setCampaigns(campaignsData.campaigns || [])
      setLoading(false)
    })
  }, [])

  const handleGenerate = async () => {
    if (!selectedLeads.size) { toast.error('Select at least one lead'); return }
    setGenerating(true)
    try {
      const res = await fetch('/api/emails/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead_ids: Array.from(selectedLeads),
          campaign_id: campaignId || null,
          tone,
          goal,
          save_to_db: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      const succeeded = data.results?.filter((r: { error?: string }) => !r.error).length || 0
      toast.success(`Generated ${succeeded} emails!`)
      onSuccess()
    } catch (err: unknown) {
      toast.error((err as Error).message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-xl animate-in max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>Generate AI Emails</h2>
        <p className="text-sm text-muted-foreground mb-5">Claude will create personalized emails for each selected lead</p>

        <div className="space-y-4">
          {/* Campaign */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Campaign (optional)</label>
            <select className="input-field text-sm" value={campaignId} onChange={e => setCampaignId(e.target.value)}>
              <option value="">No campaign</option>
              {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* Tone & Goal */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Email Tone</label>
              <select className="input-field text-sm" value={tone} onChange={e => setTone(e.target.value as typeof tone)}>
                <option value="professional">Professional</option>
                <option value="friendly">Friendly</option>
                <option value="direct">Direct</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Goal / CTA</label>
              <input className="input-field text-sm" placeholder="Schedule a 15-min call" value={goal} onChange={e => setGoal(e.target.value)} />
            </div>
          </div>

          {/* Lead selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground">Select Leads ({selectedLeads.size} selected)</label>
              <button onClick={() => setSelectedLeads(prev => prev.size === leads.length ? new Set() : new Set(leads.map(l => l.id)))}
                className="text-xs text-primary hover:underline">
                {selectedLeads.size === leads.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>
            <div className="border border-border rounded-xl max-h-48 overflow-y-auto divide-y divide-border/50">
              {loading ? (
                <div className="p-4 text-center text-sm text-muted-foreground">Loading leads...</div>
              ) : leads.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">No new leads. Import or find leads first.</div>
              ) : leads.map(lead => (
                <label key={lead.id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 cursor-pointer">
                  <input type="checkbox" checked={selectedLeads.has(lead.id)}
                    onChange={() => setSelectedLeads(prev => { const next = new Set(prev); next.has(lead.id) ? next.delete(lead.id) : next.add(lead.id); return next })}
                    className="rounded" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{lead.first_name} {lead.last_name}</div>
                    <div className="text-xs text-muted-foreground">{lead.title} at {lead.company}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
          <button onClick={handleGenerate} disabled={generating || !selectedLeads.size} className="btn-primary flex-1 justify-center">
            {generating ? <Loader2 size={15} className="animate-spin" /> : <Zap size={15} />}
            {generating ? `Generating ${selectedLeads.size} emails...` : `Generate ${selectedLeads.size} Email${selectedLeads.size !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}

function EmailPreviewModal({ email, onClose }: { email: Email; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-xl shadow-xl animate-in" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-border">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs text-muted-foreground mb-1">To: {email.lead ? `${(email.lead as Lead).first_name} ${(email.lead as Lead).last_name} <${(email.lead as Lead).email}>` : ''}</div>
              <div className="font-bold text-foreground">{email.subject}</div>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground p-1">✕</button>
          </div>
        </div>
        <div className="p-5">
          <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{email.body}</div>
        </div>
      </div>
    </div>
  )
}
