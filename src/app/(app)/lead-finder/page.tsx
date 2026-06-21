'use client'

import { useState } from 'react'
import { Search, Zap, Download, CheckCircle, AlertCircle, Loader2, Building2, MapPin, Users, Briefcase } from 'lucide-react'
import toast from 'react-hot-toast'
import { Lead } from '@/types'

const JOB_TITLES = ['CEO', 'CTO', 'CMO', 'CFO', 'VP Sales', 'VP Marketing', 'VP Engineering', 'Head of Growth', 'Director of Sales', 'Director of Marketing', 'Founder', 'Co-Founder', 'Product Manager', 'Engineering Manager']
const INDUSTRIES = ['SaaS', 'FinTech', 'HealthTech', 'EdTech', 'E-commerce', 'Marketing', 'Consulting', 'Real Estate', 'Logistics', 'Manufacturing', 'Retail', 'Media', 'Legal', 'Insurance']
const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5000+']
const LOCATIONS = ['United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'India', 'Singapore', 'UAE', 'Netherlands']

export default function LeadFinderPage() {
  const [form, setForm] = useState({
    job_titles: [] as string[],
    industries: [] as string[],
    company_sizes: [] as string[],
    locations: [] as string[],
    keywords: '',
    per_page: 25,
  })
  const [previewLeads, setPreviewLeads] = useState<Partial<Lead>[]>([])
  const [total, setTotal] = useState(0)
  const [searching, setSearching] = useState(false)
  const [importing, setImporting] = useState(false)
  const [imported, setImported] = useState(false)

  const toggle = (field: keyof typeof form, value: string) => {
    const arr = form[field] as string[]
    setForm(f => ({ ...f, [field]: arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value] }))
  }

  const handleSearch = async () => {
    if (!form.job_titles.length && !form.industries.length && !form.keywords) {
      toast.error('Add at least one job title, industry, or keyword')
      return
    }
    setSearching(true)
    setImported(false)
    try {
      const res = await fetch('/api/apollo/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          keywords: form.keywords ? [form.keywords] : [],
          import_to_db: false,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Search failed')
      setPreviewLeads(data.leads || [])
      setTotal(data.total || 0)
      toast.success(`Found ${data.leads?.length || 0} leads`)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    } finally {
      setSearching(false)
    }
  }

  const handleImport = async () => {
    setImporting(true)
    try {
      const res = await fetch('/api/apollo/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          keywords: form.keywords ? [form.keywords] : [],
          import_to_db: true,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      setImported(true)
      toast.success(`Imported ${data.imported} leads! (${data.skipped || 0} duplicates skipped)`)
    } catch (err: unknown) {
      toast.error((err as Error).message)
    } finally {
      setImporting(false)
    }
  }

  const MultiSelect = ({ label, icon: Icon, options, field }: { label: string; icon: React.ElementType; options: string[]; field: keyof typeof form }) => (
    <div>
      <label className="flex items-center gap-2 text-sm font-semibold text-foreground mb-2">
        <Icon size={14} className="text-muted-foreground" /> {label}
      </label>
      <div className="flex flex-wrap gap-2">
        {options.map(opt => {
          const selected = (form[field] as string[]).includes(opt)
          return (
            <button key={opt} onClick={() => toggle(field, opt)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selected ? 'bg-primary text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
              }`}>
              {opt}
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="animate-in max-w-6xl">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Zap size={22} className="text-primary" />
            Lead Finder
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Search millions of B2B contacts via Apollo.io</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Search Form */}
        <div className="lg:col-span-2 space-y-5">
          <div className="card p-5 space-y-5">
            <MultiSelect label="Job Titles" icon={Briefcase} options={JOB_TITLES} field="job_titles" />
            <MultiSelect label="Industries" icon={Building2} options={INDUSTRIES} field="industries" />
            <MultiSelect label="Company Size" icon={Users} options={COMPANY_SIZES} field="company_sizes" />
            <MultiSelect label="Locations" icon={MapPin} options={LOCATIONS} field="locations" />

            <div>
              <label className="text-sm font-semibold text-foreground mb-2 block">Keywords (optional)</label>
              <input
                className="input-field"
                placeholder="e.g. Series A startup, remote-first..."
                value={form.keywords}
                onChange={e => setForm(f => ({ ...f, keywords: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-foreground mb-2 block">Results per search</label>
              <select className="input-field" value={form.per_page} onChange={e => setForm(f => ({ ...f, per_page: parseInt(e.target.value) }))}>
                {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n} leads</option>)}
              </select>
            </div>

            <button onClick={handleSearch} disabled={searching} className="btn-primary w-full justify-center">
              {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              {searching ? 'Searching Apollo...' : 'Search Leads'}
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-3">
          {previewLeads.length > 0 ? (
            <div className="card overflow-hidden">
              {/* Results header */}
              <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
                <div>
                  <span className="text-sm font-semibold">{previewLeads.length} leads found</span>
                  <span className="text-xs text-muted-foreground ml-2">({total.toLocaleString()} total available)</span>
                </div>
                <div className="flex gap-2">
                  {imported ? (
                    <span className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
                      <CheckCircle size={16} /> Imported!
                    </span>
                  ) : (
                    <button onClick={handleImport} disabled={importing} className="btn-primary text-xs py-2">
                      {importing ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                      {importing ? 'Importing...' : 'Import All to Leads'}
                    </button>
                  )}
                </div>
              </div>

              {/* Lead list */}
              <div className="divide-y divide-border/50 max-h-[600px] overflow-y-auto">
                {previewLeads.map((lead, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 hover:bg-muted/20 transition-colors">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-primary/40 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                      {lead.first_name?.[0]}{lead.last_name?.[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-foreground">{lead.first_name} {lead.last_name}</div>
                      <div className="text-xs text-muted-foreground">{lead.title} at {lead.company}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{lead.email}</div>
                      <div className="flex gap-3 mt-1">
                        {lead.location && <span className="text-xs text-muted-foreground/70">{lead.location}</span>}
                        {lead.industry && <span className="text-xs text-muted-foreground/70">{lead.industry}</span>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {lead.score !== undefined && (
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          lead.score >= 70 ? 'bg-green-100 text-green-700' :
                          lead.score >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {lead.score}%
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="card p-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
                <Search size={24} className="text-muted-foreground" />
              </div>
              <div className="text-base font-semibold text-foreground mb-1">Search for leads</div>
              <div className="text-sm text-muted-foreground max-w-xs">
                Select job titles, industries, and locations, then click Search Leads to find matching contacts.
              </div>
              {!process.env.NEXT_PUBLIC_APOLLO_CONFIGURED && (
                <div className="mt-4 flex items-center gap-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <AlertCircle size={14} />
                  Add your Apollo API key in Settings to enable lead search
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
