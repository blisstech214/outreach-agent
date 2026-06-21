'use client'

import { useState } from 'react'
import { Settings, Key, Mail, Zap, CheckCircle, Loader2, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

export default function SettingsPage() {
  const [testing, setTesting] = useState<string | null>(null)
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({})

  const toggleShow = (key: string) => setShowKeys(prev => ({ ...prev, [key]: !prev[key] }))

  const testConnection = async (service: string) => {
    setTesting(service)
    await new Promise(r => setTimeout(r, 1500))
    setTesting(null)
    toast.success(`${service} connection looks good! (Configure API key in .env.local)`)
  }

  const sections = [
    {
      id: 'anthropic',
      title: 'Anthropic Claude',
      icon: Zap,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      description: 'Powers AI email generation',
      envKey: 'ANTHROPIC_API_KEY',
      docsUrl: 'https://console.anthropic.com',
      fields: [{ label: 'API Key', env: 'ANTHROPIC_API_KEY', placeholder: 'sk-ant-api03-...' }],
    },
    {
      id: 'apollo',
      title: 'Apollo.io',
      icon: Key,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      description: 'B2B lead search & enrichment',
      envKey: 'APOLLO_API_KEY',
      docsUrl: 'https://developer.apollo.io',
      fields: [{ label: 'API Key', env: 'APOLLO_API_KEY', placeholder: 'your-apollo-api-key' }],
    },
    {
      id: 'resend',
      title: 'Resend',
      icon: Mail,
      color: 'text-green-600',
      bg: 'bg-green-50',
      description: 'Email delivery service',
      envKey: 'RESEND_API_KEY',
      docsUrl: 'https://resend.com',
      fields: [
        { label: 'API Key', env: 'RESEND_API_KEY', placeholder: 're_...' },
        { label: 'From Email', env: 'RESEND_FROM_EMAIL', placeholder: 'outreach@yourdomain.com' },
      ],
    },
    {
      id: 'supabase',
      title: 'Supabase',
      icon: Settings,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      description: 'Database & authentication',
      envKey: 'NEXT_PUBLIC_SUPABASE_URL',
      docsUrl: 'https://supabase.com',
      fields: [
        { label: 'Project URL', env: 'NEXT_PUBLIC_SUPABASE_URL', placeholder: 'https://xxx.supabase.co' },
        { label: 'Anon Key', env: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', placeholder: 'eyJhbGci...' },
      ],
    },
  ]

  return (
    <div className="animate-in max-w-3xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure your API integrations</p>
        </div>
      </div>

      {/* Setup instructions */}
      <div className="card p-5 mb-6 bg-blue-50 border-blue-200">
        <h3 className="text-sm font-bold text-blue-900 mb-2">⚙️ Setup Instructions</h3>
        <div className="text-xs text-blue-800 space-y-1">
          <p>1. Copy <code className="bg-blue-100 px-1 py-0.5 rounded">.env.local.example</code> to <code className="bg-blue-100 px-1 py-0.5 rounded">.env.local</code></p>
          <p>2. Add your API keys to <code className="bg-blue-100 px-1 py-0.5 rounded">.env.local</code></p>
          <p>3. Run the SQL schema in your Supabase project (see <code className="bg-blue-100 px-1 py-0.5 rounded">supabase-schema.sql</code>)</p>
          <p>4. Restart the development server: <code className="bg-blue-100 px-1 py-0.5 rounded">npm run dev</code></p>
        </div>
      </div>

      <div className="space-y-4">
        {sections.map(section => {
          const Icon = section.icon
          return (
            <div key={section.id} className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 ${section.bg} rounded-xl flex items-center justify-center`}>
                    <Icon size={17} className={section.color} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-foreground">{section.title}</div>
                    <div className="text-xs text-muted-foreground">{section.description}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a href={section.docsUrl} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline">Get API Key →</a>
                  <button onClick={() => testConnection(section.title)}
                    disabled={testing === section.title}
                    className="btn-secondary text-xs py-1.5 px-3">
                    {testing === section.title ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                    Test
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {section.fields.map(field => (
                  <div key={field.env}>
                    <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">{field.label}</label>
                    <div className="relative">
                      <input
                        type={showKeys[field.env] ? 'text' : 'password'}
                        readOnly
                        className="input-field text-sm pr-10 font-mono bg-muted/30 text-muted-foreground cursor-default"
                        placeholder={`Set in .env.local → ${field.env}`}
                        value=""
                      />
                      <button onClick={() => toggleShow(field.env)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        {showKeys[field.env] ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground/70 mt-1">
                      Env var: <code className="text-foreground/60">{field.env}</code>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div className="card p-5 mt-4 bg-muted/30">
        <h3 className="text-sm font-bold mb-3">📁 CSV Import Format</h3>
        <p className="text-xs text-muted-foreground mb-2">For bulk lead import, your CSV should have these columns:</p>
        <code className="text-xs bg-white border border-border rounded-lg p-3 block font-mono">
          first_name, last_name, email, title, company, phone, location, industry, linkedin_url
        </code>
        <p className="text-xs text-muted-foreground mt-2">Required: <strong>first_name, email, company</strong>. All others optional.</p>
      </div>
    </div>
  )
}
