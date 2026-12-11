import { Code2, Users, GraduationCap, CheckCircle2 } from 'lucide-react'
import { motion } from 'motion/react'
import { CampusStripCard } from './Illustrations'
import { Reveal, SpotlightCard } from './SmoothMotion'

export function CampusAndWhyLearn() {
  const campusCards = [
    { title: '3D Campus', accent: '#FFE9D2', variant: 'courtyard' as const, rot: -2, y: 8 },
    { title: 'Live Class', accent: '#E8F7EE', variant: 'lecture' as const, rot: -1, y: 2 },
    { title: 'Code Lab', accent: '#E6EEFF', variant: 'codelab' as const, rot: 0, y: 0 },
    { title: 'Hackathon', accent: '#FFF1D6', variant: 'hackathon' as const, rot: 1, y: 2 },
    { title: 'Mentor Lounge', accent: '#F3E8FF', variant: 'lounge' as const, rot: 2, y: 8 },
  ]

  const pillars = [
    {
      badge: 'Available while you learn',
      title: 'Your AI tutor is right there in the campus.',
      body: 'Ask by voice or chat, talk through a coding problem and get help while you practise. Use the AI tutor to keep moving between live classes.',
      dotBg: 'bg-[#ffc96d]',
      icon: '🤖',
    },
    {
      badge: 'Learn with people',
      title: 'Real human mentors lead your live classes.',
      body: 'Meet your cohort in the virtual classroom. Follow a mentor’s explanation, work through examples together and ask for help when you get stuck.',
      dotBg: 'bg-[#bbf7d0]',
      icon: '🧑‍🏫',
    },
    {
      badge: 'Build as a team',
      title: 'Take your skills into projects and hackathons.',
      body: 'Collaborate on team builds, practise shipping under a deadline and leave with project work you can show alongside your completion certificate.',
      dotBg: 'bg-[#e9d8fd]',
      icon: '🚀',
    },
  ]

  return (
    <>
      {/* 4. Value Prop & Curved Campus Gallery (#fff8f0) */}
      <section className="bg-[var(--bg-program)] py-20 px-4 sm:px-6 border-y border-[#30251d]/10 overflow-hidden">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d9ae63] bg-[#fff0cf] px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-[#684d30]">
              ✨ A better way to learn together
            </div>
            <h2 className="font-display mt-4 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              A real campus. A smart tutor. A human in your corner.
            </h2>
          </Reveal>

          {/* 5-Image SmoothUI Interactive Perspective Strip */}
          <div className="perspective-strip relative mt-12">
            <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 sm:w-20 bg-gradient-to-r from-[#fff8f0] to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 sm:w-20 bg-gradient-to-l from-[#fff8f0] to-transparent" />
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 items-center py-4">
              {campusCards.map((c, idx) => (
                <motion.div
                  key={c.title}
                  initial={{ opacity: 0, y: 24, rotate: c.rot }}
                  whileInView={{ opacity: 1, y: c.y, rotate: c.rot }}
                  viewport={{ once: true, amount: 0.2 }}
                  whileHover={{ y: -8, scale: 1.06, rotate: 0, zIndex: 30 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22, delay: idx * 0.05 }}
                  className="relative aspect-[13/9] cursor-pointer"
                >
                  <CampusStripCard title={c.title} accent={c.accent} variant={c.variant} />
                </motion.div>
              ))}
            </div>
          </div>

          <Reveal delay={0.1}>
            <p className="mx-auto mt-10 max-w-2xl text-center text-base sm:text-lg font-medium text-[#111]/75">
              Get help when you need it, learn live with a mentor and put what you know to work with your cohort.
            </p>
          </Reveal>

          {/* 3-Column Feature Row with Top Hairline Divider */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#30251d]/12 pt-10">
            {pillars.map((p, idx) => (
              <Reveal key={p.title} delay={idx * 0.08}>
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-[#111] ${p.dotBg} text-sm`}>
                    {p.icon}
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-[0.12em] text-[#111]/65">
                    {p.badge}
                  </span>
                </div>
                <h3 className="font-display mt-3.5 text-lg font-bold leading-snug text-[#111]">
                  {p.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#111]/70">{p.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Why Learn Here (bg-[var(--bg-peach)]) */}
      <section className="bg-[var(--bg-peach)] py-20 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Reveal className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-black uppercase tracking-[0.17em] text-[#ff5a5f]">
              WHY LEARN HERE
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#111]">
              More than a course platform. A place to grow together.
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#111]/70">
              The lessons are one part of it. Get relevant skills, people to learn with and practical work that shows what you can do.
            </p>
          </Reveal>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-7">
            {/* Card 1: Skills teams use today */}
            <Reveal delay={0}>
              <SpotlightCard className="nb-card h-full rounded-3xl bg-white p-6">
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="rounded-2xl border-2 border-[#111] bg-[#181824] p-4 text-white">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-[#ff675f]" />
                          <span className="h-2.5 w-2.5 rounded-full bg-[#ffc96d]" />
                          <span className="h-2.5 w-2.5 rounded-full bg-[#4ade80]" />
                          <span className="ml-2 font-mono text-[11px] text-white/75">App.jsx</span>
                        </div>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-[#7ce0b8]">
                          MERN · DSA
                        </span>
                      </div>
                      <div className="mt-3 space-y-1.5 font-mono text-[11px] leading-relaxed">
                        <div>
                          <span className="text-[#ff7a70]">export async function</span>{' '}
                          <span className="text-[#ffc96d]">shipFeature</span>() {'{'}
                        </div>
                        <div className="pl-3 text-[#93c5fd]">const api = await fetch('/api/sprint')</div>
                        <div className="pl-3 text-[#a7f3d0]">return reviewPR(api.data)</div>
                        <div>{'}'}</div>
                      </div>
                    </div>

                    <div className="mt-6 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#111] bg-[#ffc96d]">
                      <Code2 className="h-5 w-5 text-[#111]" />
                    </div>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#111]">
                      Skills teams use today
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#111]/70">
                      Learn full-stack development, DSA, GenAI and system design through practical work, not theory alone.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Card 2: A community, not a content library */}
            <Reveal delay={0.08}>
              <SpotlightCard
                className="nb-card h-full rounded-3xl bg-white p-6"
                spotlightColor="rgba(158, 229, 184, 0.28)"
              >
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="rounded-2xl border-2 border-[#111] bg-[#dcfce7] p-4">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full border border-[#111] bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-[#111]">
                          Live build
                        </span>
                        <span className="rounded-full bg-[#14532d]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#14532d]">
                          • 3 online · hackathon team
                        </span>
                      </div>
                      <div className="relative mt-5 flex items-center justify-around py-2">
                        <div className="pointer-events-none absolute inset-x-8 top-1/2 border-t-2 border-dashed border-[#14532d]/40" />
                        {[
                          { init: 'AR', name: 'Aarav', bg: 'bg-[#ffc96d]' },
                          { init: 'JI', name: 'Jiya', bg: 'bg-[#ff7a70]' },
                          { init: 'SK', name: 'Sara', bg: 'bg-[#a5b4fc]' },
                        ].map((m) => (
                          <div key={m.init} className="relative z-10 flex flex-col items-center">
                            <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#111] ${m.bg} text-xs font-black text-[#111]`}>
                              {m.init}
                            </div>
                            <span className="mt-1 text-[10px] font-bold text-[#14532d]">{m.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#111] bg-[#bbf7d0]">
                      <Users className="h-5 w-5 text-[#111]" />
                    </div>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#111]">
                      A community, not a content library
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#111]/70">
                      Meet your cohort in the 3D campus, learn alongside peers and take on projects and hackathons together.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>

            {/* Card 3: Proof you can show */}
            <Reveal delay={0.16}>
              <SpotlightCard
                className="nb-card h-full rounded-3xl bg-white p-6"
                spotlightColor="rgba(203, 178, 250, 0.28)"
              >
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="rounded-2xl border-2 border-[#111] bg-[#ede9fe] p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#111]">Capstone shipped</span>
                        <CheckCircle2 className="h-5 w-5 text-[#16a34a]" />
                      </div>
                      <div className="mt-3 h-3 w-full overflow-hidden rounded-full border border-[#111] bg-white">
                        <div className="h-full w-full bg-[#4ade80]" />
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <span className="rounded-full border border-[#111] bg-white px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                          REVIEWED
                        </span>
                        <span className="rounded-full border border-[#111] bg-[#ffc96d] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                          CERTIFICATE READY
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#111] bg-[#dbeafe]">
                      <GraduationCap className="h-5 w-5 text-[#111]" />
                    </div>
                    <h3 className="font-display mt-4 text-xl font-bold text-[#111]">
                      Proof you can show
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#111]/70">
                      Build team projects, get mentor feedback and earn a completion certificate when you finish the work.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  )
}
