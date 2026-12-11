import { useState, type FormEvent } from 'react'
import { ArrowRight, Lock, Mail, Sparkles, User, X } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { authService } from '../edu/services/authService'
import { MascotLogo } from './Illustrations'

export function LoginModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean
  onClose: () => void
  onSuccess: (learnerName: string) => void
}) {
  const [name, setName] = useState('Aarav Sharma')
  const [email, setEmail] = useState('aarav@codyssey.dev')
  const [password, setPassword] = useState('codyssey123')
  const [submitting, setSubmitting] = useState(false)

  const signInWithAccount = async (learnerName: string, learnerEmail: string, learnerPass: string) => {
    setSubmitting(true)
    try {
      const res = await authService.login(learnerEmail, learnerPass)
      onSuccess(res.user.full_name || learnerName)
      return
    } catch {
      try {
        const localPart = learnerEmail.split('@')[0] ?? ''
        const username = localPart.replace(/[^a-zA-Z0-9_]/g, '') || 'demo_learner'
        const res = await authService.register({
          username,
          email: learnerEmail,
          full_name: learnerName,
          password: learnerPass,
        })
        onSuccess(res.user.full_name || learnerName)
        return
      } catch {
        // Graceful fallback if backend is offline or account uses default demo session
        onSuccess(learnerName || 'Demo Learner')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void signInWithAccount(name.trim() || 'Demo Learner', email.trim() || 'aarav@codyssey.dev', password || 'codyssey123')
  }

  const handleDummyQuickSignIn = () => {
    setName('Aarav Sharma')
    setEmail('aarav@codyssey.dev')
    setPassword('codyssey123')
    void signInWithAccount('Aarav Sharma', 'aarav@codyssey.dev', 'codyssey123')
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="nb-card relative w-full max-w-md rounded-3xl bg-[#fffaf4] p-6 sm:p-8 text-[#111]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close login modal"
              className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#111] bg-white hover:bg-[#f7e2d4]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <MascotLogo className="w-10 h-10" />
              <div>
                <div className="font-display text-xl font-black tracking-tight">CODYSSEY</div>
                <div className="text-[10px] font-bold text-[#14532d]">Demo Campus Access</div>
              </div>
            </div>

            <h2 className="font-display mt-5 text-2xl font-bold tracking-tight">
              Sign in to your 3D Campus
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#111]/70">
              Use the pre-filled dummy account or enter any name to jump straight into the dashboard.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#111]/75 mb-1">
                  Learner Name
                </label>
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#111] bg-white px-3 py-2.5">
                  <User className="h-4 w-4 text-[#111]/50 shrink-0" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold outline-none"
                    placeholder="Your name"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#111]/75 mb-1">
                  Email
                </label>
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#111] bg-white px-3 py-2.5">
                  <Mail className="h-4 w-4 text-[#111]/50 shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold outline-none"
                    placeholder="learner@codyssey.dev"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-[#111]/75 mb-1">
                  Password
                </label>
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#111] bg-white px-3 py-2.5">
                  <Lock className="h-4 w-4 text-[#111]/50 shrink-0" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent text-sm font-semibold outline-none"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="nb-btn-coral mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-black cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Signing in…' : 'Login & Open Dashboard'}
                <ArrowRight className="h-4 w-4 stroke-[2.75]" />
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleDummyQuickSignIn}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#111] bg-[#fff1b8] py-2.5 text-xs font-extrabold text-[#111] hover:bg-[#ffe58f] cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                One-Click Dummy Account (Aarav Sharma)
              </button>
            </form>

            <button
              type="button"
              onClick={() => onSuccess(name.trim() || 'Demo Learner')}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-[#111] bg-[#fff0cf] py-2.5 text-xs font-extrabold text-[#111] hover:bg-[#ffc96d] transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#ff5a5f]" />
              1-Click Instant Demo Login
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
