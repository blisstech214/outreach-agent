'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Loader2, Mail, Lock, User } from 'lucide-react'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const supabase = createClient()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !email || !password) { toast.error('Please fill all fields'); return }
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return }
    setLoading(true)
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })
    if (error) { toast.error(error.message); setLoading(false); return }
    setDone(true)
  }

  if (done) return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
      <div className="w-14 h-14 bg-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <Mail size={24} className="text-green-400" />
      </div>
      <h2 className="text-white text-lg font-bold mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>Check your email</h2>
      <p className="text-white/50 text-sm">We sent a confirmation link to <strong className="text-white/80">{email}</strong>. Click it to activate your account.</p>
      <Link href="/auth/login" className="inline-block mt-5 text-white/60 hover:text-white text-sm underline underline-offset-2">Back to login</Link>
    </div>
  )

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
      <h1 className="text-white text-xl font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>Create account</h1>
      <p className="text-white/40 text-sm mb-6">Start your AI-powered outreach</p>

      <form onSubmit={handleSignup} className="space-y-4">
        {[
          { label: 'Full Name', value: name, setter: setName, type: 'text', icon: User, placeholder: 'John Doe' },
          { label: 'Email', value: email, setter: setEmail, type: 'email', icon: Mail, placeholder: 'you@company.com' },
          { label: 'Password', value: password, setter: setPassword, type: 'password', icon: Lock, placeholder: '8+ characters' },
        ].map(field => (
          <div key={field.label}>
            <label className="text-white/60 text-xs font-semibold block mb-1.5">{field.label}</label>
            <div className="relative">
              <field.icon size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                type={field.type}
                value={field.value}
                onChange={e => field.setter(e.target.value)}
                placeholder={field.placeholder}
                className="w-full bg-white/8 border border-white/15 text-white rounded-xl px-4 py-3 pl-10 text-sm placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/50 focus:border-[var(--brand-blue)]/50 transition-all"
              />
            </div>
          </div>
        ))}

        <button type="submit" disabled={loading}
          className="w-full bg-[var(--brand-blue)] text-white rounded-xl py-3 text-sm font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center justify-center gap-2 mt-2">
          {loading ? <Loader2 size={16} className="animate-spin" /> : null}
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="text-center text-white/40 text-sm mt-5">
        Already have an account?{' '}
        <Link href="/auth/login" className="text-white/70 hover:text-white transition-colors underline underline-offset-2">Sign in</Link>
      </p>
    </div>
  )
}
