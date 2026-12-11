import { useState } from 'react'
import { navigateCampusUrl } from '../edu/campusRouter'
import { Navbar } from './Navbar'
import { HeroAndAtAGlance } from './HeroAndAtAGlance'
import { CampusAndWhyLearn } from './CampusAndWhyLearn'
import { TrackAndJourney } from './TrackAndJourney'
import { RewardsAndMethod } from './RewardsAndMethod'
import { PricingFaqFooter } from './PricingFaqFooter'
import { LoginModal } from './LoginModal'
import DoodleCrewFooter from './ui/doodle-crew-footer-sunny'
import './landing.css'

export default function LandingPage() {
  const [loginOpen, setLoginOpen] = useState(false)

  const openDashboard = () => {
    navigateCampusUrl('/dashboard')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const openCampus = () => {
    navigateCampusUrl('/campus')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLoginSuccess = (name: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('codyssey_demo_user', name)
    }
    setLoginOpen(false)
    openDashboard()
  }

  return (
    <div className="landing-root min-h-screen bg-[var(--bg-peach)] text-[#171717]">
      <Navbar onOpenDashboard={openDashboard} onOpenLogin={() => setLoginOpen(true)} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} onSuccess={handleLoginSuccess} />
      <main>
        <HeroAndAtAGlance />
        <CampusAndWhyLearn />
        <TrackAndJourney />
        <RewardsAndMethod />
        <PricingFaqFooter />
      </main>
      <DoodleCrewFooter
        className="border-t-2 border-[#111]"
        palette={{
          background: '#fff1b8',
          ink: '#111111',
          accent: '#ff5a5f',
        }}
        fontFamily='"Space Grotesk", "Inter", system-ui, sans-serif'
        serifFamily='"Inter", system-ui, sans-serif'
        wordmark="CODYSSEY"
        brand="CODYSSEY"
        blurb="Learn software engineering in a 3D campus. Live mentor classes, Astra AI Mentor, and cohort sprints."
        tagline="Explore. Learn. Build. Master."
        actions={[
          { label: 'Explore SDE Track', href: '#sde-track', icon: 'bolt', variant: 'outline' },
          { label: 'Enter 3D Campus', icon: 'plane', variant: 'solid', onClick: openCampus },
        ]}
        crew={[
          { kind: 'yeti', letter: 0, seat: 'front', offset: -0.32, name: 'Astra', says: 'Talk to me on Knowledge Plaza!' },
          { kind: 'bird', letter: 1, seat: 'top', offset: 0.02, name: 'Pip', says: 'Live class starts soon!' },
          { kind: 'mushroom', letter: 2, seat: 'front', offset: 0.12, scale: 0.95, name: 'Morel', says: 'MERN + DSA + GenAI!' },
          { kind: 'kid', letter: 4, seat: 'top', offset: -0.05, name: 'Juno', says: 'Code Battle in 5 mins!' },
          { kind: 'ghost', letter: 6, seat: 'behind', offset: 0, name: 'Boo', says: 'Always review your PRs!' },
          { kind: 'cat', letter: 7, seat: 'front', offset: 0.42, flip: true, name: 'Patch', says: 'Shipped my sprint today!' },
        ]}
        doodles={['sparkle', 'bolt', 'plane', 'star', 'flame', 'heart']}
        doodleCount={12}
        columns={[
          {
            title: 'SDE Track',
            links: [
              { label: 'Full-Stack MERN', href: '#sde-track' },
              { label: 'Java DSA', href: '#sde-track' },
              { label: 'Python GenAI', href: '#sde-track' },
              { label: 'System Design', href: '#sde-track' },
            ],
          },
          {
            title: '3D Campus',
            links: [
              { label: 'Launch 3D World', href: '/campus' },
              { label: 'Virtual Labs', href: '#how-it-works' },
              { label: 'Reverse Classroom', href: '#how-it-works' },
              { label: 'Code Battle', href: '#how-it-works' },
            ],
          },
          {
            title: 'Guides',
            links: [
              { label: 'MERN Roadmap', href: '#sde-track' },
              { label: 'Java DSA Roadmap', href: '#sde-track' },
              { label: 'RAG in Python', href: '#sde-track' },
              { label: 'Interview Prep', href: '#sde-track' },
            ],
          },
          {
            title: 'Connect',
            links: [
              { label: 'WhatsApp', href: 'https://wa.me/919035581380' },
              { label: 'Instagram', href: 'https://instagram.com' },
              { label: 'replymybugs@gmail.com', href: 'mailto:replymybugs@gmail.com' },
            ],
          },
        ]}
        copyright="© 2026 CODYSSEY. Explore. Learn. Build. Master."
        legal={[
          { label: 'Terms & Conditions', href: '#contact' },
          { label: 'Contact', href: '#contact' },
        ]}
        socials={[
          { label: 'WhatsApp', href: 'https://wa.me/919035581380' },
          { label: 'Instagram', href: 'https://instagram.com' },
        ]}
      />
    </div>
  )
}
