'use client'

import { useEffect, useState } from 'react'
import { Users, Mail, TrendingUp, MessageSquare, Zap, ArrowUpRight, BarChart3, Target } from 'lucide-react'
import Link from 'next/link'
import { DashboardStats } from '@/types'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const statCards = stats ? [
    {
      label: 'Total Leads', value: stats.total_leads.toLocaleString(),
      sub: `+${stats.leads_this_week} this week`, icon: Users, color: 'blue',
      href: '/leads'
    },
    {
      label: 'Emails Sent', value: stats.emails_sent.toLocaleString(),
      sub: 'Total outreach', icon: Mail, color: 'violet',
      href: '/outbox'
    },
    {
      label: 'Open Rate', value: `${stats.open_rate}%`,
      sub: `${stats.emails_opened} opened`, icon: BarChart3, color: 'amber',
      href: '/outbox'
    },
    {
      label: 'Reply Rate', value: `${stats.reply_rate}%`,
      sub: `${stats.emails_replied} replies`, icon: MessageSquare, color: 'green',
      href: '/outbox'
    },
  ] : []

  const colorMap = {
    blue: { bg: 'bg-blue-50', icon: 'text-blue-600', border: 'border-blue-100' },
    violet: { bg: 'bg-violet-50', icon: 'text-violet-600', border: 'border-violet-100' },
    amber: { bg: 'bg-amber-50', icon: 'text-amber-600', border: 'border-amber-100' },
    green: { bg: 'bg-green-50', icon: 'text-green-600', border: 'border-green-100' },
  }

  return (
    <div className="animate-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Your outreach performance at a glance</p>
        </div>
        <div className="flex gap-3">
          <Link href="/lead-finder" className="btn-primary">
            <Zap size={16} />
            Find Leads
          </Link>
          <Link href="/campaigns" className="btn-secondary">
            <Target size={16} />
            New Campaign
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="stat-card animate-pulse">
              <div className="h-4 bg-muted rounded w-24 mb-4" />
              <div className="h-8 bg-muted rounded w-16 mb-2" />
              <div className="h-3 bg-muted rounded w-20" />
            </div>
          ))
        ) : (
          statCards.map((card, i) => {
            const colors = colorMap[card.color as keyof typeof colorMap]
            const Icon = card.icon
            return (
              <Link href={card.href} key={i}
                className={`stat-card animate-slide-up stagger-${i + 1} group cursor-pointer`}>
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl ${colors.bg} ${colors.border} border flex items-center justify-center`}>
                    <Icon size={18} className={colors.icon} />
                  </div>
                  <ArrowUpRight size={16} className="text-muted-foreground/0 group-hover:text-muted-foreground transition-colors" />
                </div>
                <div className="text-2xl font-bold text-foreground mb-1" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {card.value}
                </div>
                <div className="text-sm font-medium text-foreground/70">{card.label}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{card.sub}</div>
              </Link>
            )
          })
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Getting started / Quick actions */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-base font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Quick Actions</h2>
          <div className="space-y-3">
            {[
              { title: 'Find new leads with AI', desc: 'Search Apollo.io by job title, industry & location', href: '/lead-finder', icon: Zap, color: 'bg-blue-600' },
              { title: 'Create a campaign', desc: 'Set up targeting, AI email templates & goals', href: '/campaigns/new', icon: Target, color: 'bg-violet-600' },
              { title: 'View sent emails', desc: 'Track opens, replies and email performance', href: '/outbox', icon: Mail, color: 'bg-green-600' },
            ].map((action, i) => (
              <Link key={i} href={action.href}
                className="flex items-center gap-4 p-4 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors group">
                <div className={`w-10 h-10 ${action.color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                  <action.icon size={18} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-foreground">{action.title}</div>
                  <div className="text-xs text-muted-foreground">{action.desc}</div>
                </div>
                <ArrowUpRight size={16} className="text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        {/* Campaign Stats */}
        <div className="card p-6">
          <h2 className="text-base font-bold mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>Active Campaigns</h2>
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="h-16 bg-muted rounded-xl animate-pulse" />)}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <div className="w-12 h-12 bg-muted rounded-2xl flex items-center justify-center mb-3">
                <TrendingUp size={20} className="text-muted-foreground" />
              </div>
              <div className="text-sm font-medium text-foreground">{stats?.active_campaigns || 0} active campaigns</div>
              <Link href="/campaigns" className="text-xs text-primary mt-1 hover:underline">
                Manage campaigns →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
