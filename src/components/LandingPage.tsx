'use client'

import React, { useEffect, useState } from 'react'
import { motion, useScroll, useTransform, useMotionValueEvent } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Boxes,
  Brain,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Command,
  Copy,
  Database,
  Edit2,
  Globe,
  GraduationCap,
  History,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Lightbulb,
  List,
  Lock,
  Map,
  Menu,
  MessagesSquare,
  Mic,
  Monitor,
  Moon,
  Network,
  PanelLeft,
  PenLine,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Sparkles,
  Star,
  Sun,
  Terminal,
  UserRound,
  Zap,
} from 'lucide-react'
import { Button, Logo } from '@/components/ui'
import { AI_MODELS } from '@/config/models'

interface LandingPageProps {
  onEnter: () => void
  onTryDemo: () => void
  mouseX?: unknown
  mouseY?: unknown
}

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Workspace', href: '#workspace' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Privacy', href: '#privacy' },
  { label: 'FAQ', href: '#faq' },
]

const MODEL_BLURBS: Record<string, string> = {
  auto: 'Reads each prompt and picks the fastest or smartest route automatically.',
  'openai/gpt-oss-120b': 'Fast, responsive answers for everyday work and quick questions.',
  'gemini-2.5-flash': 'Vision-capable model for images, charts, and multimodal tasks.',
  'gpt-4o-mini': 'Reliable OpenAI model for writing, reasoning, and fallback answers.',
}

const CAPABILITIES = [
  { icon: Search, label: 'Live web search' },
  { icon: Terminal, label: 'Python sandbox' },
  { icon: Calculator, label: 'Interactive calculator' },
  { icon: Layers, label: 'Diagrams & math' },
  { icon: ImageIcon, label: 'Image understanding' },
  { icon: Mic, label: 'Voice input' },
  { icon: Brain, label: 'Long-term memory' },
  { icon: Share2, label: 'Shareable chats' },
  { icon: KeyRound, label: 'Encrypted BYOK' },
]

const TOOL_TABS = [
  {
    id: 'python',
    icon: Terminal,
    label: 'Python Sandbox',
    heading: 'Real code, real output',
    description:
      'Ask for a simulation, a calculation, or a data transformation and Frow writes Python that runs in a background worker — right in your browser.',
    bullets: ['Runs in an isolated Web Worker', 'No server setup or local install', 'Great for math, data, and simulations'],
    accent: 'from-emerald-500/20 to-transparent',
    ring: 'text-emerald-400',
  },
  {
    id: 'search',
    icon: Globe,
    label: 'Web Search',
    heading: 'Today’s answers, not last year’s',
    description:
      'When a question depends on current facts, Frow calls a structured web search tool first, reads the results, and then streams a grounded answer.',
    bullets: ['Structured tool calls, not guesswork', 'Fresh results for news and live facts', 'Falls back gracefully if search fails'],
    accent: 'from-blue-500/20 to-transparent',
    ring: 'text-blue-400',
  },
  {
    id: 'visual',
    icon: Layers,
    label: 'Visual Answers',
    heading: 'Math and diagrams you can read',
    description:
      'Frow renders equations with KaTeX, turns calculations into interactive calculator blocks, and draws Mermaid diagrams as clean visuals.',
    bullets: ['Interactive calculator blocks', 'Mermaid flowcharts and diagrams', 'Clean math typography with KaTeX'],
    accent: 'from-purple-500/20 to-transparent',
    ring: 'text-purple-400',
  },
  {
    id: 'memory',
    icon: Brain,
    label: 'Memory & Context',
    heading: 'Context that follows you',
    description:
      'Frow saves long-term facts about how you work and what you are building, then brings them into new chats when they matter — never noise.',
    bullets: ['Persistent memory across chats', 'Clickable memory view with summary', 'You stay in control with a simple toggle'],
    accent: 'from-fuchsia-500/20 to-transparent',
    ring: 'text-fuchsia-400',
  },
]

const STEPS = [
  {
    icon: MessagesSquare,
    number: '01',
    title: 'Ask anything',
    desc: 'Type, paste, speak, or attach a document or image. Plain language is all it takes to get started.',
  },
  {
    icon: Sparkles,
    number: '02',
    title: 'Frow picks the tools',
    desc: 'The router chooses the right model while tools like search, Python, and the calculator run automatically when needed.',
  },
  {
    icon: History,
    number: '03',
    title: 'Keep the thread',
    desc: 'Answers stream in as they are written. Your history stays organized, shareable, and easy to revisit.',
  },
]

const USE_CASES = [
  {
    icon: GraduationCap,
    title: 'Study & research',
    desc: 'Break down hard topics, search for current sources, and turn dense material into clear explanations.',
    tags: ['Explanations', 'Web search', 'Documents'],
    accent: 'text-blue-400',
  },
  {
    icon: Code2,
    title: 'Code & data',
    desc: 'Prototype logic, run quick simulations, and verify numbers without switching to another tab.',
    tags: ['Python', 'Math', 'Debugging'],
    accent: 'text-emerald-400',
  },
  {
    icon: PenLine,
    title: 'Writing & planning',
    desc: 'Draft, edit, and organize ideas in a workspace that remembers your tone and preferences over time.',
    tags: ['Drafts', 'Memory', 'Outlines'],
    accent: 'text-purple-400',
  },
  {
    icon: Lightbulb,
    title: 'Everyday questions',
    desc: 'Get fast, grounded answers for quick decisions, comparisons, and anything else you are curious about.',
    tags: ['Fast answers', 'Comparisons', 'Voice'],
    accent: 'text-amber-400',
  },
]

const PRIVACY_POINTS = [
  {
    icon: Lock,
    title: 'Encrypted key vault',
    desc: 'Bring your own Groq, Gemini, or OpenAI keys. They are encrypted with AES-256-GCM and stored behind a server-only service role.',
  },
  {
    icon: Share2,
    title: 'Private until you share',
    desc: 'Conversations are yours by default. Only a chat you explicitly share becomes a public link.',
  },
  {
    icon: Database,
    title: 'You control your history',
    desc: 'Delete individual chats or remove your account whenever you want. Long-term memory is reviewable and editable.',
  },
]

const FAQS = [
  {
    q: 'Is Frow free to use?',
    a: 'Yes. Frow is free and open source under the MIT license. You can start using the built-in models right away, or bring your own provider keys from Settings.',
  },
  {
    q: 'Do I need my own API keys?',
    a: 'No. Built-in models work out of the box. If you prefer to use your own Groq, Gemini, or OpenAI key, add it in Settings — it is encrypted in a server-side vault and never sent back to the browser.',
  },
  {
    q: 'What can Frow do beyond text answers?',
    a: 'Frow can search the live web, run Python in an in-browser sandbox, evaluate math with an interactive calculator, understand images, render Mermaid diagrams and KaTeX math, and remember long-term facts about your work.',
  },
  {
    q: 'Does Frow remember things between chats?',
    a: 'Yes. Frow keeps a long-term memory of useful facts and preferences, and brings them into a conversation only when they are relevant. You can open the memory view to review, edit, or turn it off.',
  },
  {
    q: 'Is my data private?',
    a: 'Chats are private by default and only become public if you create a share link. Provider keys are encrypted at rest, and you can delete your chats or account at any time.',
  },
  {
    q: 'Does it work on phones and tablets?',
    a: 'Yes. The interface is responsive across desktop and mobile browsers. Voice input works wherever the browser supports the Web Speech API, such as Chrome.',
  },
]

const PREVIEW_THREADS = [
  { title: 'Lunar Base Infrastructure', active: true },
  { title: 'Explain transformers simply' },
  { title: 'Optimize a slow SQL query' },
  { title: 'Kyoto in April: 5-day plan' },
]

const PREVIEW_MEMORIES = [
  'Lunar energy research',
  'Prefers concise answers',
  'Next.js + Supabase',
  'Orbital mechanics',
]

