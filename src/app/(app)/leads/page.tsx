'use client'

import { useEffect, useState, useRef } from 'react'
import { Users, Plus, Upload, Search, Filter, Trash2, Mail, Loader2, ExternalLink, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { Lead, LeadStatus } from '@/types'
import Papa from 'papaparse'
import Link from 'next/link'

const STATUS_COLORS: Record<LeadStatus, string> = {
  new: 'bg-blue-100 text-blue-700',
  contacted: 'bg-purple-100 text-purple-700',
  opened: 'bg-amber-100 text-amber-700',
  replied: 'bg-green-100 text-green-700',
  interested: 'bg-emerald-100 text-emerald-700',
  not_interested: 'bg-gray-100 text-gray-600',
  bounced: 'bg-red-100 text-red-700',
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [showAddModal, setShowAddModal] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchLeads = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      const res = await fetch(`/api/leads?${params}`)
      const data = await res.json()
      setLeads(data.leads || [])
      setTotal(data.total || 0)
    } catch { toast.error('Failed to load leads') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchLeads() }, [search, statusFilter])

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data as Record<string, string>[]
        const leads = rows.map(row => ({
          first_name: row.first_name || row.firstName || row['First Name'] || '',
          last_name: row.last_name || row.lastName || row['Last Name'] || '',
          email: row.email || row.Email || '',
          title: row.title || row.Title || row.job_title || '',
          company: row.company || row.Company || '',
          phone: row.phone || row.Phone || '',
          linkedin_url: row.linkedin || row.linkedin_url || '',
          location: row.location || row.Location || '',
          industry: row.industry || row.Industry || '',
        })).filter(l => l.email && l.first_name)

        if (!leads.length) { toast.error('No valid leads found in CSV'); return }

        const res = await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ leads }),
        })
        const data = await res.json()
        if (!res.ok) { toast.error(data.error); return }
        toast.success(`Imported ${data.imported} leads!`)
        fetchLeads()
      },
      error: () => toast.error('Failed to parse CSV'),
    })
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleDelete = async (ids: string[]) => {
    if (!confirm(`Delete ${ids.length} lead(s)?`)) return
    for (const id of ids) {
      await fetch(`/api/leads/${id}`, { method: 'DELETE' })
    }
    toast.success(`Deleted ${ids.length} lead(s)`)
    setSelected(new Set())
    fetchLeads()
  }

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleAll = () => {
    setSelected(prev => prev.size === leads.length ? new Set() : new Set(leads.map(l => l.id)))
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Leads</h1>
          <p className="text-muted-foreground text-sm mt-1">{total.toLocaleString()} total leads</p>
        </div>
        <div className="flex gap-2">
          <input ref={fileRef} type="file" accept=".csv" onChange={handleCSVUpload} className="hidden" />
          <button onClick={() => fileRef.current?.click()} className="btn-secondary">
            <Upload size={16} /> Import CSV
          </button>
          <button onClick={() => setShowAddModal(true)} className="btn-primary">
            <Plus size={16} /> Add Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input className="input-field pl-9" placeholder="Search leads..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field w-40" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {(['new','contacted','opened','replied','interested','not_interested','bounced'] as LeadStatus[]).map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        {selected.size > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-muted-foreground">{selected.size} selected</span>
            <Link href={`/outbox?generate=true&lead_ids=${Array.from(selected).join(',')}`} className="btn-secondary text-xs py-2">
              <Mail size={14} /> Generate Emails
            </Link>
            <button onClick={() => handleDelete(Array.from(selected))} className="btn-secondary text-xs py-2 text-red-600 hover:text-red-700">
              <Trash2 size={14} />
            </button>
          </div>
        )}
        <button onClick={fetchLeads} className="btn-ghost p-2.5">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-10">
                  <input type="checkbox" checked={selected.size === leads.length && leads.length > 0}
                    onChange={toggleAll} className="rounded" />
                </th>
                <th>Name</th>
                <th>Company</th>
                <th>Title</th>
                <th>Status</th>
                <th>Score</th>
                <th>Source</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}><td colSpan={8}><div className="h-4 bg-muted/50 rounded animate-pulse my-1" /></td></tr>
                ))
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16 text-muted-foreground">
                    <Users size={32} className="mx-auto mb-2 opacity-30" />
                    No leads found. Import a CSV or use Lead Finder.
                  </td>
                </tr>
              ) : leads.map(lead => (
                <tr key={lead.id} className={selected.has(lead.id) ? 'bg-primary/5' : ''}>
                  <td>
                    <input type="checkbox" checked={selected.has(lead.id)}
                      onChange={() => toggleSelect(lead.id)} className="rounded" />
                  </td>
                  <td>
                    <div className="font-medium text-foreground">{lead.first_name} {lead.last_name}</div>
                    <div className="text-xs text-muted-foreground">{lead.email}</div>
                  </td>
                  <td>
                    <div className="text-sm">{lead.company}</div>
                    {lead.company_size && <div className="text-xs text-muted-foreground">{lead.company_size} employees</div>}
                  </td>
                  <td className="text-sm text-muted-foreground">{lead.title}</td>
                  <td>
                    <span className={`status-badge ${STATUS_COLORS[lead.status]}`}>
                      {lead.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    {lead.score !== undefined && (
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className={`h-full rounded-full ${lead.score >= 70 ? 'bg-green-500' : lead.score >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                            style={{ width: `${lead.score}%` }} />
                        </div>
                        <span className="text-xs text-muted-foreground">{lead.score}</span>
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      lead.source === 'apollo' ? 'bg-orange-100 text-orange-700' :
                      lead.source === 'csv' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {lead.source}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-1">
                      {lead.linkedin_url && (
                        <a href={lead.linkedin_url} target="_blank" rel="noopener noreferrer"
                          className="p-1.5 text-muted-foreground hover:text-primary rounded-lg hover:bg-primary/10 transition-colors">
                          <ExternalLink size={13} />
                        </a>
                      )}
                      <button onClick={() => handleDelete([lead.id])}
                        className="p-1.5 text-muted-foreground hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Lead Modal */}
      {showAddModal && <AddLeadModal onClose={() => setShowAddModal(false)} onSuccess={() => { setShowAddModal(false); fetchLeads() }} />}
    </div>
  )
}

function AddLeadModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', title: '', company: '', phone: '', linkedin_url: '', location: '', industry: '' })
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.first_name || !form.email || !form.company) { toast.error('Name, email and company required'); return }
    setSaving(true)
    const res = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error); setSaving(false); return }
    toast.success('Lead added!')
    onSuccess()
  }

  const fields = [
    { key: 'first_name', label: 'First Name *', placeholder: 'John' },
    { key: 'last_name', label: 'Last Name', placeholder: 'Doe' },
    { key: 'email', label: 'Email *', placeholder: 'john@company.com' },
    { key: 'title', label: 'Job Title', placeholder: 'CEO' },
    { key: 'company', label: 'Company *', placeholder: 'Acme Corp' },
    { key: 'phone', label: 'Phone', placeholder: '+1 555 000 0000' },
    { key: 'location', label: 'Location', placeholder: 'San Francisco, CA' },
    { key: 'industry', label: 'Industry', placeholder: 'SaaS' },
    { key: 'linkedin_url', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/...' },
  ]

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl animate-in" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-5" style={{ fontFamily: 'Syne, sans-serif' }}>Add Lead Manually</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
          {fields.map(f => (
            <div key={f.key} className={f.key === 'email' || f.key === 'linkedin_url' ? 'col-span-2' : ''}>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">{f.label}</label>
              <input className="input-field text-sm" placeholder={f.placeholder}
                value={form[f.key as keyof typeof form]}
                onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))} />
            </div>
          ))}
          <div className="col-span-2 flex gap-3 mt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <Loader2 size={15} className="animate-spin" /> : 'Add Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
