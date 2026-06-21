import axios from 'axios'
import { ApolloSearchParams, ApolloLead, Lead } from '@/types'

const APOLLO_BASE_URL = 'https://api.apollo.io/v1'

export async function searchApolloLeads(params: ApolloSearchParams): Promise<{
  leads: ApolloLead[]
  total: number
  error?: string
}> {
  try {
    const apiKey = process.env.APOLLO_API_KEY
    if (!apiKey) throw new Error('Apollo API key not configured')

    const payload: Record<string, unknown> = {
      api_key: apiKey,
      page: params.page || 1,
      per_page: params.per_page || 25,
      contact_email_status: ['verified', 'guessed'],
    }

    if (params.job_titles?.length) payload.person_titles = params.job_titles
    if (params.industries?.length) payload.organization_industry_tag_values = params.industries
    if (params.locations?.length) payload.person_locations = params.locations
    if (params.keywords?.length) payload.q_keywords = params.keywords.join(' ')

    if (params.company_sizes?.length) {
      const sizeMap: Record<string, string[]> = {
        '1-10': ['1', '1,10'],
        '11-50': ['11,50'],
        '51-200': ['51,200'],
        '201-500': ['201,500'],
        '501-1000': ['501,1000'],
        '1001-5000': ['1001,5000'],
        '5000+': ['5001,10000000'],
      }
      const sizes: string[] = []
      params.company_sizes.forEach(s => { if (sizeMap[s]) sizes.push(...sizeMap[s]) })
      if (sizes.length) payload.organization_num_employees_ranges = sizes
    }

    const response = await axios.post(`${APOLLO_BASE_URL}/mixed_people/search`, payload, {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
      timeout: 30000,
    })

    const data = response.data
    return {
      leads: data.people || [],
      total: data.pagination?.total_entries || 0,
    }
  } catch (error: unknown) {
    const err = error as { response?: { data?: { error?: string; message?: string } }; message?: string }
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Apollo API error'
    return { leads: [], total: 0, error: msg }
  }
}

export function mapApolloLeadToLead(apolloLead: ApolloLead, userId: string): Omit<Lead, 'id' | 'created_at' | 'updated_at'> {
  const org = apolloLead.organization
  const phone = apolloLead.phone_numbers?.[0]?.raw_number

  const employeeCount = org?.estimated_num_employees
  let companySize = ''
  if (employeeCount) {
    if (employeeCount <= 10) companySize = '1-10'
    else if (employeeCount <= 50) companySize = '11-50'
    else if (employeeCount <= 200) companySize = '51-200'
    else if (employeeCount <= 500) companySize = '201-500'
    else if (employeeCount <= 1000) companySize = '501-1000'
    else if (employeeCount <= 5000) companySize = '1001-5000'
    else companySize = '5000+'
  }

  const revenue = org?.annual_revenue
  let revenueStr = ''
  if (revenue) {
    if (revenue < 1000000) revenueStr = '<$1M'
    else if (revenue < 10000000) revenueStr = '$1M-$10M'
    else if (revenue < 50000000) revenueStr = '$10M-$50M'
    else if (revenue < 100000000) revenueStr = '$50M-$100M'
    else revenueStr = '$100M+'
  }

  const location = [org?.city, org?.country].filter(Boolean).join(', ')

  return {
    user_id: userId,
    first_name: apolloLead.first_name || '',
    last_name: apolloLead.last_name || '',
    email: apolloLead.email || '',
    phone: phone || '',
    title: apolloLead.title || '',
    company: org?.name || '',
    company_size: companySize,
    industry: org?.industry || '',
    location: location || '',
    linkedin_url: apolloLead.linkedin_url || '',
    website: org?.website_url || '',
    revenue: revenueStr,
    status: 'new',
    source: 'apollo',
    score: calculateLeadScore(apolloLead),
  }
}

function calculateLeadScore(lead: ApolloLead): number {
  let score = 0
  if (lead.email) score += 30
  if (lead.title) score += 20
  if (lead.organization?.name) score += 15
  if (lead.linkedin_url) score += 10
  if (lead.phone_numbers?.length) score += 10
  if (lead.organization?.estimated_num_employees) score += 10
  if (lead.organization?.industry) score += 5
  return Math.min(score, 100)
}