const PREVIEW_FLOW = [
  { n: 1, label: 'Plan a solar-powered lunar base...', active: true },
  { n: 2, label: 'Size the 14-day night battery' },
  { n: 3, label: 'Run the load calculation in Python' },
  { n: 4, label: 'Compare fuel cells vs. Li-ion' },
]

function ChatPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.1, duration: 0.9, type: 'spring', damping: 26 }}
      className="relative mx-auto mt-16 md:mt-24 w-full max-w-6xl px-1"
    >
      <div className="absolute -inset-x-10 -top-10 bottom-0 bg-purple-500/10 blur-[100px] rounded-full pointer-events-none" />
      <div className="relative rounded-[32px] bg-linear-to-b from-white/15 via-white/5 to-transparent p-px shadow-[0_30px_120px_-30px_rgba(168,85,247,0.45)]">
        <div className="rounded-[31px] bg-[#0b0b0f]/95 backdrop-blur-2xl overflow-hidden border border-white/5 text-left">
          <div className="grid grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)] lg:grid-cols-[190px_minmax(0,1fr)_190px]">

            {/* Left navigation */}
            <aside className="hidden md:flex flex-col border-r border-white/8 bg-white/[0.015]">
              <div className="flex items-center justify-between px-4 pt-5 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-[10px] bg-purple-500 flex items-center justify-center shadow-lg shadow-purple-500/25">
                    <Globe className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-[15px] font-bold tracking-tight text-white">Frow</span>
                </div>
                <PanelLeft className="w-4 h-4 text-white/20" />
              </div>

              <div className="px-4 space-y-2.5">
                <div className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-white text-black text-[12px] font-bold tracking-tight shadow-lg shadow-black/30">
                  <Plus className="w-3.5 h-3.5" />
                  New Session
                </div>
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/8">
                  <Search className="w-3.5 h-3.5 text-white/25" />
                  <span className="text-[11px] font-medium text-white/30">Search thoughts...</span>
                </div>
              </div>

              <div className="flex-1 px-3 py-4 space-y-1.5">
                {PREVIEW_THREADS.map((thread) => (
                  <div
                    key={thread.title}
                    className={`relative flex items-center gap-2 px-3 py-2.5 rounded-xl text-[11.5px] font-semibold overflow-hidden ${
                      thread.active
                        ? 'bg-purple-500/10 text-purple-200 border border-purple-500/15'
                        : 'text-white/40 border border-transparent'
                    }`}
                  >
                    {thread.active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-purple-400" />
                    )}
                    <MessagesSquare className={`w-3.5 h-3.5 shrink-0 ${thread.active ? 'text-purple-300' : 'text-white/25'}`} />
                    <span className="truncate">{thread.title}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between px-3 pt-3 mt-2 border-t border-white/5 text-[10px] font-bold uppercase tracking-widest text-white/25">
                  <span>Archived (2)</span>
                  <ChevronDown className="w-3 h-3" />
                </div>
              </div>

              <div className="p-3 border-t border-white/8 space-y-2">
                <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/8">
                  <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center text-white shrink-0">
                    <UserRound className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[8px] font-bold uppercase tracking-widest text-white/30">Account</div>
                    <div className="text-[10.5px] font-semibold text-white/70 truncate">guest@frow.ai</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold text-white/45">
                  <Command className="w-3.5 h-3.5 text-purple-400" />
                  Saved Prompts
                  <span className="ml-auto text-[8px] font-mono text-white/25">⌘K</span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div className="flex items-center gap-1.5 px-2 py-2 rounded-lg bg-white/[0.02] border border-white/5 text-[10px] font-semibold text-white/45">
                    <Bookmark className="w-3.5 h-3.5 text-purple-400" />
                    Saved
                  </div>
                  <div className="flex items-center gap-1.5 px-2 py-2 rounded-lg bg-white/[0.02] border border-white/5 text-[10px] font-semibold text-white/45">
                    <Settings className="w-3.5 h-3.5 text-purple-400" />
                    Settings
                  </div>
                </div>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/5">
                  <div className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[8px] font-bold uppercase tracking-wider text-white/30">
                    <Sun className="w-2.5 h-2.5" />Light
                  </div>
                  <div className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[8px] font-bold uppercase tracking-wider text-white/30">
                    <Moon className="w-2.5 h-2.5" />Dark
                  </div>
                  <div className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-white text-black text-[8px] font-bold uppercase tracking-wider shadow-sm">
                    <Monitor className="w-2.5 h-2.5" />Auto
                  </div>
                </div>
              </div>
            </aside>

            {/* Main chat workspace */}
            <div className="relative flex flex-col min-w-0 bg-black/20">
              <div className="flex items-center justify-between px-5 pt-5">
                <Menu className="w-5 h-5 text-white/40" />
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-black text-[10.5px] font-bold shadow-lg shadow-black/30">
                    <Share2 className="w-3 h-3" />
                    Share Chat
                  </div>
                  <div className="w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center shadow-lg shadow-purple-500/25">
                    <History className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              <div className="flex-1 px-4 sm:px-6 py-5 space-y-3.5">
                {/* User message */}
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/8 flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4 rotate-45 text-white/35" />
                  </div>
                  <div className="flex-1 min-w-0 rounded-xl bg-white/[0.03] border border-white/8 p-4 shadow-xl">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[11px] font-semibold text-white/35">You</span>
                      <div className="flex items-center gap-2 text-white/20">
                        <Edit2 className="w-3 h-3" />
                        <Copy className="w-3 h-3" />
                        <Camera className="w-3 h-3" />
                      </div>
                    </div>
                    <p className="text-[12.5px] text-white/80 leading-relaxed">
                      Plan a solar-powered lunar base. How much battery capacity do I need to survive the 14-day night?
                    </p>
                  </div>
                </div>

                {/* Assistant message */}
                <div className="flex gap-3">
                  <div
                    role="img"
                    aria-label="Frow"
                    className="w-8 h-8 rounded-xl border border-white/10 bg-white/[0.04] bg-contain bg-center bg-no-repeat shrink-0"
                    style={{ backgroundImage: "url('/Frow.svg')" }}
                  />
                  <div className="flex-1 min-w-0 rounded-xl bg-white/[0.03] border border-purple-500/15 ring-1 ring-purple-500/10 p-4 shadow-xl">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[11px] font-semibold text-white/35">Assistant</span>
                      <div className="flex items-center gap-2 text-white/20">
                        <Copy className="w-3 h-3" />
                        <Camera className="w-3 h-3" />
                        <RefreshCw className="w-3 h-3" />
                      </div>
                    </div>

                    <p className="text-[12.5px] text-white/80 leading-relaxed">
                      Let’s model the load first, then size the battery for the full lunar night.
                      <span className="inline-block w-1.5 h-3.5 ml-1 align-middle bg-purple-400 animate-pulse rounded-sm" />
                    </p>

                    {/* Python source */}
                    <div className="my-3 rounded-xl overflow-hidden border border-white/10 bg-[#09090b]">
                      <div className="flex items-center justify-between px-3 py-2 bg-white/[0.04] border-b border-white/5">
                        <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Python Source</span>
                        <span className="flex items-center gap-1.5 text-white/30">
                          <Copy className="w-2.5 h-2.5" />
                          <span className="text-[8px] font-black uppercase tracking-widest">Copy</span>
                        </span>
                      </div>
                      <pre className="p-3 text-[10.5px] leading-relaxed text-white/60 font-mono overflow-x-auto custom-scrollbar">
                        <code>{`load_kw = 18
night_hours = 14 * 24
usable_depth = 0.85
battery_kwh = load_kw * night_hours / usable_depth`}</code>
                      </pre>
                    </div>

                    {/* Python sandbox */}
                    <div className="rounded-xl border border-white/8 bg-white/[0.02] overflow-hidden">
                      <div className="flex items-center justify-between px-3 py-2 bg-white/[0.03] border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Python 3.11 Sandbox</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white text-black text-[8px] font-black uppercase tracking-wider">Execute Code</span>
                      </div>
                      <div className="p-3">
                        <div className="flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest text-purple-300 mb-1.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Console Output
                        </div>
                        <pre className="text-[10.5px] leading-relaxed font-mono text-emerald-300/90 whitespace-pre-wrap">
                          {`Required battery: 594.7 kWh\nNight duration: 336 h · Usable DoD: 85%`}
                        </pre>
                      </div>
                    </div>

                    <p className="mt-3 text-[12px] text-white/60 leading-relaxed">
                      A <span className="font-bold text-white/85">~600 kWh</span> battery bank covers the 14-day night with 85% usable depth of discharge.
                    </p>
                  </div>
                </div>
              </div>

              {/* Conversation minimap */}
              <div className="hidden lg:flex absolute right-2 top-1/2 -translate-y-1/2 flex-col items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
                <span className="w-2 h-2 rounded-full bg-white/15" />
                <span className="w-2 h-2 rounded-full bg-white/15" />
              </div>

              {/* Composer */}
              <div className="px-4 sm:px-6 pb-4 pt-2">
                <div className="flex items-center gap-2 rounded-2xl bg-white/[0.025] border border-white/10 px-3 py-2.5 shadow-xl">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white/45 shrink-0">
                    <Plus className="w-4 h-4" />
                  </div>
                  <span className="flex-1 text-[12px] font-medium text-white/30 truncate">
                    Ask anything, run Python, or draw a diagram...
                  </span>
                  <div className="w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-purple-500/25">
                    <Mic className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 w-fit px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/10">
                  <div className="w-5 h-5 rounded-full bg-purple-500/15 flex items-center justify-center">
                    <Sparkles className="w-3 h-3 text-purple-400" />
                  </div>
                  <span className="text-[10.5px] font-bold text-white/75 tracking-tight">Auto (Smart Routing)</span>
                  <ChevronDown className="w-3.5 h-3.5 text-white/30" />
                </div>

                <div className="mt-3 hidden sm:flex items-center justify-between px-1 text-[8px] font-bold uppercase tracking-[0.25em] text-white/20">
                  <span>Auto · Optimized Inference</span>
                  <span>⌘ + Enter to dispatch</span>
                </div>
              </div>
            </div>

            {/* Right session sidebar */}
            <aside className="hidden lg:flex flex-col border-l border-white/8 bg-white/[0.015]">
              <div className="p-4 border-b border-white/8">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/20 shrink-0">
                    <UserRound className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold text-white truncate">guest</div>
                    <div className="text-[10px] font-medium text-white/35">Workspace guest</div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-purple-300">Memory Store</span>
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/12 text-purple-300 text-[8px] font-bold">4 Facts</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {PREVIEW_MEMORIES.map((memory) => (
                    <span key={memory} className="px-2 py-1 rounded-lg bg-white/[0.04] border border-white/5 text-[9px] font-medium text-white/45">
                      {memory}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-white/30">
                    <Activity className="w-3 h-3" />
                    Session Flow
                  </div>
                  <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.04]">
                    <span className="p-1 rounded-md bg-white text-black">
                      <List className="w-2.5 h-2.5" />
                    </span>
                    <span className="p-1 rounded-md text-white/30">
                      <Map className="w-2.5 h-2.5" />
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 mt-3 px-2.5 py-2 rounded-lg bg-white/[0.025] border border-white/8">
                  <Search className="w-3 h-3 text-white/25" />
                  <span className="text-[9.5px] font-medium text-white/25">Search flow...</span>
                </div>

                <div className="space-y-2 mt-3">
                  {PREVIEW_FLOW.map((step) => (
                    <div
                      key={step.n}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border ${
                        step.active
                          ? 'bg-purple-500/10 border-purple-500/25'
                          : 'bg-white/[0.015] border-white/5'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-md flex items-center justify-center text-[8px] font-bold shrink-0 ${
                        step.active ? 'bg-purple-500/20 text-purple-200' : 'bg-white/[0.04] text-white/35'
                      }`}>
                        {step.n}
                      </span>
                      <span className={`text-[9.5px] font-semibold leading-tight truncate ${step.active ? 'text-white/80' : 'text-white/45'}`}>
                        {step.label}
                      </span>
                      {step.active && <Star className="w-2.5 h-2.5 text-amber-300 shrink-0 ml-auto" fill="currentColor" />}
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function MessageSquareIcon({ className = '' }: { className?: string }) {
  return <MessagesSquare className={className} />
}

function ToolShowcasePreview({ tabId }: { tabId: string }) {
  if (tabId === 'python') {
    return (
      <div className="rounded-2xl border border-white/10 bg-black/40 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-400">
            <Terminal className="w-3.5 h-3.5" />
            Python 3.11 Sandbox
          </div>
          <span className="px-3 py-1 rounded-full bg-white text-black text-[10px] font-black uppercase tracking-widest">Run</span>
        </div>
        <pre className="p-4 text-[11px] sm:text-xs leading-relaxed text-white/65 whitespace-pre-wrap break-words">
          <code>{`import math

r = 1737 + 100
t = 2 * math.pi
t *= (r**3 / 4902.8) ** 0.5
print(round(t / 3600, 2))`}</code>
        </pre>
        <div className="mx-4 mb-4 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/15 px-3 py-2.5 font-mono text-xs sm:text-[13px] text-emerald-300">
          Period: 1.99 hours
        </div>
      </div>
    )
  }

  if (tabId === 'search') {
    return (
      <div className="rounded-2xl border border-white/10 bg-black/40 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-white/[0.02]">
          <Search className="w-4 h-4 text-blue-400" />
          <span className="text-xs sm:text-[13px] text-white/70">“latest spacecraft launch schedule”</span>
        </div>
        <div className="p-4 space-y-3">
          {[
            { title: 'Launch schedule — Mission Control', url: 'space.example.com/schedule', meta: 'Updated 2h ago' },
            { title: 'Upcoming missions and launch windows', url: 'orbital-news.example.com/launch', meta: 'Updated today' },
            { title: 'Live launch calendar', url: 'rocketwatch.example.org/calendar', meta: 'Live tracker' },
          ].map((r) => (
            <div key={r.title} className="rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-[13px] font-semibold text-white/80 truncate">{r.title}</span>
                <span className="text-[10px] text-white/30 shrink-0">{r.meta}</span>
              </div>
              <div className="text-[11px] text-blue-400/70 mt-1">{r.url}</div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (tabId === 'visual') {
    return (
      <div className="grid gap-3">
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-purple-400 mb-3">
            <Calculator className="w-3.5 h-3.5" />
            Interactive Calculator
          </div>
          <div className="flex items-center justify-between rounded-xl bg-white/[0.03] border border-white/5 px-3 py-2.5 font-mono text-xs sm:text-sm">
            <span className="text-white/65">518 * 12 - 24 + 56</span>
            <span className="text-purple-300 font-bold">= 6,248</span>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-400 mb-3">
            <Layers className="w-3.5 h-3.5" />
            Mermaid Diagram
          </div>
          <div className="flex items-center justify-center gap-2 sm:gap-3 py-3">
            {['Question', 'Route', 'Tools', 'Answer'].map((node, i) => (
              <React.Fragment key={node}>
                <div className={`px-2.5 sm:px-3.5 py-2 rounded-xl border text-[10px] sm:text-xs font-semibold ${
                  i === 3
                    ? 'bg-purple-500/15 border-purple-500/30 text-purple-200'
                    : 'bg-white/[0.03] border-white/10 text-white/60'
                }`}>
                  {node}
                </div>
                {i < 3 && <ArrowRight className="w-3.5 h-3.5 text-white/25 shrink-0" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
      <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-fuchsia-400 mb-4">
        <Brain className="w-3.5 h-3.5" />
        Long-term Memory
      </div>
      <div className="space-y-2.5">
        {[
          { tag: 'Work', fact: 'Building Frow with Next.js and Supabase' },
          { tag: 'Preference', fact: 'Prefers concise answers with code examples' },
          { tag: 'Learning', fact: 'Studying orbital mechanics and lunar habitats' },
        ].map((m) => (
          <div key={m.tag} className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2.5">
            <span className="px-2 py-0.5 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/20 text-[9px] font-black uppercase tracking-widest text-fuchsia-300 shrink-0">
              {m.tag}
            </span>
            <span className="text-xs sm:text-[13px] text-white/65">{m.fact}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2 text-[11px] text-white/35">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        Used automatically when relevant
      </div>
    </div>
  )
}

const STREAM_WORDS = ['A', 'black', 'hole', 'is', 'a', 'region', 'where', 'gravity', 'is', 'so', 'strong', 'that', 'not', 'even', 'light', 'escapes.']

function StreamingFeatureDemo({ active }: { active: boolean }) {
  return (
    <div className="h-full w-full p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex justify-end">
        <div className="rounded-2xl rounded-br-md bg-white/[0.06] border border-white/10 px-3.5 py-2 text-[11px] sm:text-xs text-white/65">
          Explain black holes in one sentence.
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <div className={`w-6 h-6 rounded-lg bg-purple-500/15 border border-purple-500/25 flex items-center justify-center shrink-0 transition-all duration-300 ${
          active ? 'scale-110 shadow-[0_0_20px_rgba(168,85,247,0.45)]' : ''
        }`}>
          <Sparkles className="w-3 h-3 text-purple-300" />
        </div>
        <div className="relative flex-1 min-h-[56px]">
          <div className={`absolute inset-0 pt-1.5 flex flex-col gap-2 transition-opacity duration-300 ${
            active ? 'opacity-0' : 'opacity-100'
          }`}>
            <div className="h-2 w-[78%] rounded-full bg-white/8" />
            <div className="h-2 w-[52%] rounded-full bg-white/[0.06]" />
          </div>
          <p className={`relative text-[11px] sm:text-xs leading-relaxed text-white/75 transition-opacity duration-200 ${
            active ? 'opacity-100' : 'opacity-0'
          }`}>
            {STREAM_WORDS.map((word, i) => (
              <span
                key={`${word}-${i}`}
                className={`inline-block mr-1 transition-all duration-300 ${
                  active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                }`}
                style={{ transitionDelay: active ? `${120 + i * 70}ms` : '0ms' }}
              >
                {word}
              </span>
            ))}
            <span className={`inline-block w-1.5 h-3.5 ml-0.5 align-middle rounded-sm bg-purple-400 transition-opacity ${
              active ? 'opacity-100 animate-pulse' : 'opacity-0'
            }`} />
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[10px] text-white/30">
        <span className={`w-1.5 h-1.5 rounded-full transition-colors ${active ? 'bg-emerald-400' : 'bg-white/20'}`} />
        {active ? 'streaming live' : 'ready'}
      </div>
    </div>
  )
}

function ToolsFeatureDemo({ active }: { active: boolean }) {
  const tools = [
    { icon: Terminal, label: 'python', color: 'text-emerald-300', border: 'border-emerald-500/30', bg: 'bg-emerald-500/10', delay: 60 },
    { icon: Calculator, label: 'calc', color: 'text-amber-300', border: 'border-amber-500/30', bg: 'bg-amber-500/10', delay: 180 },
    { icon: Globe, label: 'search', color: 'text-blue-300', border: 'border-blue-500/30', bg: 'bg-blue-500/10', delay: 300 },
    { icon: Layers, label: 'diagram', color: 'text-purple-300', border: 'border-purple-500/30', bg: 'bg-purple-500/10', delay: 420 },
  ]

  return (
    <div className="h-full w-full p-4 sm:p-5 flex flex-col gap-3">
      <div className="grid grid-cols-4 gap-1.5">
        {tools.map((tool) => (
          <div
            key={tool.label}
            style={{ transitionDelay: active ? `${tool.delay}ms` : '0ms' }}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 transition-all duration-300 ${
              active
                ? `${tool.bg} ${tool.border} ${tool.color}`
                : 'bg-white/[0.02] border-white/5 text-white/30'
            }`}
          >
            <tool.icon className="w-3.5 h-3.5" />
            <span className="text-[9px] font-bold tracking-wide">{tool.label}</span>
          </div>
        ))}
      </div>

      <div className="flex-1 rounded-xl border border-white/8 bg-black/40 overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-white/45">
            <Terminal className="w-3 h-3 text-emerald-400" />
            python
          </span>
          <span className={`text-[9px] font-bold uppercase tracking-widest transition-colors ${
            active ? 'text-emerald-400' : 'text-white/25'
          }`}>
            {active ? 'running' : 'ready'}
          </span>
        </div>
        <div className="p-3 flex-1 flex flex-col justify-center gap-1.5">
          <div className={`h-1.5 rounded-full bg-emerald-400/60 transition-all duration-700 ${
            active ? 'w-[85%] opacity-100' : 'w-[20%] opacity-30'
          }`} />
          <div className={`h-1.5 rounded-full bg-white/10 transition-all duration-700 delay-100 ${
            active ? 'w-[60%] opacity-100' : 'w-[35%] opacity-30'
          }`} />
          <div className={`mt-2 flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-[10px] transition-all duration-300 delay-500 ${
            active
              ? 'opacity-100 translate-y-0 bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
              : 'opacity-0 translate-y-1 border-transparent text-transparent'
          }`}>
            <span>594.7 kWh</span>
            <Check className="w-3 h-3" />
          </div>
        </div>
      </div>
    </div>
  )
}

