'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Loader2, Mail, Lock } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { toast.error('Please fill all fields'); return }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { toast.error(error.message); setLoading(false); return }
    toast.success('Welcome back!')
    router.push('/dashboard')
    router.refresh()
  }

  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
      <h1 className="text-white text-xl font-bold mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>Sign in</h1>
      <p className="text-white/40 text-sm mb-6">Enter your credentials to continue</p>

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="text-white/60 text-xs font-semibold block mb-1.5">Email</label>
          <div className="relative">
            <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full bg-white/8 border border-white/15 text-white rounded-xl px-4 py-3 pl-10 text-sm placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/50 focus:border-[var(--brand-blue)]/50 transition-all"
            />
          </div>
        </div>

        <div>
          <label className="text-white/60 text-xs font-semibold block mb-1.5">Password</label>
          <div className="relative">
            <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-white/8 border border-white/15 text-white rounded-xl px-4 py-3 pl-10 text-sm placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-[var(--brand-blue)]/50 focus:border-[var(--brand-blue)]/50 transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[var(--brand-blue)] text-white rounded-xl py-3 text-sm font-semibold hover:opacity-90 active:scale-95 transition-all flex items-center justify-center gap-2 mt-2"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : null}
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="text-center text-white/40 text-sm mt-5">
        No account?{' '}
        <Link href="/auth/signup" className="text-white/70 hover:text-white transition-colors underline underline-offset-2">
          Create one
        </Link>
      </p>
    </div>
  )
}
