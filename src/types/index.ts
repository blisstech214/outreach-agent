export type LeadStatus = 'new' | 'contacted' | 'opened' | 'replied' | 'interested' | 'not_interested' | 'bounced'
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed'
export type EmailStatus = 'pending' | 'sent' | 'opened' | 'replied' | 'bounced' | 'failed'
export type LeadSource = 'apollo' | 'csv' | 'manual'

export interface Lead {
  id: string
  user_id: string
  first_name: string
  last_name: string
  email: string
  phone?: string
  title: string
  company: string
  company_size?: string
  industry?: string
  location?: string
  linkedin_url?: string
  website?: string
  revenue?: string
  status: LeadStatus
  source: LeadSource
  score?: number
  campaign_id?: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface Campaign {
  id: string
  user_id: string
  name: string
  description?: string
  status: CampaignStatus
  goal?: string
  target_title?: string
  target_industry?: string
  target_company_size?: string
  target_location?: string
  email_subject_template?: string
  email_body_template?: string
  leads_count: number
  emails_sent: number
  emails_opened: number
  emails_replied: number
  created_at: string
  updated_at: string
}

export interface Email {
  id: string
  user_id: string
  lead_id: string
  campaign_id?: string
  subject: string
  body: string
  status: EmailStatus
  sent_at?: string
  opened_at?: string
  replied_at?: string
  error_message?: string
  resend_id?: string
  created_at: string
  updated_at: string
  lead?: Lead
}

export interface ApolloSearchParams {
  job_titles?: string[]
  industries?: string[]
  company_sizes?: string[]
  locations?: string[]
  revenue_ranges?: string[]
  keywords?: string[]
  page?: number
  per_page?: number
}

export interface ApolloLead {
  id: string
  first_name: string
  last_name: string
  name: string
  email: string
  phone_numbers?: { raw_number: string }[]
  title: string
  linkedin_url?: string
  organization?: {
    name: string
    website_url?: string
    industry?: string
    estimated_num_employees?: number
    annual_revenue?: number
    primary_phone?: { number: string }
    city?: string
    country?: string
  }
}

export interface DashboardStats {
  total_leads: number
  leads_this_week: number
  emails_sent: number
  emails_opened: number
  emails_replied: number
  open_rate: number
  reply_rate: number
  active_campaigns: number
}

export interface GenerateEmailParams {
  lead: Lead
  campaign?: Campaign
  goal?: string
  tone?: 'professional' | 'friendly' | 'direct'
}