function MemoryFeatureDemo({ active }: { active: boolean }) {
  const memories = [
    { tag: 'Prefers', fact: 'concise code answers', delay: 100 },
    { tag: 'Building', fact: 'with Next.js + Supabase', delay: 260 },
    { tag: 'Learning', fact: 'orbital mechanics', delay: 420 },
  ]

  return (
    <div className="h-full w-full p-4 sm:p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-white/35">
          <Brain className={`w-3.5 h-3.5 transition-colors ${active ? 'text-fuchsia-400' : 'text-white/25'}`} />
          Memory
        </div>
        <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-widest transition-all duration-300 ${
          active
            ? 'bg-fuchsia-500/10 border-fuchsia-500/25 text-fuchsia-300'
            : 'bg-white/[0.02] border-white/5 text-white/25'
        }`}>
          {active ? 'active' : 'idle'}
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-center gap-2">
        {memories.map((memory) => (
          <div
            key={memory.tag}
            style={{ transitionDelay: active ? `${memory.delay}ms` : '0ms' }}
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition-all duration-500 ${
              active
                ? 'opacity-100 translate-x-0 bg-white/[0.035] border-fuchsia-500/20'
                : 'opacity-50 -translate-x-1 border-white/5 bg-white/[0.015]'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-400 shrink-0" />
            <span className="text-[9px] font-black uppercase tracking-widest text-fuchsia-300/80 w-[58px] shrink-0">{memory.tag}</span>
            <span className="text-[11px] text-white/60 truncate">{memory.fact}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-white/8 bg-black/40 px-3 py-2">
        <MessageSquareIcon className="w-3.5 h-3.5 text-white/30 shrink-0" />
        <span className="text-[10px] text-white/40">New chat</span>
        <span className={`ml-auto text-[9px] font-bold uppercase tracking-widest transition-colors duration-500 ${
          active ? 'text-emerald-400' : 'text-white/20'
        }`}>
          context added
        </span>
      </div>
    </div>
  )
}

function RoutingFeatureDemo({ active }: { active: boolean }) {
  const models = [
    { name: 'GPT Fast', icon: Zap, color: 'text-amber-300' },
    { name: 'Gemini Vision', icon: ImageIcon, color: 'text-blue-300' },
    { name: 'GPT-4o mini', icon: Star, color: 'text-emerald-300' },
  ]

  return (
    <div className="h-full w-full p-4 sm:p-5 flex flex-col">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 rounded-2xl rounded-tl-md bg-white/[0.05] border border-white/10 px-3 py-2">
          <ImageIcon className="w-3.5 h-3.5 text-blue-300 shrink-0" />
          <span className="text-[11px] text-white/65">What does this chart show?</span>
        </div>
        <span className={`flex items-center gap-1.5 px-2 py-1 rounded-full border text-[9px] font-bold uppercase tracking-widest transition-all duration-300 ${
          active
            ? 'bg-purple-500/10 border-purple-500/25 text-purple-300'
            : 'bg-white/[0.02] border-white/5 text-white/25'
        }`}>
          <Sparkles className="w-2.5 h-2.5" />
          Auto
        </span>
      </div>

      <div className="relative mx-auto h-5 w-px bg-white/8 my-1 overflow-hidden">
        <div className={`w-full bg-linear-to-b from-purple-400 to-blue-400 transition-all duration-500 ${
          active ? 'h-full' : 'h-0'
        }`} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {models.map((model, i) => {
          const selected = active && i === 1
          return (
            <div
              key={model.name}
              style={{ transitionDelay: active ? `${200 + i * 80}ms` : '0ms' }}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border px-1.5 py-2.5 transition-all duration-500 ${
                selected
                  ? 'bg-blue-500/10 border-blue-500/30 shadow-[0_0_25px_-8px_rgba(96,165,250,0.65)] scale-[1.03]'
                  : active
                    ? 'border-white/8 bg-white/[0.02] opacity-45'
                    : 'border-white/5 bg-white/[0.015] opacity-40'
              }`}
            >
              <model.icon className={`w-3.5 h-3.5 ${selected ? model.color : 'text-white/30'}`} />
              <span className={`text-[9px] font-bold text-center leading-tight ${selected ? 'text-white' : 'text-white/35'}`}>
                {model.name}
              </span>
            </div>
          )
        })}
      </div>

      <div className="mt-3 flex-1 rounded-xl border border-white/8 bg-black/40 p-3 flex flex-col justify-center gap-2">
        <div className={`flex items-center gap-1.5 transition-all duration-500 delay-300 ${
          active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
        }`}>
          <CheckCircle2 className="w-3.5 h-3.5 text-blue-300 shrink-0" />
          <span className="text-[10px] font-semibold text-white/60">Vision model selected</span>
        </div>
        <div className={`h-1.5 rounded-full bg-white/10 overflow-hidden transition-opacity duration-500 delay-500 ${
          active ? 'opacity-100' : 'opacity-0'
        }`}>
          <div className={`h-full rounded-full bg-linear-to-r from-purple-400 to-blue-400 transition-all duration-[1200ms] ease-out ${
            active ? 'w-[86%]' : 'w-0'
          }`} />
        </div>
      </div>
    </div>
  )
}

