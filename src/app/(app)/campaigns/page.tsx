'use client'

import { useEffect, useState } from 'react'
import { Megaphone, Plus, Loader2, Target, Users, Mail, TrendingUp, Pencil, Trash2, Play, Pause } from 'lucide-react'
import toast from 'react-hot-toast'
import { Campaign, CampaignStatus } from '@/types'
import Link from 'next/link'

const STATUS_COLORS: Record<CampaignStatus, string> = {
  draft: 'bg-gray-100 text-gray-600',
  active: 'bg-green-100 text-green-700',
  paused: 'bg-amber-100 text-amber-700',
  completed: 'bg-blue-100 text-blue-700',
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)

  const fetchCampaigns = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/campaigns')
      const data = await res.json()
      setCampaigns(data.campaigns || [])
    } catch { toast.error('Failed to load campaigns') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchCampaigns() }, [])

  const updateStatus = async (id: string, status: CampaignStatus) => {
    await fetch(`/api/campaigns/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    fetchCampaigns()
    toast.success(`Campaign ${status}`)
  }

  const deleteCampaign = async (id: string) => {
    if (!confirm('Delete this campaign?')) return
    await fetch(`/api/campaigns/${id}`, { method: 'DELETE' })
    toast.success('Campaign deleted')
    fetchCampaigns()
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Campaigns</h1>
          <p className="text-muted-foreground text-sm mt-1">{campaigns.length} campaigns total</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus size={16} /> New Campaign
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="card p-5 h-48 animate-pulse bg-muted/30" />)}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="card p-16 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mb-4">
            <Megaphone size={24} className="text-muted-foreground" />
          </div>
          <h3 className="text-base font-bold mb-1">No campaigns yet</h3>
          <p className="text-sm text-muted-foreground mb-4">Create your first campaign to start outreach</p>
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <Plus size={16} /> Create Campaign
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {campaigns.map(campaign => {
            const openRate = campaign.emails_sent > 0 ? Math.round((campaign.emails_opened / campaign.emails_sent) * 100) : 0
            const replyRate = campaign.emails_sent > 0 ? Math.round((campaign.emails_replied / campaign.emails_sent) * 100) : 0
            return (
              <div key={campaign.id} className="card p-5 flex flex-col gap-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`status-badge ${STATUS_COLORS[campaign.status]}`}>{campaign.status}</span>
                    </div>
                    <h3 className="font-bold text-foreground text-sm truncate" style={{ fontFamily: 'Syne, sans-serif' }}>{campaign.name}</h3>
                    {campaign.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{campaign.description}</p>}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Leads', value: campaign.leads_count, icon: Users },
                    { label: 'Sent', value: campaign.emails_sent, icon: Mail },
                    { label: 'Replied', value: campaign.emails_replied, icon: TrendingUp },
                  ].map(({ label, value, icon: Icon }) => (
                    <div key={label} className="bg-muted/40 rounded-xl p-2.5 text-center">
                      <div className="text-lg font-bold text-foreground" style={{ fontFamily: 'Syne, sans-serif' }}>{value}</div>
                      <div className="text-xs text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>

                {/* Rates */}
                {campaign.emails_sent > 0 && (
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>Open: <strong className="text-foreground">{openRate}%</strong></span>
                    <span>Reply: <strong className="text-foreground">{replyRate}%</strong></span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1 border-t border-border/50">
                  <Link href={`/campaigns/${campaign.id}`} className="btn-ghost text-xs py-1.5 px-2">
                    <Pencil size={12} /> Edit
                  </Link>
                  {campaign.status === 'draft' && (
                    <button onClick={() => updateStatus(campaign.id, 'active')} className="btn-ghost text-xs py-1.5 px-2 text-green-600">
                      <Play size={12} /> Activate
                    </button>
                  )}
                  {campaign.status === 'active' && (
                    <button onClick={() => updateStatus(campaign.id, 'paused')} className="btn-ghost text-xs py-1.5 px-2 text-amber-600">
                      <Pause size={12} /> Pause
                    </button>
                  )}
                  <button onClick={() => deleteCampaign(campaign.id)} className="btn-ghost text-xs py-1.5 px-2 text-red-500 ml-auto">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && <CreateCampaignModal onClose={() => setShowModal(false)} onSuccess={() => { setShowModal(false); fetchCampaigns() }} />}
    </div>
  )
}

function CreateCampaignModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ name: '', description: '', goal: '', target_title: '', target_industry: '', target_location: '' })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name) { toast.error('Campaign name required'); return }
    setSaving(true)
    const res = await fetch('/api/campaigns', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setSaving(false); return }
    toast.success('Campaign created!')
    onSuccess()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl animate-in" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-5" style={{ fontFamily: 'Syne, sans-serif' }}>Create Campaign</h2>
        <form onSubmit={handleSubmit} className="space-y-3">
          {[
            { key: 'name', label: 'Campaign Name *', placeholder: 'Q3 SaaS Outreach' },
            { key: 'description', label: 'Description', placeholder: 'Targeting SaaS founders...' },
            { key: 'goal', label: 'Goal / Pitch', placeholder: 'Schedule a 15-min product demo call' },
            { key: 'target_title', label: 'Target Job Title', placeholder: 'CEO, Founder, CTO' },
            { key: 'target_industry', label: 'Target Industry', placeholder: 'SaaS, FinTech' },
            { key: 'target_location', label: 'Target Location', placeholder: 'United States' },
          ].map(f => (
            <div key={f.key}>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">{f.label}</label>
              <input className="input-field text-sm" placeholder={f.placeholder}
                value={form[f.key as keyof typeof form]}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} />
            </div>
          ))}
          <div className="flex gap-3 mt-4">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Target size={15} />}
              {saving ? 'Creating...' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
