import { useState } from 'react'
import { Home, HelpCircle, Mail, ArrowUpRight, Menu, X } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { MascotLogo } from './Illustrations'

export function Navbar({
  onOpenDashboard,
  onOpenLogin,
}: {
  onOpenDashboard: () => void
  onOpenLogin: () => void
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [active, setActive] = useState<'home' | 'how-it-works' | 'contact'>('home')

  const navItems = [
    { id: 'home' as const, label: 'Home', href: '#', Icon: Home },
    { id: 'how-it-works' as const, label: 'How It Works', href: '#how-it-works', Icon: HelpCircle },
    { id: 'contact' as const, label: 'Contact', href: '#contact', Icon: Mail },
  ]

  return (
    <header className="sticky top-0 z-40 w-full px-4 sm:px-6 pt-3 pb-2">
      <div className="mx-auto flex h-[64px] max-w-6xl items-center justify-between rounded-2xl border-2 border-[#30251d] bg-[#fffaf4]/95 px-3.5 sm:px-4 shadow-[0_3px_0_#30251d] backdrop-blur-md">
        {/* Left: Brand Logo */}
        <a
          href="#"
          onClick={() => setActive('home')}
          className="flex items-center gap-2.5 group"
          aria-label="CODYSSEY home"
        >
          <MascotLogo className="w-10 h-10" />
          <div className="leading-none">
            <div className="font-display text-lg font-black tracking-tight text-[#111]">
              CODYSSEY
            </div>
            <div className="mt-0.5 text-[9.5px] font-bold tracking-[0.04em] text-[#14532d]">
              Explore. Learn. Build. Master.
            </div>
          </div>
        </a>

        {/* Center: SmoothUI Animated Pill Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-1 rounded-xl border-[1.5px] border-[#ddc7b5] bg-[#f1dfcf] p-1"
        >
          {navItems.map(({ id, label, href, Icon }) => {
            const isActive = active === id
            return (
              <a
                key={id}
                href={href}
                onClick={() => setActive(id)}
                className={`relative flex items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                  isActive ? 'text-[#111]' : 'text-[#30251d]/75 hover:text-[#111]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navActivePill"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                    className="absolute inset-0 rounded-[10px] border-[1.5px] border-[#30251d] bg-[#fff8e8] shadow-[0_2px_0_#30251d]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{label}</span>
              </a>
            )
          })}
        </nav>

        {/* Right: Dashboard CTA + Mobile Toggle */}
        {/* Right: Dashboard CTA + Mobile Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex items-center rounded-[11px] border-[1.5px] border-[#30251d] bg-white px-3 py-2 text-xs font-extrabold text-[#111] shadow-[0_2px_0_#30251d] hover:bg-[#fff8e8] transition-colors cursor-pointer"
          >
            Login
          </button>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ y: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
            onClick={onOpenDashboard}
            className="inline-flex items-center gap-1 rounded-[11px] border-[1.5px] border-[#30251d] bg-[#ffc96d] px-3.5 py-2 text-xs font-extrabold text-[#111] shadow-[0_2px_0_#30251d] hover:bg-[#ffd485] cursor-pointer"
          >
            Dashboard
            <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex md:hidden items-center justify-center rounded-xl border-[1.5px] border-[#30251d] bg-[#fff8e8] p-2 text-[#111]"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* SmoothUI Mobile Dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="mx-auto mt-2 max-w-6xl rounded-2xl border-2 border-[#30251d] bg-[#fffaf4] p-3 shadow-[0_4px_0_#30251d] md:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {navItems.map(({ id, label, href, Icon }) => (
                <a
                  key={id}
                  href={href}
                  onClick={() => {
                    setActive(id)
                    setMobileOpen(false)
                  }}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                    active === id ? 'bg-[#f1dfcf] text-[#111]' : 'text-[#111]/80 hover:bg-[#f1dfcf]/60'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
