export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-foreground flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[var(--brand-blue)] flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="white" stroke="white" strokeWidth="1" strokeLinejoin="round"/>
              </svg>
            </div>
            <span className="text-white text-2xl font-bold" style={{ fontFamily: 'Syne, sans-serif' }}>OutreachAI</span>
          </div>
          <p className="text-white/40 text-sm">AI-Powered Cold Outreach Platform</p>
        </div>
        {children}
      </div>
    </div>
  )
}