function VisualFeatureCard({
  icon: Icon,
  title,
  accent,
  glow,
  delay,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  accent: string
  glow: string
  delay: number
  children: (active: boolean) => React.ReactNode
}) {
  const [active, setActive] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay, duration: 0.55, ease: 'easeOut' }}
      whileHover={{ y: -6 }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(true) }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setActive(false) }}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={() => {
        if (typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches) setActive(true)
      }}
      tabIndex={0}
      className={`group relative p-4 sm:p-5 rounded-[28px] bg-white/[0.025] border text-left transition-all duration-300 hover:bg-white/[0.04] hover:border-purple-500/25 focus:outline-none focus-visible:border-purple-400/50 ${
        active ? 'border-purple-500/25' : 'border-white/8'
      } ${glow}`}
    >
      <div className="flex items-center gap-3 px-2 sm:px-3 pt-1 pb-4">
        <div className={`w-9 h-9 rounded-xl bg-white/[0.04] border border-white/8 flex items-center justify-center transition-all duration-300 ${
          active ? 'scale-105 border-white/15' : ''
        }`}>
          <Icon className={`w-4 h-4 ${accent}`} />
        </div>
        <h3 className="text-[15px] sm:text-base font-black tracking-tight text-white">{title}</h3>
        <span className={`ml-auto w-1.5 h-1.5 rounded-full transition-all duration-300 ${
          active ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]' : 'bg-white/15'
        }`} />
      </div>
      <div className="relative h-[200px] sm:h-[210px] rounded-2xl border border-white/8 bg-black/35 overflow-hidden">
        {children(active)}
      </div>
    </motion.div>
  )
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="max-w-3xl mx-auto text-center space-y-4 mb-14 md:mb-20"
    >
      <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-[10px] font-black uppercase tracking-[0.22em] text-purple-300">
        {eyebrow}
      </span>
      <h2 className="text-4xl md:text-5xl font-black tracking-tighter leading-[1.02] text-white">{title}</h2>
      <p className="text-base md:text-lg text-white/45 font-medium leading-relaxed max-w-2xl mx-auto">{description}</p>
    </motion.div>
  )
}

