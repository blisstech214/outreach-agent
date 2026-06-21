'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Campaign } from '@/types'
import Link from 'next/link'

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<Partial<Campaign>>({})

  useEffect(() => {
    fetch(`/api/campaigns/${id}`)
      .then(r => r.json())
      .then(data => {
        setCampaign(data.campaign)
        setForm(data.campaign || {})
        setLoading(false)
      })
      .catch(() => { toast.error('Campaign not found'); router.push('/campaigns') })
  }, [id])

  const handleSave = async () => {
    setSaving(true)
    const res = await fetch(`/api/campaigns/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setSaving(false); return }
    setCampaign(data.campaign)
    toast.success('Campaign saved!')
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!confirm('Delete this campaign?')) return
    await fetch(`/api/campaigns/${id}`, { method: 'DELETE' })
    toast.success('Campaign deleted')
    router.push('/campaigns')
  }

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 size={24} className="animate-spin text-muted-foreground" /></div>

  const fields = [
    { key: 'name', label: 'Campaign Name', placeholder: 'Q3 SaaS Outreach', required: true },
    { key: 'description', label: 'Description', placeholder: 'Targeting SaaS founders...', textarea: true },
    { key: 'goal', label: 'Email Goal / Pitch', placeholder: 'Schedule a 15-min product demo call' },
    { key: 'target_title', label: 'Target Job Title', placeholder: 'CEO, Founder, CTO' },
    { key: 'target_industry', label: 'Target Industry', placeholder: 'SaaS, FinTech' },
    { key: 'target_company_size', label: 'Target Company Size', placeholder: '11-50, 51-200' },
    { key: 'target_location', label: 'Target Location', placeholder: 'United States' },
    { key: 'email_subject_template', label: 'Email Subject Template (optional)', placeholder: 'Quick question about {company}' },
    { key: 'email_body_template', label: 'Email Body Template (optional)', placeholder: 'Hi {first_name},\n\nI noticed {company} is...', textarea: true },
  ]

  return (
    <div className="animate-in max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/campaigns" className="btn-ghost p-2">
          <ArrowLeft size={16} />
        </Link>
        <div className="flex-1">
          <h1 className="page-title">{campaign?.name}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Edit campaign details</p>
        </div>
        <button onClick={handleDelete} className="btn-ghost text-red-500 hover:text-red-600 hover:bg-red-50">
          <Trash2 size={16} />
        </button>
        <button onClick={handleSave} disabled={saving} className="btn-primary">
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="card p-6 space-y-4">
        {/* Status */}
        <div>
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Status</label>
          <select className="input-field text-sm w-40" value={form.status || 'draft'}
            onChange={e => setForm(p => ({ ...p, status: e.target.value as Campaign['status'] }))}>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {fields.map(f => (
          <div key={f.key}>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">{f.label}</label>
            {f.textarea ? (
              <textarea className="input-field text-sm resize-none h-24" placeholder={f.placeholder}
                value={form[f.key as keyof Campaign] as string || ''}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
            ) : (
              <input className="input-field text-sm" placeholder={f.placeholder}
                value={form[f.key as keyof Campaign] as string || ''}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
            )}
          </div>
        ))}
      </div>

      {/* Stats */}
      {campaign && (
        <div className="card p-5 mt-4">
          <h3 className="text-sm font-bold mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>Campaign Stats</h3>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Leads', value: campaign.leads_count },
              { label: 'Sent', value: campaign.emails_sent },
              { label: 'Opened', value: campaign.emails_opened },
              { label: 'Replied', value: campaign.emails_replied },
            ].map(({ label, value }) => (
              <div key={label} className="bg-muted/40 rounded-xl p-3 text-center">
                <div className="text-xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>{value}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