export function LandingPage({ onEnter, onTryDemo }: LandingPageProps) {
  const { scrollY } = useScroll()
  const scrollProgress = useTransform(scrollY, [0, 180], [0, 1])

  const outerPathLength = useTransform(scrollProgress, [0, 1], [0.5, 1])
  const middlePathLength = useTransform(scrollProgress, [0, 1], [0.5, 1])
  const innerPathLength = useTransform(scrollProgress, [0, 1], [0.5, 1])

  const [isHovered, setIsHovered] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [activeTool, setActiveTool] = useState(TOOL_TABS[0].id)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  // First-time visitors start slightly down the page so the hero CTAs are in view.
  useEffect(() => {
    const seenKey = 'Frow_landing_seen'
    if (localStorage.getItem(seenKey)) return
    localStorage.setItem(seenKey, 'true')
    window.scrollTo(0, 120)
  }, [])

  useMotionValueEvent(scrollY, 'change', (latest) => {
    if (latest > 120) {
      setIsScrolled(true)
    } else {
      setIsScrolled(false)
    }
  })

  const isGlowActive = isHovered || isScrolled
  const activeToolData = TOOL_TABS.find((t) => t.id === activeTool) || TOOL_TABS[0]
  const ActiveToolIcon = activeToolData.icon

  const jumpTo = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#')) return
    event.preventDefault()
    if (href === '#top') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const el = document.querySelector(href)
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 96
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <div id="top" className="min-h-screen w-full bg-[#09090b] text-white overflow-x-hidden relative selection:bg-purple-500/30">
      {/* Background Accents */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-linear-to-b from-purple-500/20 via-fuchsia-500/5 to-transparent blur-[120px] opacity-60" />
        <div className="absolute top-[8%] left-[8%] w-[30%] aspect-square bg-blue-600/10 rounded-full blur-[140px] animate-pulse" />
        <div className="absolute top-[22%] right-[4%] w-[25%] aspect-square bg-purple-600/10 rounded-full blur-[140px]" />
        <div className="absolute bottom-[10%] left-[20%] w-[28%] aspect-square bg-fuchsia-600/[0.07] rounded-full blur-[150px]" />
        <div
          className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
          style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.25) 1px, transparent 0)',
            backgroundSize: '40px 40px',
          }}
        />
        <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-white/15 to-transparent" />
      </div>

      {/* Centered Pill Nav */}
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed top-4 md:top-8 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-fit"
      >
        <nav className="flex items-center gap-1 sm:gap-2 px-2 py-1.5 rounded-full border border-white/10 bg-black/50 backdrop-blur-2xl shadow-2xl">
          <a
            href="#top"
            onClick={(e) => jumpTo(e, '#top')}
            className="flex items-center gap-2 pl-2 pr-2 sm:pl-3 sm:pr-2 shrink-0"
          >
            <Logo className="w-5 h-5 text-white" />
            <span className="text-[13px] font-black tracking-tight text-white">Frow</span>
          </a>

          <div className="h-4 w-px bg-white/15 mx-0.5 hidden lg:block" />

          <div className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => jumpTo(e, link.href)}
                className="px-3 py-1.5 rounded-full text-[12px] font-semibold text-white/55 hover:text-white hover:bg-white/[0.06] transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="h-4 w-px bg-white/15 mx-0.5 hidden sm:block" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => { window.location.href = '/auth' }}
            className="rounded-full px-4 sm:px-5 text-[12px] sm:text-[13px] text-white hover:bg-white/10 border-none"
          >
            Log In
          </Button>
          <Button
            size="sm"
            onClick={onEnter}
            className="rounded-full px-4 sm:px-7 bg-white text-black text-[12px] sm:text-[13px] font-bold border-none shadow-xl hover:bg-gray-100"
          >
            Get Started
          </Button>
        </nav>
      </motion.header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="flex flex-col items-center px-5 sm:px-6 pt-32 sm:pt-40 md:pt-44 pb-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            className="max-w-5xl w-full flex flex-col items-center"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex items-center gap-2.5 px-5 sm:px-6 py-2.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-md shadow-xl"
            >
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.18em] sm:tracking-[0.2em] text-white/80">
                Your Personal Thinking Companion
              </span>
            </motion.div>

            <div className="space-y-6 sm:space-y-8 mt-8">
              <h1 className="text-6xl sm:text-7xl md:text-[110px] font-black tracking-tighter leading-[0.88] text-white">
                {['Think', 'Faster'].map((word, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.1, type: 'spring', damping: 15 }}
                    className="inline-block mr-3 sm:mr-5 bg-linear-to-b from-white via-white to-white/70 bg-clip-text text-transparent"
                  >
                    {word}
                  </motion.span>
                ))}
                <br />
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6, duration: 1 }}
                  className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-pink-400 bg-clip-text text-transparent"
                >
                  with Frow
                </motion.span>
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="text-base sm:text-xl md:text-2xl text-gray-400 font-medium max-w-3xl mx-auto leading-relaxed px-2"
              >
                One calm workspace for questions, code, research, and ideas.
                <br className="hidden md:block" />
                Powered by the right AI for every task — with tools that actually run.
              </motion.p>
            </div>
          </motion.div>

          {/* Action Buttons & Arch Portal */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, type: 'spring', damping: 28, stiffness: 220 }}
            className="relative w-full max-w-5xl flex flex-col items-center justify-center pt-2 group"
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[15%] w-full h-100 flex items-center justify-center z-0 pointer-events-none scale-90 sm:scale-110 md:scale-125">
              <motion.svg
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                viewBox="0 0 800 800"
                initial="normal"
                animate={isGlowActive ? 'hover' : 'normal'}
                variants={{ normal: { scale: 1, y: 0 }, hover: { scale: 1.05, y: -10 } }}
                transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                className="absolute top-0 w-200 h-200 opacity-80 pointer-events-auto cursor-pointer"
              >
                <motion.circle
                  cx="400"
                  cy="400"
                  r="398"
                  fill="transparent"
                  strokeWidth="3"
                  transform="rotate(180 400 400)"
                  pathLength={outerPathLength}
                  variants={{
                    normal: { stroke: 'rgba(168, 85, 247, 0.45)' },
                    hover: { stroke: 'rgba(168, 85, 247, 0.85)' },
                  }}
                  transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                />
              </motion.svg>

              <motion.svg
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                viewBox="0 0 600 600"
                initial="normal"
                animate={isGlowActive ? 'hover' : 'normal'}
                variants={{ normal: { scale: 1, y: 0 }, hover: { scale: 1.1, y: -20 } }}
                transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                className="absolute top-20 w-150 h-150 opacity-60 pointer-events-auto cursor-pointer"
              >
                <motion.circle
                  cx="300"
                  cy="300"
                  r="298.5"
                  fill="transparent"
                  strokeWidth="2"
                  transform="rotate(180 300 300)"
                  pathLength={middlePathLength}
                  variants={{
                    normal: { stroke: 'rgba(236, 72, 153, 0.35)' },
                    hover: { stroke: 'rgba(236, 72, 153, 0.75)' },
                  }}
                  transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                />
              </motion.svg>

              <motion.svg
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                viewBox="0 0 400 400"
                initial="normal"
                animate={isGlowActive ? 'hover' : 'normal'}
                variants={{ normal: { scale: 1, y: 0 }, hover: { scale: 1.15, y: -30 } }}
                transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                className="absolute top-40 w-100 h-100 opacity-40 pointer-events-auto cursor-pointer"
              >
                <motion.circle
                  cx="200"
                  cy="200"
                  r="198.5"
                  fill="transparent"
                  strokeWidth="2"
                  transform="rotate(180 200 200)"
                  pathLength={innerPathLength}
                  variants={{
                    normal: { stroke: 'rgba(244, 114, 182, 0.25)' },
                    hover: { stroke: 'rgba(244, 114, 182, 0.6)' },
                  }}
                  transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                />
              </motion.svg>

              <motion.div
                initial="normal"
                animate={isGlowActive ? 'hover' : 'normal'}
                variants={{
                  normal: { scale: 1, opacity: 0.8, backgroundColor: 'rgba(147, 51, 234, 0.2)' },
                  hover: { scale: 1.4, opacity: 1, backgroundColor: 'rgba(168, 85, 247, 0.4)' },
                }}
                transition={{ type: 'tween', duration: 0.2, ease: 'easeOut' }}
                className="absolute top-1/2 -translate-y-1/2 w-48 h-48 blur-[80px] rounded-full"
              />
            </div>

            <motion.div
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1, type: 'spring' }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 relative z-10 px-4 sm:px-16 md:px-24 py-14 sm:py-16 pointer-events-auto w-full sm:w-auto"
            >
              <Button
                onClick={onEnter}
                className="w-full sm:w-auto px-10 sm:px-14 py-7 sm:py-8 rounded-full bg-white text-black font-black tracking-tight text-[16px] sm:text-[18px] hover:bg-gray-100 transition-all active:scale-[0.98] shadow-[0_0_50px_rgba(255,255,255,0.2)] border-none"
              >
                Start Thinking Free
              </Button>
              <Button
                variant="ghost"
                onClick={onTryDemo}
                className="w-full sm:w-auto px-10 sm:px-14 py-7 sm:py-8 rounded-full bg-white/5 border border-white/10 text-white font-black tracking-tight text-[16px] sm:text-[18px] hover:bg-white/10 transition-all active:scale-[0.98] backdrop-blur-xl"
              >
                See It In Action
              </Button>
            </motion.div>

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] sm:text-[12px] text-white/40 -mt-4 relative z-10 pb-2">
              {['Free and open source', 'No setup required', 'Your own keys welcome'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  {item}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Product Preview */}
          <ChatPreview />
        </section>

        {/* Capability Pill Strip */}
        <section className="relative px-5 sm:px-6 py-16 md:py-20">
          <p className="text-center text-[10px] sm:text-[11px] font-black uppercase tracking-[0.25em] text-white/30">
            One workspace. A full toolkit built in.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2.5 max-w-5xl mx-auto">
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.label}
                className="flex items-center gap-2 px-3.5 py-2 rounded-full border border-white/8 bg-white/[0.025] text-[11px] sm:text-xs font-semibold text-white/55 hover:text-white/80 hover:border-white/15 transition-colors"
              >
                <cap.icon className="w-3.5 h-3.5 text-purple-400" />
                {cap.label}
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="relative scroll-mt-28 px-5 sm:px-6 py-20 md:py-28">
          <div className="max-w-6xl mx-auto">
            <SectionHeading
              eyebrow="Features"
              title="See it work"
              description="Hover any card to watch Frow do the thing."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 max-w-5xl mx-auto">
              <VisualFeatureCard
                icon={Zap}
                title="Streams as it thinks"
                accent="text-purple-400"
                glow="hover:shadow-[0_0_50px_-18px_rgba(168,85,247,0.5)]"
                delay={0}
              >
                {(active) => <StreamingFeatureDemo active={active} />}
              </VisualFeatureCard>

              <VisualFeatureCard
                icon={Terminal}
                title="Tools do the work"
                accent="text-emerald-400"
                glow="hover:shadow-[0_0_50px_-18px_rgba(52,211,153,0.45)]"
                delay={0.08}
              >
                {(active) => <ToolsFeatureDemo active={active} />}
              </VisualFeatureCard>

              <VisualFeatureCard
                icon={Brain}
                title="Remembers what matters"
                accent="text-fuchsia-400"
                glow="hover:shadow-[0_0_50px_-18px_rgba(232,121,249,0.45)]"
                delay={0.16}
              >
                {(active) => <MemoryFeatureDemo active={active} />}
              </VisualFeatureCard>

              <VisualFeatureCard
                icon={Network}
                title="Picks the right model"
                accent="text-blue-400"
                glow="hover:shadow-[0_0_50px_-18px_rgba(96,165,250,0.45)]"
                delay={0.24}
              >
                {(active) => <RoutingFeatureDemo active={active} />}
              </VisualFeatureCard>
            </div>
          </div>
        </section>

        {/* Workspace / Tools tabs */}
        <section id="workspace" className="relative scroll-mt-28 px-5 sm:px-6 py-20 md:py-28">
          <div className="max-w-6xl mx-auto">
            <SectionHeading
              eyebrow="Workspace"
              title="More than a chat box"
              description="The right tool shows up automatically when it helps — and stays out of the way when it doesn’t."
            />

            <div className="grid lg:grid-cols-[280px_1fr] gap-5 lg:gap-8 items-start">
              <div className="flex lg:flex-col gap-2 overflow-x-auto pb-2 lg:pb-0 custom-scrollbar">
                {TOOL_TABS.map((tab) => {
                  const Icon = tab.icon
                  const selected = tab.id === activeTool
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTool(tab.id)}
                      aria-pressed={selected}
                      className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all shrink-0 lg:w-full ${
                        selected
                          ? 'bg-white/[0.06] border-purple-500/30 shadow-[0_0_40px_-12px_rgba(168,85,247,0.35)]'
                          : 'bg-white/[0.015] border-white/5 hover:bg-white/[0.035] hover:border-white/10'
                      }`}
                    >
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        selected ? 'bg-purple-500/15' : 'bg-white/[0.04]'
                      }`}>
                        <Icon className={`w-4 h-4 ${selected ? 'text-purple-300' : 'text-white/40'}`} />
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-[13px] font-bold ${selected ? 'text-white' : 'text-white/60'}`}>{tab.label}</span>
                        <span className="hidden lg:block text-[11px] text-white/30 mt-0.5">{tab.heading}</span>
                      </span>
                    </button>
                  )
                })}
              </div>

              <motion.div
                key={activeTool}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="rounded-[28px] border border-white/8 bg-white/[0.025] p-5 sm:p-8 overflow-hidden relative"
              >
                <div className={`absolute inset-x-0 top-0 h-40 bg-linear-to-b ${activeToolData.accent} pointer-events-none`} />
                <div className="relative grid md:grid-cols-2 gap-7 items-center">
                  <div className="space-y-4 text-left">
                    <div className={`inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] ${activeToolData.ring}`}>
                      <ActiveToolIcon className="w-4 h-4" />
                      {activeToolData.label}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">{activeToolData.heading}</h3>
                    <p className="text-sm text-white/50 leading-relaxed">{activeToolData.description}</p>
                    <ul className="space-y-2.5 pt-2">
                      {activeToolData.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2.5 text-[13px] text-white/65">
                          <CheckCircle2 className={`w-4 h-4 mt-0.5 shrink-0 ${activeToolData.ring}`} />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="min-w-0">
                    <ToolShowcasePreview tabId={activeTool} />
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="relative scroll-mt-28 px-5 sm:px-6 py-20 md:py-28">
          <div className="max-w-6xl mx-auto">
            <SectionHeading
              eyebrow="How it works"
              title="From question to answer in three steps"
              description="No configuration maze. Open Frow, ask your question, and let the workspace handle the rest."
            />

            <div className="grid md:grid-cols-3 gap-4 sm:gap-5 relative">
              {STEPS.map((step, i) => (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ delay: i * 0.1, duration: 0.55, ease: 'easeOut' }}
                  className="relative p-7 sm:p-8 rounded-[28px] border border-white/8 bg-white/[0.02] text-left overflow-hidden"
                >
                  <div className="absolute -top-4 right-4 text-[84px] font-black leading-none text-white/[0.035] select-none">
                    {step.number}
                  </div>
                  <div className="relative space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                        <step.icon className="w-5 h-5 text-purple-300" />
                      </div>
                      <span className="text-[11px] font-black uppercase tracking-[0.22em] text-white/25">Step {step.number}</span>
                    </div>
                    <div className="space-y-2.5">
                      <h3 className="text-xl font-black tracking-tight text-white">{step.title}</h3>
                      <p className="text-sm text-white/45 leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Use cases */}
        <section id="use-cases" className="relative scroll-mt-28 px-5 sm:px-6 py-20 md:py-28">
          <div className="max-w-6xl mx-auto">
            <SectionHeading
              eyebrow="Use cases"
              title="Built for whatever you’re working on"
              description="One workspace adapts to the way you think — whether you are studying, building, writing, or just curious."
            />

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {USE_CASES.map((useCase, i) => (
                <motion.div
                  key={useCase.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ delay: i * 0.07, duration: 0.5, ease: 'easeOut' }}
                  whileHover={{ y: -5 }}
                  className="p-6 sm:p-7 rounded-[26px] border border-white/8 bg-white/[0.02] hover:bg-white/[0.04] hover:border-white/15 transition-all text-left flex flex-col"
                >
                  <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/8 flex items-center justify-center mb-5">
                    <useCase.icon className={`w-5 h-5 ${useCase.accent}`} />
                  </div>
                  <h3 className="text-lg font-black tracking-tight text-white mb-2">{useCase.title}</h3>
                  <p className="text-[13px] text-white/45 leading-relaxed flex-1">{useCase.desc}</p>
                  <div className="flex flex-wrap gap-1.5 mt-5">
                    {useCase.tags.map((tag) => (
                      <span key={tag} className="px-2.5 py-1 rounded-full bg-white/[0.035] border border-white/5 text-[10px] font-semibold text-white/45">
                        {tag}
                      </span>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Models */}
        <section id="models" className="relative scroll-mt-28 px-5 sm:px-6 py-20 md:py-28">
          <div className="max-w-6xl mx-auto">
            <SectionHeading
              eyebrow="Models"
              title="Multiple engines. One calm interface."
              description="Frow routes each question to the right model automatically, and falls back safely if a provider has a bad moment."
            />

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {AI_MODELS.map((model, i) => {
                const Icon = model.icon
                return (
                  <motion.div
                    key={model.id}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ delay: i * 0.07, duration: 0.5, ease: 'easeOut' }}
                    className="p-6 rounded-[24px] border border-white/8 bg-white/[0.02] text-left hover:border-white/15 hover:bg-white/[0.035] transition-all"
                  >
                    <div className={`w-10 h-10 rounded-xl ${model.bg} flex items-center justify-center mb-5`}>
                      <Icon className={`w-4.5 h-4.5 ${model.color}`} />
                    </div>
                    <h3 className="text-[15px] font-black tracking-tight text-white mb-1.5">{model.name}</h3>
                    <p className="text-[13px] text-white/45 leading-relaxed">{MODEL_BLURBS[model.id]}</p>
                    <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-1.5 text-[11px] text-white/35">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      {model.id === 'auto' ? 'Smart routing' : 'Selectable in chat'}
                    </div>
                  </motion.div>
                )
              })}
            </div>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/[0.02] px-5 py-4 text-left">
              <div className="flex items-center gap-3">
                <KeyRound className="w-4 h-4 text-purple-400 shrink-0" />
                <p className="text-[13px] text-white/50">
                  Prefer your own keys? Add Groq, Gemini, or OpenAI keys in Settings — encrypted server-side.
                </p>
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30 whitespace-nowrap">BYOK ready</span>
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section id="privacy" className="relative scroll-mt-28 px-5 sm:px-6 py-20 md:py-28">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="text-left space-y-7"
            >
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-[10px] font-black uppercase tracking-[0.22em] text-pink-300">
                  Privacy
                </span>
                <h2 className="text-4xl md:text-5xl font-black tracking-tighter leading-[1.02] text-white">
                  Your keys. Your data. Your workspace.
                </h2>
                <p className="text-base text-white/45 leading-relaxed max-w-xl">
                  Frow is built so you can think freely without wondering who is reading over your shoulder.
                </p>
              </div>

              <div className="space-y-5">
                {PRIVACY_POINTS.map((point) => (
                  <div key={point.title} className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center shrink-0">
                      <point.icon className="w-4.5 h-4.5 text-pink-300" />
                    </div>
                    <div>
                      <h3 className="text-[15px] font-bold text-white mb-1">{point.title}</h3>
                      <p className="text-[13px] text-white/45 leading-relaxed">{point.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className="relative"
            >
              <div className="absolute -inset-6 bg-linear-to-br from-purple-500/15 via-fuchsia-500/10 to-transparent blur-3xl rounded-full pointer-events-none" />
              <div className="relative rounded-[30px] border border-white/10 bg-[#0b0b0f]/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl text-left">
                <div className="flex items-center justify-between pb-5 border-b border-white/8">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center">
                      <Lock className="w-4 h-4 text-purple-300" />
                    </div>
                    <div>
                      <div className="text-[13px] font-bold text-white">Provider key vault</div>
                      <div className="text-[10px] text-white/35">Server-only access</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[9px] font-black uppercase tracking-widest text-emerald-300">
                    AES-256-GCM
                  </span>
                </div>

                <div className="py-5 space-y-3">
                  {[
                    { name: 'Groq', masked: 'gsk_••••••••••••••••7f2a', status: 'Encrypted' },
                    { name: 'Gemini', masked: 'AIza••••••••••••••••9c1d', status: 'Encrypted' },
                    { name: 'OpenAI', masked: 'sk-p••••••••••••••••4b8e', status: 'Encrypted' },
                  ].map((key) => (
                    <div key={key.name} className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-3">
                      <div className="min-w-0">
                        <div className="text-[12px] font-bold text-white/80">{key.name}</div>
                        <div className="text-[11px] font-mono text-white/30 truncate mt-0.5">{key.masked}</div>
                      </div>
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {key.status}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-white/8 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/[0.02] border border-white/5 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-1">Session</div>
                    <div className="text-[12px] font-semibold text-white/70">Authenticated</div>
                  </div>
                  <div className="rounded-xl bg-white/[0.02] border border-white/5 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-1">Sharing</div>
                    <div className="text-[12px] font-semibold text-white/70">Private by default</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="relative scroll-mt-28 px-5 sm:px-6 py-20 md:py-28">
          <div className="max-w-3xl mx-auto">
            <SectionHeading
              eyebrow="FAQ"
              title="Questions, answered"
              description="Everything you might want to know before you start thinking faster."
            />

            <div className="space-y-3 text-left">
              {FAQS.map((faq, i) => {
                const open = openFaq === i
                return (
                  <motion.div
                    key={faq.q}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ delay: i * 0.04, duration: 0.4 }}
                    className={`rounded-2xl border transition-colors ${
                      open ? 'border-purple-500/25 bg-white/[0.04]' : 'border-white/8 bg-white/[0.02] hover:border-white/15'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : i)}
                      className="w-full flex items-center justify-between gap-4 px-5 sm:px-6 py-5 text-left"
                    >
                      <span className="text-sm sm:text-[15px] font-bold text-white/85">{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-white/40 shrink-0 transition-transform duration-200 ${open ? 'rotate-180 text-purple-300' : ''}`}
                      />
                    </button>
                    {open && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 sm:px-6 pb-5 text-[13px] sm:text-sm text-white/45 leading-relaxed">{faq.a}</p>
                      </motion.div>
                    )}
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative px-5 sm:px-6 py-20 md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="max-w-5xl mx-auto relative rounded-[36px] border border-white/10 bg-linear-to-b from-white/[0.06] to-white/[0.015] px-6 sm:px-10 py-14 sm:py-20 text-center overflow-hidden"
          >
            <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[520px] h-[320px] bg-purple-500/25 blur-[110px] rounded-full pointer-events-none" />
            <div className="relative space-y-6">
              <div className="flex justify-center">
                <div className="w-12 h-12 rounded-2xl bg-white text-black flex items-center justify-center shadow-2xl">
                  <Logo className="w-6 h-6" />
                </div>
              </div>
              <h2 className="text-4xl md:text-5xl font-black tracking-tighter text-white leading-[1.02]">
                Start thinking faster.
              </h2>
              <p className="text-base text-white/45 max-w-xl mx-auto leading-relaxed">
                Open a fresh workspace, ask your first question, and watch Frow route the right model and tools for you.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <Button
                  onClick={onEnter}
                  className="w-full sm:w-auto px-10 py-7 rounded-full bg-white text-black font-black tracking-tight text-[15px] hover:bg-gray-100 border-none shadow-xl"
                >
                  Start Thinking Free
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={onTryDemo}
                  className="w-full sm:w-auto px-10 py-7 rounded-full bg-white/5 border border-white/10 text-white font-black tracking-tight text-[15px] hover:bg-white/10"
                >
                  See It In Action
                </Button>
              </div>
              <div className="pt-2">
                <a
                  href="https://github.com/rohanvibe/Frow-AI"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white/40 hover:text-white/70 transition-colors"
                >
                  <Star className="w-3.5 h-3.5" />
                  View Frow on GitHub
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="relative border-t border-white/8 px-5 sm:px-6 pt-16 pb-10">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-10 pb-12">
              <div className="col-span-2 space-y-4 text-left">
                <div className="flex items-center gap-2.5">
                  <Logo className="w-6 h-6 text-white" />
                  <span className="text-lg font-black tracking-tight text-white">Frow</span>
                </div>
                <p className="text-[13px] text-white/40 leading-relaxed max-w-xs">
                  A better way to talk with AI. Fast answers, real tools, lasting context, and privacy by design.
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/8 bg-white/[0.02] text-[10px] font-semibold text-white/40">
                  <Boxes className="w-3.5 h-3.5 text-purple-400" />
                  Open source · MIT
                </div>
              </div>

              <div className="text-left space-y-3">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/35">Explore</h3>
                <ul className="space-y-2.5">
                  {[
                    { label: 'Features', href: '#features' },
                    { label: 'Workspace', href: '#workspace' },
                    { label: 'Models', href: '#models' },
                    { label: 'How it works', href: '#how-it-works' },
                  ].map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        onClick={(e) => jumpTo(e, link.href)}
                        className="text-[13px] text-white/45 hover:text-white transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="text-left space-y-3">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/35">Learn</h3>
                <ul className="space-y-2.5">
                  {[
                    { label: 'Use cases', href: '#use-cases' },
                    { label: 'Privacy', href: '#privacy' },
                    { label: 'FAQ', href: '#faq' },
                  ].map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        onClick={(e) => jumpTo(e, link.href)}
                        className="text-[13px] text-white/45 hover:text-white transition-colors"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                  <li>
                    <a
                      href="https://github.com/rohanvibe/Frow-AI"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] text-white/45 hover:text-white transition-colors"
                    >
                      GitHub
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </li>
                </ul>
              </div>

              <div className="text-left space-y-3">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/35">Account</h3>
                <ul className="space-y-2.5">
                  <li>
                    <a href="/auth" className="text-[13px] text-white/45 hover:text-white transition-colors">Log in</a>
                  </li>
                  <li>
                    <button type="button" onClick={onEnter} className="text-[13px] text-white/45 hover:text-white transition-colors">
                      Get started
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={onTryDemo} className="text-[13px] text-white/45 hover:text-white transition-colors">
                      Try the demo
                    </button>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-[11px] text-white/30">© 2026 Frow AI. Built for thinking faster.</p>
              <div className="flex items-center gap-4 text-[11px] text-white/30">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3 h-3" />
                  Private by default
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="w-3 h-3" />
                  Real-time streaming
                </span>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  )
}
