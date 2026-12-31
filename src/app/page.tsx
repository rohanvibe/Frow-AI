'use client'

import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
import { useShortcuts, ShortcutContextMenu, SHORTCUT_LABELS, DEFAULT_SHORTCUTS, captureShortcutString } from '@/hooks/useShortcuts'
import type { ShortcutId, ContextMenuState } from '@/hooks/useShortcuts'
import { createClient } from '@/utils/supabase/client'
import { applyGeneratedChatTitle, isDefaultChatTitle } from '@/lib/chat/title'
import { getResponseAnchorId } from '@/lib/chat/navigation'
import { evaluateMathExpression } from '@/lib/chat/calculator'
import { useRouter } from 'next/navigation'
import { 
  Button, 
  Input, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent, 
  CardFooter,
  Skeleton,
  useToast,
  Logo
} from '@/components/ui'
import { 
  Plus, 
  Send, 
  Settings, 
  MessageSquare, 
  Menu, 
  ChevronLeft,
  X,
  History,
  Command,
  Zap,
  Globe,
  Trash2,
  Edit2,
  Check,
  LogOut,
  UserMinus,
  Copy,
  RefreshCw,
  MoreVertical,
  HelpCircle,
  Square,
  Share2,
  Camera,
  LinkIcon,
  ExternalLink,
  ChevronRight,
  Activity,
  ArrowRight,
  ArrowDown,
  Paperclip,
  FileText,
  CheckCircle2,
  Search,
  Star,
  Map as MapIcon,
  List,
  Sparkles,
  Sun,
  Moon,
  Monitor,
  MousePointer2,
  Mic,
  FileUp,
  ChevronDown,
  Download,
  Edit3
} from 'lucide-react'
import { AI_MODELS, ModelId } from '@/config/models'
import { normalizeByokKeys } from '@/lib/ai/keys'
import { motion, AnimatePresence, useScroll, useMotionValue, useSpring, useTransform, useMotionValueEvent } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import mermaid from 'mermaid'
import { toPng } from 'html-to-image'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { trackEvent } from '@/utils/analytics'
import { DEMO_CONVERSATION, DEMO_SIDEBAR_ITEMS } from '@/utils/demo-data'
import { FrowContextMenu } from '@/components/FrowContextMenu'
import type { FrowContextMenuItem, FrowContextMenuState } from '@/components/FrowContextMenu'
import {
  Archive, Bookmark, Bug, ClipboardCopy, Code2, FileSearch, Languages,
  MessageSquarePlus, Pin, PinOff, Play, TextSearch, WandSparkles,
} from 'lucide-react'



// --- Premium Components ---

function PythonSandbox({ code }: { code: string }) {
  const [output, setOutput] = useState<string>('')
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const workerRef = useRef<Worker | null>(null)

  const runCode = () => {
    setIsRunning(true)
    setError(null)
    setOutput('')

    if (!workerRef.current) {
      workerRef.current = new Worker('/python-worker.js')
    }

    workerRef.current.onmessage = (e) => {
      const { type, output, error } = e.data
      if (type === 'success') {
        setOutput(output)
      } else {
        setError(error)
      }
      setIsRunning(false)
    }

    workerRef.current.onerror = (err) => {
      setError('Worker Error: ' + err.message)
      setIsRunning(false)
    }

    workerRef.current.postMessage({ code })
  }

  // Cleanup worker on unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate()
      }
    }
  }, [])

  return (
    <div className="my-6 rounded-lg bg-(--surface) border border-(--border-color) overflow-hidden shadow-2xl">
      <div className="px-4 py-3 bg-(--surface-secondary) border-b border-(--border-color) flex items-center justify-between">
        <div className="flex items-center gap-2">
           <div className={`w-2 h-2 rounded-full ${isRunning ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
           <span className="text-[10px] font-black uppercase tracking-widest text-(--apple-gray)">
             {isRunning ? 'Python Executing (Background)...' : 'Python 3.11 Sandbox'}
           </span>
        </div>
        <Button 
          size="sm" 
          onClick={runCode} 
          disabled={isRunning}
          data-python-run="true"
          aria-label="Run Python code"
          className="h-8 rounded-full bg-(--foreground) text-(--background) hover:opacity-90 text-[10px] font-black uppercase px-4 transition-all shadow-sm active:scale-95"
        >
          {isRunning ? 'Running...' : 'Execute Code'}
        </Button>
      </div>
      <div className="p-5 text-[13px] font-mono text-(--foreground) bg-(--background)/40 max-h-100 overflow-y-auto custom-scrollbar">
        {output && <div className="text-(--apple-blue) mb-3 font-bold uppercase tracking-widest text-[9px] flex items-center gap-2"><CheckCircle2 className="w-3 h-3" /> Console Output:</div>}
        {output && <pre className="whitespace-pre-wrap leading-relaxed opacity-90">{output}</pre>}
        {error && <div className="text-red-500 mb-3 font-bold uppercase tracking-widest text-[9px] flex items-center gap-2"><X className="w-3 h-3" /> Execution Error:</div>}
        {error && <pre className="whitespace-pre-wrap text-red-400 bg-red-500/5 p-3 rounded-lg border border-red-500/10">{error}</pre>}
        {!output && !error && (
          <div className="flex flex-col items-center justify-center py-8 opacity-30">
            <Zap className="w-8 h-8 mb-2" />
            <span className="text-[11px] font-bold uppercase tracking-widest">Background Worker Ready</span>
          </div>
        )}
      </div>
    </div>
  )
}

function Calculator({ initialExpression = '' }: { initialExpression?: string }) {
  const [expression, setExpression] = useState(initialExpression)
  const [result, setResult] = useState<string | null>(null)

  // Auto-calculate on mount or expression change
  useEffect(() => {
    if (expression) {
      try {
        setResult(String(evaluateMathExpression(expression)))
      } catch (e) {
        setResult(null)
      }
    }
  }, [expression])

  const buttons = [
    ['f', '(', ')', 'C'],
    ['7', '8', '9', 'Ã·'],
    ['4', '5', '6', 'Ã—'],
    ['1', '2', '3', '-'],
    ['0', '.', '=', '+']
  ]

  const handleAction = (val: string) => {
    if (val === 'C') {
      setExpression('')
      setResult(null)
    } else if (val === '=') {
      try {
        setResult(String(evaluateMathExpression(expression)))
      } catch (e) {
        setResult('Error')
      }
    } else {
      setExpression(prev => prev + val)
    }
  }

  return (
    <div className="my-8 max-w-sm mx-auto rounded-4xl bg-[#1c1c1e] border border-white/5 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] overflow-hidden">
      <div className="p-6 pb-2">
        <div className="flex items-center gap-2 mb-6 opacity-40">
           <div className="p-1 rounded-md bg-white/10">
              <Activity className="w-3 h-3 text-white" />
           </div>
           <span className="text-[10px] font-bold uppercase tracking-widest text-white">Frow Instruments</span>
        </div>
        
        <div className="flex flex-col items-end min-h-25 justify-center px-2">
           <div className="text-[14px] text-white/40 font-medium mb-1 tracking-tight">{expression || '0'}</div>
           <div className={`text-4xl font-semibold tracking-tighter ${result === 'Error' ? 'text-red-500' : 'text-[#34c759]'} transition-all`}>
              {result !== null ? result : (expression ? '' : '0')}
           </div>
        </div>
      </div>

      <div className="p-4 grid grid-cols-4 gap-2 bg-black/20">
         {buttons.flat().map((btn) => (
           <button
             key={btn}
             onClick={() => handleAction(btn)}
             className={`h-14 rounded-2xl flex items-center justify-center text-lg font-medium transition-all active:scale-90 ${
               btn === '=' ? 'bg-[#34c759] text-white shadow-[0_8px_16px_rgba(52,199,89,0.3)]' :
               ['Ã·', 'Ã—', '-', '+'].includes(btn) ? 'bg-white/10 text-[#34c759] hover:bg-white/20' :
               ['f', '(', ')', 'C'].includes(btn) ? 'bg-white/5 text-white/60 hover:bg-white/10' :
               'bg-white/5 text-white hover:bg-white/10'
             }`}
           >
             {btn}
           </button>
         ))}
      </div>
      
      <div className="p-4 bg-black/40 flex items-center justify-center gap-2 border-t border-white/5 min-h-15">
        {result && result !== 'Error' ? (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2"
          >
             <span className="text-[12px] font-bold text-white/60">Final Result:</span>
             <span className="text-[14px] font-black text-white">{result}</span>
             <div className="w-5 h-5 rounded-full bg-[#34c759] flex items-center justify-center shadow-[0_0_12px_rgba(52,199,89,0.4)]">
                <Check className="w-3 h-3 text-white" />
             </div>
          </motion.div>
        ) : result === 'Error' ? (
          <span className="text-[12px] font-bold text-red-500 uppercase tracking-widest">Invalid Expression</span>
        ) : (
          <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Awaiting Input...</span>
        )}
      </div>
    </div>
  )
}

function Mermaid({ chart }: { chart: string }) {
  const [svg, setSvg] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const render = async () => {
      if (!chart) return
      setError(null)
      setSvg('')
      try {
        mermaid.initialize({ 
          startOnLoad: false, 
          theme: 'dark',
          securityLevel: 'strict',
          fontFamily: 'Inter, system-ui, sans-serif'
        })
        const id = 'mermaid-' + Math.random().toString(36).substring(7)
        
        // --- DEFENSIVE AUTO-FIX ENGINE ---
        let cleanChart = chart.replace(/```mermaid\n?|```/g, '').trim()
        
        // 1. Header Fallback (Default to graph TD if missing)
        const validHeaders = ['graph', 'flowchart', 'sequenceDiagram', 'gantt', 'classDiagram', 'stateDiagram', 'erDiagram', 'journey', 'pie', 'gitGraph', 'mindmap', 'timeline', 'quadrantChart', 'sankey', 'xychart']
        const firstWord = cleanChart.split(/[\s\n]/)[0]
        if (!validHeaders.includes(firstWord)) {
           cleanChart = 'graph TD\n' + cleanChart
        }

        // 2. Fix unquoted labels with special characters (common LLM failure)
        // Matches Node[Label (Text)] and converts to Node["Label (Text)"]
        cleanChart = cleanChart.replace(/([\[\(\{])\s*([^"\]\)\}]*?[\(\)\{\}\[\]].*?)\s*([\]\)\}])/g, '$1"$2"$3')

        // 3. Strip out any trailing junk or comments that might confuse the parser
        cleanChart = cleanChart.split('\n').filter(line => !line.trim().startsWith('```')).join('\n')

        // In strict mode Mermaid sanitizes generated SVG before returning it.
        // Only that sanitized result is passed to the SVG HTML insertion below.
        const { svg: sanitizedSvg } = await mermaid.render(id, cleanChart)
        setSvg(sanitizedSvg)
      } catch (err: any) {
        console.error('Mermaid render error:', err)
        setError('Diagram has a syntax error. I will attempt to re-render in a simpler format next time.')
      }
    }
    render()
  }, [chart])

  if (error) return <div className="p-4 text-xs text-red-500 bg-red-500/10 rounded-xl border border-red-500/20 my-4">{error}</div>
  if (!svg) return <div className="p-4 text-xs text-(--apple-gray) animate-pulse bg-(--surface-secondary) rounded-xl border border-(--border-color) my-4">Drawing diagram...</div>

  return (
    <div 
      className="mermaid-wrapper my-6 p-6 bg-(--surface) rounded-lg border border-(--border-color) flex justify-center overflow-x-auto shadow-xl" 
      dangerouslySetInnerHTML={{ __html: svg }} 
    />
  )
}

function AppleTooltip({ text, children }: { text: string, children: React.ReactNode }) {
  return (
    <div className="group relative">
      {children}
      <AnimatePresence>
        <motion.div 
          initial={{ opacity: 0, y: 10, x: '-50%', scale: 0.95 }}
          whileHover={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          className="absolute bottom-full left-1/2 mb-2 pointer-events-none z-100 opacity-0 group-hover:opacity-100"
        >
          <div className="bg-(--surface-tertiary) border border-(--border-color) px-3 py-1.5 rounded-xl shadow-2xl glass no-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-(--foreground) whitespace-nowrap">{text}</p>
          </div>
          <div className="w-2 h-2 bg-[#18181b] rotate-45 mx-auto -mt-1" />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function LandingPage({ onEnter, onTryDemo, mouseX, mouseY }: { onEnter: () => void, onTryDemo: () => void, mouseX: any, mouseY: any }) {
  const { scrollY } = useScroll()
  const scrollProgress = useTransform(scrollY, [0, 180], [0, 1])
  
  const outerPathLength = useTransform(scrollProgress, [0, 1], [0.5, 1])
  const middlePathLength = useTransform(scrollProgress, [0, 1], [0.5, 1])
  const innerPathLength = useTransform(scrollProgress, [0, 1], [0.5, 1])

  const [isHovered, setIsHovered] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

  useMotionValueEvent(scrollY, "change", (latest) => {
    if (latest > 120) {
      setIsScrolled(true)
    } else {
      setIsScrolled(false)
    }
  })

  const isGlowActive = isHovered || isScrolled

  return (
    <div className="min-h-screen flex flex-col items-center p-6 text-center overflow-hidden relative bg-[#09090b]">
      
      {/* Curoky-inspired Background Accents */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-125 bg-linear-to-b from-purple-500/20 via-magenta-500/5 to-transparent blur-[120px] opacity-50" />
        <div className="absolute top-[10%] left-[10%] w-[30%] aspect-square bg-blue-600/10 rounded-full blur-[140px] animate-pulse" />
        <div className="absolute top-[20%] right-[5%] w-[25%] aspect-square bg-purple-600/10 rounded-full blur-[140px]" />
        
        {/* Subtle Circuit Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay" 
             style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.2) 1px, transparent 0)', backgroundSize: '40px 40px' }} />
      </div>

      {/* Centered Pill Nav */}
      <motion.header 
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed top-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-fit"
      >
        <nav className="flex items-center gap-3 px-2 py-1.5 rounded-full border border-white/10 bg-black/40 backdrop-blur-2xl shadow-2xl">
          <div className="flex items-center gap-2 pl-3 pr-2">
            <Logo className="w-5 h-5 text-white" />
            <span className="text-[13px] font-black tracking-tight text-white">Frow</span>
          </div>
          <div className="h-4 w-px bg-white/20 mx-1"></div>
          <Button variant="ghost" size="sm" onClick={() => window.location.href = '/auth'} className="rounded-full px-6 text-[13px] text-white hover:bg-white/10 border-none">Log In</Button>
          <Button size="sm" onClick={onEnter} className="rounded-full px-8 bg-white text-black text-[13px] font-bold border-none shadow-xl">Get Started</Button>
        </nav>
      </motion.header>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 220 }}
        className="max-w-5xl pt-24 space-y-12 relative z-10"
      >
        {/* Powered by AI Badge */}
        <div className="flex justify-center">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex items-center gap-2.5 px-6 py-2.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-md shadow-xl"
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-white/80">Your Personal Thinking Companion</span>
          </motion.div>
        </div>
        
        <div className="space-y-8">
          <h1 className="text-7xl md:text-[110px] font-black tracking-tighter leading-[0.85] text-white selection:bg-purple-500/30">
            {["Think", "Faster"].map((word, i) => (
              <motion.span 
                key={i}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1, type: "spring", damping: 15 }}
                className="inline-block mr-5 bg-linear-to-b from-white via-white to-white/70 bg-clip-text text-transparent"
              >
                {word}
              </motion.span>
            ))}
            <br/> 
            <motion.span 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6, duration: 1 }}
              className="bg-linear-to-r from-purple-400 via-magenta-400 to-pink-400 bg-clip-text text-transparent"
            >
              with Frow
            </motion.span>
          </h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="text-xl md:text-2xl text-gray-400 font-medium max-w-3xl mx-auto leading-relaxed"
          >
            Unlock your brain's full potential. <br className="hidden md:block" /> 
            Organize ideas, solve complex problems, and get work done instantly.
          </motion.p>
        </div>

        {/* Action Buttons & Arch Portal Container */}
        <motion.div className="relative w-full flex flex-col items-center justify-center pt-2 group">
              {/* Curoky Glowing Arch Architecture (Positioned Behind) */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[15%] w-full h-100 flex items-center justify-center z-0 pointer-events-none scale-110 md:scale-125">
            {/* Semicircle Arcs */}
            <motion.svg 
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              viewBox="0 0 800 800"
              initial="normal"
              animate={isGlowActive ? "hover" : "normal"}
              variants={{
                normal: { scale: 1, y: 0 },
                hover: { scale: 1.05, y: -10 }
              }}
              transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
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
                  normal: { stroke: "rgba(168, 85, 247, 0.45)" },
                  hover: { stroke: "rgba(168, 85, 247, 0.85)" }
                }}
                transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
              />
            </motion.svg>

            <motion.svg 
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              viewBox="0 0 600 600"
              initial="normal"
              animate={isGlowActive ? "hover" : "normal"}
              variants={{
                normal: { scale: 1, y: 0 },
                hover: { scale: 1.10, y: -20 }
              }}
              transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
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
                  normal: { stroke: "rgba(236, 72, 153, 0.35)" },
                  hover: { stroke: "rgba(236, 72, 153, 0.75)" }
                }}
                transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
              />
            </motion.svg>

            <motion.svg 
              onMouseEnter={() => setIsHovered(true)}
              onMouseLeave={() => setIsHovered(false)}
              viewBox="0 0 400 400"
              initial="normal"
              animate={isGlowActive ? "hover" : "normal"}
              variants={{
                normal: { scale: 1, y: 0 },
                hover: { scale: 1.15, y: -30 }
              }}
              transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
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
                  normal: { stroke: "rgba(244, 114, 182, 0.25)" },
                  hover: { stroke: "rgba(244, 114, 182, 0.6)" }
                }}
                transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
              />
            </motion.svg>

            {/* Core Hub Glow */}
            <motion.div 
              initial="normal"
              animate={isGlowActive ? "hover" : "normal"}
              variants={{
                normal: {
                  scale: 1,
                  opacity: 0.8,
                  backgroundColor: "rgba(147, 51, 234, 0.2)",
                },
                hover: {
                  scale: 1.4,
                  opacity: 1,
                  backgroundColor: "rgba(168, 85, 247, 0.4)",
                }
              }}
              transition={{ type: "tween", duration: 0.2, ease: "easeOut" }}
              className="absolute top-1/2 -translate-y-1/2 w-48 h-48 blur-[80px] rounded-full" 
            />
          </div>

          {/* Action Buttons (Positioned in Front with Comfortable Hover Magnet Target) */}
          <motion.div 
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1, type: "spring" }}
            className="flex flex-col md:flex-row items-center justify-center gap-6 relative z-10 px-24 py-16 pointer-events-auto"
          >
            <Button 
              onClick={onEnter} 
              className="w-full md:w-auto px-14 py-8 rounded-full bg-white text-black font-black tracking-tight text-[18px] hover:bg-gray-100 transition-all active:scale-[0.98] shadow-[0_0_50px_rgba(255,255,255,0.2)] border-none"
            >
              Start Thinking Free
            </Button>
            <Button 
              variant="ghost"
              onClick={onTryDemo} 
              className="w-full md:w-auto px-14 py-8 rounded-full bg-white/5 border border-white/10 text-white font-black tracking-tight text-[18px] hover:bg-white/10 transition-all active:scale-[0.98] backdrop-blur-xl"
            >
              See It In Action
            </Button>
          </motion.div>
        </motion.div>
      </motion.div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full py-40 relative z-10">
        {/* Feature Cards with Scroll Animations */}
        {[
          { icon: MapIcon, title: "Never Lose Your Context", desc: "Instantly jump between ideas without losing track. Your thoughts stay perfectly organized.", color: "text-purple-400" },
          { icon: Activity, title: "Solve Problems Instantly", desc: "Built-in interactive tools and execution help you compute answers immediately.", color: "text-magenta-400" },
          { icon: ShieldCheck, title: "Your Data Is Truly Yours", desc: "Everything runs securely. Focus on your work without worrying about privacy.", color: "text-pink-400" }
        ].map((f, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ delay: i * 0.15, type: "spring", damping: 20 }}
            whileHover={{ y: -8, backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(168,85,247,0.3)" }}
            className="p-12 rounded-[48px] bg-white/1 text-left space-y-8 border border-white/5 transition-all duration-500 group cursor-default backdrop-blur-sm"
          >
            <motion.div 
              whileHover={{ rotate: 5, scale: 1.1 }}
              className={`w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors shadow-inner`}
            >
              <f.icon className={`w-8 h-8 ${f.color} transition-all duration-500 group-hover:drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]`} />
            </motion.div>
            <div className="space-y-4">
              <h3 className="text-xl font-black uppercase tracking-[0.2em] text-white/90 group-hover:text-white transition-colors">{f.title}</h3>
              <p className="text-lg text-gray-500 font-medium leading-relaxed group-hover:text-gray-300 transition-colors">{f.desc}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

const ChatInput = memo(({ 
  input, setInput, sendMessage, loading, startVoiceInput, isListening, fileInputRef, imageInputRef, currentChatId, setChatDrafts, isMobile, stopResponding, setAttachedFile
}: any) => {
  const [local, setLocal] = useState(input)
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const attachmentMenuRef = useRef<HTMLDivElement>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0]
      if (file.type.startsWith('image/')) {
        const reader = new FileReader()
        reader.onloadend = () => {
          if (setAttachedFile) {
            setAttachedFile({ name: file.name, content: reader.result as string, type: 'image' })
          }
        }
        reader.readAsDataURL(file)
      }
    } else {
      let url = ''
      const htmlData = e.dataTransfer.getData('text/html')
      if (htmlData) {
        const imgMatch = htmlData.match(/<img[^>]+src="([^">]+)"/)
        if (imgMatch) url = imgMatch[1]
      }
      if (!url) {
        url = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')
      }
      
      if (url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:image/'))) {
        if (url.startsWith('data:image/')) {
          if (setAttachedFile) setAttachedFile({ name: 'Dragged Image', content: url, type: 'image' })
        } else {
          try {
            const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(url)}`
            const res = await fetch(proxyUrl)
            const blob = await res.blob()
            const reader = new FileReader()
            reader.onloadend = () => {
              if (setAttachedFile) {
                setAttachedFile({ name: 'Dragged Image', content: reader.result as string, type: 'image' })
              }
            }
            reader.readAsDataURL(blob)
          } catch (error) {
            console.error("Failed to load dropped URL as image:", error)
            setInput((prev: string) => prev + " " + url)
          }
        }
      }
    }
  }

  useEffect(() => {
    setLocal(input)
  }, [input])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (attachmentMenuRef.current && !attachmentMenuRef.current.contains(event.target as Node)) {
        setShowAttachmentMenu(false)
      }
    }
    if (showAttachmentMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showAttachmentMenu])

  return (
    <div 
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative bg-(--surface) rounded-lg p-2 shadow-xl group-focus-within:ring-1 ring-blue-500/20 transition-all border ${isDragging ? 'border-blue-500 bg-blue-500/5' : 'border-(--border-color)'}`}
    >
       <div ref={attachmentMenuRef} className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-20">
         <Button 
           type="button" 
           variant="ghost" 
           size="icon" 
           className="w-10 h-10 md:w-12 md:h-12 rounded-full text-(--apple-gray) hover:text-(--foreground) hover:bg-(--surface-tertiary) transition-colors" 
           onClick={() => setShowAttachmentMenu(!showAttachmentMenu)}
         >
           <Plus className={`w-5 h-5 md:w-6 md:h-6 transition-transform duration-300 ${showAttachmentMenu ? 'rotate-45 text-white' : ''}`} />
         </Button>
         
         <AnimatePresence>
           {showAttachmentMenu && (
             <motion.div
               initial={{ opacity: 0, y: 10, scale: 0.95 }}
               animate={{ opacity: 1, y: 0, scale: 1 }}
               exit={{ opacity: 0, y: 10, scale: 0.95 }}
               transition={{ duration: 0.15, ease: "easeOut" }}
               className="absolute bottom-full left-0 mb-3 w-48 rounded-2xl bg-[#1c1c1e]/95 backdrop-blur-md border border-white/10 shadow-2xl p-1.5 flex flex-col gap-1 text-white"
             >
               <button
                 type="button"
                 onClick={() => {
                   setShowAttachmentMenu(false)
                   imageInputRef.current?.click()
                 }}
                 className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-left text-sm font-medium transition-colors cursor-pointer"
               >
                 <Camera className="w-4 h-4 text-blue-400" />
                 <span>Choose Photo</span>
               </button>
               <button
                 type="button"
                 onClick={() => {
                   setShowAttachmentMenu(false)
                   fileInputRef.current?.click()
                 }}
                 className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-left text-sm font-medium transition-colors cursor-pointer"
               >
                 <FileText className="w-4 h-4 text-emerald-400" />
                 <span>Choose File / Folder</span>
               </button>
             </motion.div>
           )}
         </AnimatePresence>
       </div>
       <textarea 
         id="chat-input"
         value={local}
         onChange={(e) => {
           setLocal(e.target.value)
           if (currentChatId) {
              setChatDrafts((prev: any) => ({ ...prev, [currentChatId]: e.target.value }))
           }
         }}
         onKeyDown={(e) => {
           if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
             if (!e.shiftKey || (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                if (isMobile) e.currentTarget.blur()
                const toSend = local
                setLocal('')
                setInput('')
                sendMessage(undefined, toSend)
             }
           }
         }}
         rows={1}
         placeholder={loading ? "Generating..." : "Ask anything, run Python, or draw a diagram..."}
         className="w-full pr-28 md:pr-40 py-4 md:py-5 pl-14 md:pl-20 bg-transparent text-base md:text-[17px] outline-none resize-none custom-scrollbar placeholder:text-(--apple-gray) font-medium tracking-tight text-(--foreground) block"
       />
       <div className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
         {loading ? (
           <Button onClick={stopResponding} variant="ghost" size="icon" className="w-10 h-10 md:w-12 md:h-12 rounded-(--radius-pill) bg-(--surface-tertiary) hover:bg-red-500/10 hover:text-red-500 transition-all">
             <Square className="w-4 h-4 md:w-5 md:h-5 fill-current" />
           </Button>
         ) : (
           <>
             {!local.trim() ? (
               <Button
                 type="button"
                 onClick={startVoiceInput}
                 size="icon"
                 className={`w-10 h-10 md:w-12 md:h-12 rounded-(--radius-pill) transition-all border-none ${
                   isListening
                     ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/30'
                     : 'bg-(--apple-blue) text-white shadow-md hover:opacity-80'
                 }`}
               >
                 <Mic className="w-5 h-5 md:w-6 md:h-6" />
               </Button>
             ) : (
               <Button 
                 type="button" 
                 onClick={(e) => {
                   e.preventDefault();
                   const toSend = local;
                   setLocal('');
                   setInput('');
                   sendMessage(undefined, toSend);
                 }} 
                 disabled={!local.trim()} 
                 size="icon" 
                 className="w-10 h-10 md:w-12 md:h-12 rounded-(--radius-pill) bg-(--apple-blue) text-white shadow-lg active:scale-90 disabled:opacity-20 transition-all border-none" 
               >
                 <ArrowRight className="w-5 h-5 md:w-6 md:h-6" />
               </Button>
             )}
           </>
         )}
       </div>
    </div>
  )
})

// ─── MessageBubble ─────────────────────────────────────────────────────────
// Defined at MODULE level (outside ChatPage) so its identity is stable.
// Memoized so it only re-renders when its own props change, not on every
// parent scroll/state update. This eliminates the "table blinking" flicker.
const MessageBubble = memo(function MessageBubble({
  msg,
  isLast,
  loading,
  isEditing,
  editValue,
  setEditValue,
  cancelEdit,
  submitEdit,
  handleEditMessage,
  copyToClipboard,
  exportAsImage,
  onRegenerate,
  isMobile,
  highlightedAnchor,
  savedMemoryMsgId,
  bookmarkedMessages,
  markdownComponents,
  cleanContent,
}: any) {
  const isHighlighted = highlightedAnchor === msg.id

  return (
    <div
      id={`msg-${msg.id}`}
      data-context-message="true"
      data-message-id={msg.id}
      data-message-role={msg.role}
      className={`group relative ${
        isHighlighted ? 'p-4 -m-4 rounded-2xl bg-blue-500/5 ring-1 ring-blue-500/20' : ''
      } transition-colors duration-700`}
    >
      {msg.role === 'assistant' ? (
        <div className="w-10 h-10 rounded-xl shrink-0 overflow-hidden relative border border-white/10 shadow-lg">
          <img src="/Frow.svg" alt="Frow" className="w-full h-full object-contain" />
        </div>
      ) : (
        <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 shadow-lg bg-(--surface) text-(--apple-gray)">
          <Plus className="w-5 h-5 rotate-45" />
        </div>
      )}
      <div className="flex-1 space-y-4 min-w-0 overflow-hidden">
        <div
          className={`p-6 md:p-8 rounded-lg bg-(--surface) shadow-xl relative overflow-hidden border border-white/5 ${
            msg.role === 'assistant' ? 'ring-1 ring-blue-500/10' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-[13px] tracking-tight text-(--apple-gray) pt-1">
                {msg.role === 'assistant' ? 'Assistant' : 'You'}
              </span>
              <AnimatePresence>
                {savedMemoryMsgId === msg.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8, x: -10 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20"
                  >
                    <Check className="w-3 h-3 text-blue-500" />
                    <span className="text-[8px] font-black uppercase tracking-widest text-blue-500 pt-px">Saved</span>
                  </motion.div>
                )}
                {bookmarkedMessages?.has(msg.id) && (
                  <span aria-label="Saved response" title="Saved response" className="text-amber-400">
                    <Star className="w-3 h-3" fill="currentColor" />
                  </span>
                )}
              </AnimatePresence>
            </div>
            <div className={`flex items-center gap-1 transition-opacity ${isMobile ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
              {msg.role === 'user' && (
                <Button variant="ghost" size="icon" title="Edit" className="w-8 h-8 text-gray-500 hover:text-white" onClick={() => handleEditMessage(msg)}><Edit2 className="w-3.5 h-3.5" /></Button>
              )}
              <Button variant="ghost" size="icon" title="Copy" className="w-8 h-8 text-gray-500 hover:text-white" onClick={() => copyToClipboard(msg.content)}><Copy className="w-3.5 h-3.5" /></Button>
              <Button variant="ghost" size="icon" title="Export Image" className="w-8 h-8 text-gray-500 hover:text-white" onClick={() => exportAsImage(msg.id)}><Camera className="w-3.5 h-3.5" /></Button>
              {msg.role === 'assistant' && (
                <Button variant="ghost" size="icon" title="Regenerate" className="w-8 h-8 text-gray-500 hover:text-white" onClick={onRegenerate}><RefreshCw className="w-3.5 h-3.5" /></Button>
              )}
            </div>
          </div>

          {isEditing ? (
            <div className="space-y-4">
              <textarea
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-sm font-medium outline-none focus:border-blue-500/50 min-h-25 resize-none"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={cancelEdit} className="text-[10px] font-bold uppercase tracking-widest px-4">Cancel</Button>
                <Button size="sm" onClick={() => submitEdit(msg.id)} className="bg-blue-600 hover:bg-blue-500 text-[10px] font-bold uppercase tracking-widest px-6 shadow-lg shadow-blue-500/20">Save &amp; Resend</Button>
              </div>
            </div>
          ) : (
            <div className={`text-(--foreground) leading-relaxed text-lg prose prose-lg max-w-none prose-pre:rounded-md prose-code:text-(--apple-blue) wrap-break-word overflow-x-hidden min-w-0 selection:bg-blue-500/40 dark:prose-invert ${
              msg.role === 'assistant' && loading && isLast ? 'typing-cursor' : ''
            }`}>
              {msg.content === '' && loading ? (
                <div className="flex items-center gap-4 py-3">
                  <motion.div
                    animate={{ rotate: [-8, 8, -8], y: [-3, 3, -3] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-10 h-10 shrink-0"
                  >
                    <img src="/Frow.svg" alt="Thinking..." className="w-full h-full object-contain" />
                  </motion.div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className="text-[11px] font-bold text-(--apple-gray) tracking-wide">Frow is thinking...</span>
                  </div>
                </div>
              ) : (
                <ReactMarkdown
                  remarkPlugins={[remarkGfm, remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                  components={markdownComponents}
                >
                  {cleanContent}
                </ReactMarkdown>
              )}

              {/* Images */}
              {msg.images && msg.images.length > 0 && (
                <div className="mt-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                  <div className="flex items-center gap-3 mb-2 px-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">Verified Visual Assets</span>
                  </div>
                  <div className="flex flex-col gap-12">
                    {msg.images.map((img: any, idx: number) => {
                      const aspectRatio = img.width && img.height ? img.width / img.height : 16/10;
                      const maxWidth = img.width ? `${Math.min(img.width, 1200)}px` : '100%';
                      return (
                        <div
                          key={idx}
                          style={{ maxWidth }}
                          className="group/img relative rounded-3xl overflow-hidden border border-(--border-color) bg-(--surface) shadow-2xl transition-all duration-500 hover:border-blue-500/40 hover:shadow-blue-500/20 mx-auto w-full"
                        >
                          <div className="relative overflow-hidden bg-(--surface-secondary)" style={{ aspectRatio: aspectRatio.toString() }}>
                            <img
                              src={typeof img === 'string' && img.startsWith('data:') ? img : `/api/proxy-image?url=${encodeURIComponent(img.url || img)}`}
                              alt={img.alt || 'Attached image'}
                              className="w-full h-full object-cover transition-all duration-1000 group-hover/img:scale-105"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover/img:opacity-60 transition-opacity" />
                            <div className="absolute bottom-0 inset-x-0 p-8 flex flex-col gap-2 translate-y-2 group-hover/img:translate-y-0 transition-transform">
                              <p className="text-[14px] font-black uppercase tracking-[0.2em] text-white drop-shadow-2xl line-clamp-2">{img.alt}</p>
                              <div className="flex items-center justify-between mt-2 border-t border-white/10 pt-4">
                                <span className="text-[10px] font-bold text-white/60 uppercase tracking-widest">{img.attribution || 'Visual Resource'}</span>
                                <div className="flex gap-2">
                                  <button type="button" onClick={() => {
                                      const chatInput = document.getElementById('chat-input') as HTMLTextAreaElement;
                                      if (chatInput) {
                                          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
                                          nativeInputValueSetter?.call(chatInput, "generate an image of " + (img.alt || ''));
                                          const ev = new Event('input', { bubbles: true });
                                          chatInput.dispatchEvent(ev);
                                          chatInput.focus();
                                      }
                                  }} className="text-[10px] font-black text-blue-400 hover:text-white transition-colors uppercase tracking-widest flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-sm cursor-pointer">
                                    Edit <Edit3 className="w-3 h-3" />
                                  </button>
                                  <button type="button" onClick={async () => {
                                      try {
                                        const imageUrl = typeof img === 'string' && img.startsWith('data:') ? img : `/api/proxy-image?url=${encodeURIComponent(img.url || img)}`;
                                        const res = await fetch(imageUrl);
                                        const blob = await res.blob();
                                        const blobUrl = URL.createObjectURL(blob);
                                        const a = document.createElement('a');
                                        a.href = blobUrl;
                                        a.download = `frow-image-${Date.now()}.png`;
                                        a.click();
                                        URL.revokeObjectURL(blobUrl);
                                      } catch (e) { console.error('Download failed', e) }
                                  }} className="text-[10px] font-black text-blue-400 hover:text-white transition-colors uppercase tracking-widest flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-sm cursor-pointer">
                                    Download <Download className="w-3 h-3" />
                                  </button>
                                  <a href={img.source} target="_blank" rel="noopener noreferrer" className="text-[10px] font-black text-blue-400 hover:text-white transition-colors uppercase tracking-widest flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-sm">
                                    Source <ExternalLink className="w-3 h-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

function ShieldCheck(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

// Types
export type Message = {
  id: string
  chat_id: string
  role: 'user' | 'assistant'
  content: string
  created_at: string
  images?: any[]
}

export type Chat = {
  id: string
  title: string
  created_at: string
}

export type Prompt = {
  id: string
  title: string
  template: string
}

function ModelSelector({ selectedModel, onSelectModel }: { selectedModel: string, onSelectModel: (m: any) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const current = AI_MODELS.find(m => m.id === selectedModel) || AI_MODELS[0]

  return (
    <div className="relative mt-4 flex items-center" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2.5 bg-(--surface-secondary) border border-(--border-color) hover:border-blue-500/30 hover:bg-(--surface-tertiary) rounded-full px-4 py-1.5 transition-all shadow-sm group"
      >
        <div className={`flex items-center justify-center ${current.bg} w-6 h-6 rounded-full`}>
           <current.icon className={`w-3.5 h-3.5 ${current.color}`} />
        </div>
        <span className="text-[13px] font-bold text-(--foreground) tracking-tight">{current.name}</span>
        <ChevronDown className={`w-4 h-4 text-(--apple-gray) transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="absolute left-0 bottom-full mb-2 w-70 bg-[#1c1c1e] dark:bg-[#1c1c1e] border border-white/10 rounded-3xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] overflow-hidden z-50 p-2 backdrop-blur-xl"
          >
            <div className="px-3 py-3 flex items-center gap-2 border-b border-white/5 mb-2">
               <Activity className="w-3.5 h-3.5 text-white/40" />
               <span className="text-[10px] font-black uppercase tracking-widest text-white/40">AI Model Engine</span>
            </div>
            <div className="space-y-1">
              {AI_MODELS.map(model => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => { onSelectModel(model.id); setIsOpen(false); }}
                  className={`w-full flex items-center justify-between p-3 rounded-2xl transition-all ${selectedModel === model.id ? 'bg-white/10 shadow-sm' : 'border border-transparent hover:bg-white/5'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${model.bg.replace('10', '20')}`}>
                      <model.icon className={`w-4.5 h-4.5 ${model.color}`} />
                    </div>
                    <span className={`text-[13px] font-bold ${selectedModel === model.id ? 'text-white' : 'text-white/80'}`}>{model.name}</span>
                  </div>
                  {selectedModel === model.id && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Stable helper — defined at module level so its identity never changes
const cleanDisplayContent = (content: string) => {
  return content
    .replace(/\[METADATA\][\s\S]*?\[\/METADATA\]/g, '') // Clean visual metadata
    .replace(/\[MEMORY_(ADD|LEARNED|EDIT|DELETE):.*?\]/gi, '')
    .replace(/\n[a-z]+\|.*$/i, '')
    .trim()
}

export default function ChatPage() {

  const [chats, setChats] = useState<Chat[]>([])
  // currentChatId starts null — no chat is auto-selected on app open.
  // A chat is only created when the user sends their first prompt (via createNewChat on sendMessage or the New Chat button).
  const [currentChatId, setCurrentChatId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetchingMessages, setFetchingMessages] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isNavOpen, setIsNavOpen] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [isGuest, setIsGuest] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showPrompts, setShowPrompts] = useState(false)
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [selectedModel, setSelectedModel] = useState<ModelId>('auto')

  // Load user's model preference from profile
  useEffect(() => {
    const loadModelPreference = async () => {
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('preferred_model')
          .eq('id', user.id)
          .maybeSingle()

        if (profile?.preferred_model) {
          // Remap obsolete model IDs that were saved before a model migration.
          // Any ID not in AI_MODELS falls back to 'auto' to prevent
          // "Provider not available for explicitly selected model" errors.
          const OBSOLETE_MODEL_MAP: Record<string, ModelId> = {
            'gemini-2.0-flash-exp': 'gemini-2.5-flash',
            'gemini-2.0-flash':     'gemini-2.5-flash',
            'gemini-1.5-flash':     'gemini-2.5-flash',
            'gemini-1.5-pro':       'gemini-2.5-flash',
          };
          const saved = profile.preferred_model as string;
          const validIds = AI_MODELS.map(m => m.id as string);
          const remapped = OBSOLETE_MODEL_MAP[saved];
          const resolved: ModelId = remapped
            ? remapped
            : validIds.includes(saved)
              ? (saved as ModelId)
              : 'auto';
          setSelectedModel(resolved);
        }
      }
    }
    loadModelPreference()
  }, [user])

  // One-time migration: move legacy localStorage BYOK keys into the encrypted
  // server vault, then clear them from the browser. Only clears localStorage when
  // every key upload succeeds, so a failed upload can be retried next load.
  useEffect(() => {
    if (!user) return
    const legacyRaw = localStorage.getItem('Frow_keys')
    if (!legacyRaw) return

    let cancelled = false
    const migrate = async () => {
      let allSucceeded = true
      try {
        const normalized = normalizeByokKeys(JSON.parse(legacyRaw))
        if (normalized) {
          for (const provider of ['groq', 'gemini', 'openai'] as const) {
            const key = normalized[provider]
            if (!key) continue
            const res = await fetch('/api/byok', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ provider, key }),
            })
            if (!res.ok) allSucceeded = false
          }
        }
      } catch {
        allSucceeded = false
      }
      if (!cancelled && allSucceeded) {
        localStorage.removeItem('Frow_keys')
      }
    }
    migrate()
    return () => {
      cancelled = true
    }
  }, [user])

  // Save model preference when changed
  const handleModelChange = async (model: ModelId) => {
    setSelectedModel(model)
    if (user) {
      await supabase
        .from('profiles')
        .update({ preferred_model: model })
        .eq('id', user.id)
    }
  }
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null)
  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [onboardingStep, setOnboardingStep] = useState<number>(-1)
  const [mascotMessage, setMascotMessage] = useState<string | null>(null)
  const prevLoadingRef = useRef(false)
  const titleRequestsRef = useRef(new Set<string>())

  // Show mascot celebration toast when AI finishes a long response
  useEffect(() => {
    if (prevLoadingRef.current && !loading) {
      const lastMsg = messages[messages.length - 1]
      if (lastMsg?.role === 'assistant' && lastMsg.content.length > 400) {
        const celebrations = [
          "Done! Hope that helps ðŸŽ¯",
          "All yours â€” let me know what you think!",
          "Finished! That was a meaty one.",
          "Ready! Anything else you need?",
        ]
        setMascotMessage(celebrations[Math.floor(Math.random() * celebrations.length)])
        setTimeout(() => setMascotMessage(null), 3500)
      }
    }
    prevLoadingRef.current = loading
  }, [loading])
  const [showBigSignup, setShowBigSignup] = useState(false)
  const [editingTitle, setEditingTitle] = useState('')
  const [isMobile, setIsMobile] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system')
  const [isDemo, setIsDemo] = useState(false)
  const [demoSidebarItems, setDemoSidebarItems] = useState(DEMO_SIDEBAR_ITEMS)
  const [showDemoTooltip, setShowDemoTooltip] = useState(false)
  const [demoInteractionCount, setDemoInteractionCount] = useState(0)
  const [showConversionModal, setShowConversionModal] = useState(false)
  
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX)
      mouseY.set(e.clientY)
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [mouseX, mouseY])

  // Initial load
  useEffect(() => {
    const savedTheme = localStorage.getItem('Frow_theme') as any
    if (savedTheme) setTheme(savedTheme)
  }, [])

  // Apply and Persist
  useEffect(() => {
    localStorage.setItem('Frow_theme', theme)
    window.dispatchEvent(new Event('theme-changed'))
  }, [theme])
  const [isPublic, setIsPublic] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [wowPhase, setWowPhase] = useState(false)
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [highlightedAnchor, setHighlightedAnchor] = useState<string | null>(null)
  
  const [profileMemories, setProfileMemories] = useState<string[]>([])
  const [attachedFile, setAttachedFile] = useState<{ name: string, content: string, type?: string } | null>(null)
  const [isListening, setIsListening] = useState(false)
  
  // Phase 1 Sidebar States
  const [sidebarSearch, setSidebarSearch] = useState('')
  const [bookmarkedMessages, setBookmarkedMessages] = useState<Set<string>>(new Set())

  // Phase 4 Workspace States
  const [chatSearch, setChatSearch] = useState('')

  // Phase 6 Chat Map
  const [sidebarMode, setSidebarMode] = useState<'flow' | 'map' | 'saved'>('flow')
  const [savedResponses, setSavedResponses] = useState<Array<Message & { chatTitle: string }>>([])
  const [savedResponsesLoading, setSavedResponsesLoading] = useState(false)
  const [savedResponsesError, setSavedResponsesError] = useState<string | null>(null)
  const [savedRefreshToken, setSavedRefreshToken] = useState(0)
  const [pendingSavedMessageId, setPendingSavedMessageId] = useState<string | null>(null)

  const [savedMemoryMsgId, setSavedMemoryMsgId] = useState<string | null>(null)

  // Shortcut state
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null)
  const [frowContextMenu, setFrowContextMenu] = useState<FrowContextMenuState>(null)
  const [pinnedChatIds, setPinnedChatIds] = useState<Set<string>>(new Set())
  const [archivedChatIds, setArchivedChatIds] = useState<Set<string>>(new Set())
  const [showArchivedChats, setShowArchivedChats] = useState(false)
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({})
  const [chatScrolls, setChatScrolls] = useState<Record<string, number>>({})
  const [showJumpToBottom, setShowJumpToBottom] = useState(false)
  const [isSharedRecently, setIsSharedRecently] = useState(false)
  const [hasDiscoveredSidebar, setHasDiscoveredSidebar] = useState(true)
  const [activeSidebarMsgId, setActiveSidebarMsgId] = useState<string | null>(null)

  useEffect(() => {
    if (currentChatId) {
       setInput(chatDrafts[currentChatId] || '')
       setTimeout(() => {
         const container = document.getElementById('chat-messages-container')
         if (container && chatScrolls[currentChatId] !== undefined) {
           container.scrollTop = chatScrolls[currentChatId]
         }
       }, 50)
    }
  }, [currentChatId])

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const userScrolledUpRef = useRef(false)
  const [showLanding, setShowLanding] = useState(true)
  const [hasInteracted, setHasInteracted] = useState(false)

  // Hide landing page immediately for signed-in users; wait for chats only for guests
  useEffect(() => {
    if (user) setShowLanding(false)
    else if (chats.length > 0) setShowLanding(false)
  }, [user, chats])
  const abortControllerRef = useRef<AbortController | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const skipFetchRef = useRef(false)
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const { toast } = useToast()

  // â”€â”€ Shortcuts â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const { shortcuts, updateShortcut, resetShortcuts, getShortcutLabel } = useShortcuts({
    newChat:       () => createNewChat(),
    sendMessage:   () => sendMessage(),
    stopResponse:  () => stopResponding(),
    toggleNav:     () => setIsNavOpen(p => !p),
    toggleSidebar: () => setIsSidebarOpen(p => !p),
    focusSearch:   () => { setIsNavOpen(true); setTimeout(() => document.getElementById('chat-search')?.focus(), 100) },
    openSettings:  () => setShowSettings(true),
    openPrompts:   () => setShowPrompts(true),
    shareChat:     () => currentChatId && shareChat(),
    attachFile:    () => fileInputRef.current?.click(),
  })

  const openContextMenu = useCallback((e: React.MouseEvent, id: ShortcutId) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, shortcutId: id, label: SHORTCUT_LABELS[id] })
  }, [])

  useEffect(() => {
    if (!user?.id) {
      setPinnedChatIds(new Set())
      setArchivedChatIds(new Set())
      return
    }
    try {
      setPinnedChatIds(new Set(JSON.parse(localStorage.getItem(`Frow_pinned_chats_${user.id}`) || '[]')))
      setArchivedChatIds(new Set(JSON.parse(localStorage.getItem(`Frow_archived_chats_${user.id}`) || '[]')))
    } catch {
      setPinnedChatIds(new Set())
      setArchivedChatIds(new Set())
    }
  }, [user?.id])

  const togglePinnedChat = (chatId: string) => {
    setPinnedChatIds(previous => {
      const next = new Set(previous)
      if (next.has(chatId)) next.delete(chatId)
      else next.add(chatId)
      if (user?.id) localStorage.setItem(`Frow_pinned_chats_${user.id}`, JSON.stringify([...next]))
      return next
    })
  }

  const toggleArchivedChat = (chatId: string) => {
    setArchivedChatIds(previous => {
      const next = new Set(previous)
      if (next.has(chatId)) next.delete(chatId)
      else next.add(chatId)
      if (user?.id) localStorage.setItem(`Frow_archived_chats_${user.id}`, JSON.stringify([...next]))
      return next
    })
  }

  const focusComposerWith = (text: string) => {
    setInput(current => current.trim() ? `${current.trim()}\n\n${text}` : text)
    window.setTimeout(() => document.getElementById('chat-input')?.focus(), 0)
  }

  const openFrowContextMenu = (
    event: React.MouseEvent,
    label: string,
    items: FrowContextMenuItem[]
  ) => {
    event.preventDefault()
    event.stopPropagation()
    setFrowContextMenu({ point: { x: event.clientX, y: event.clientY }, label, items })
  }

  const handleFrowContextMenu = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return
    const target = event.target instanceof HTMLElement ? event.target : null
    if (!target || target.closest('[role="menu"]')) return

    // Keep the browser's edit menu intact for inputs, textareas, and contenteditable controls.
    if (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return

    const chatTarget = target.closest<HTMLElement>('[data-context-chat-id]')
    if (chatTarget) {
      if (isDemo) return
      const chat = chats.find(item => item.id === chatTarget.dataset.contextChatId)
      if (!chat) return
      const chatId = chat.id
      const archived = archivedChatIds.has(chatId)
      const pinned = pinnedChatIds.has(chatId)
      openFrowContextMenu(event, `Actions for ${chat.title}`, [
        { label: 'Rename', icon: Edit2, onSelect: () => { setEditingChatId(chatId); setEditingTitle(chat.title) } },
        { label: pinned ? 'Unpin' : 'Pin', icon: pinned ? PinOff : Pin, onSelect: () => togglePinnedChat(chatId) },
        { label: archived ? 'Restore from archive' : 'Archive', icon: Archive, onSelect: () => toggleArchivedChat(chatId) },
        { label: 'Delete', icon: Trash2, separatorBefore: true, onSelect: () => {
          if (window.confirm(`Delete “${chat.title}” and its messages? This cannot be undone.`)) void deleteChat(chatId)
        } },
      ])
      return
    }

    const fileTarget = target.closest('[data-context-file]')
    if (fileTarget && attachedFile) {
      const file = attachedFile
      const runFilePrompt = (instruction: string) => sendMessage(undefined, `${instruction}\n\nFile: ${file.name}`)
      openFrowContextMenu(event, `Actions for ${file.name}`, [
        { label: 'Analyze file', icon: FileSearch, onSelect: () => runFilePrompt('Analyze the attached file. Identify its purpose, structure, key details, and notable issues.') },
        { label: 'Summarize', icon: TextSearch, onSelect: () => runFilePrompt('Summarize the attached file, focusing on its main points.') },
        { label: 'Extract text', icon: ClipboardCopy, onSelect: () => runFilePrompt('Extract the readable text from the attached file and return it faithfully.') },
        { label: 'Ask Frow about this file', icon: MessageSquarePlus, separatorBefore: true, onSelect: () => focusComposerWith(`About ${file.name}: `) },
      ])
      return
    }

    const codeTarget = target.closest<HTMLElement>('[data-context-code]')
    if (codeTarget) {
      const codeElement = codeTarget.querySelector('code')
      const selection = window.getSelection()
      const selectionRange = selection?.rangeCount ? selection.getRangeAt(0) : null
      const selectionIsInCode = Boolean(selectionRange && codeTarget.contains(selectionRange.commonAncestorContainer))
      const code = (selectionIsInCode ? selection?.toString().trim() : '') || codeElement?.textContent || ''
      if (!code.trim()) return
      const language = codeTarget.dataset.codeLanguage || 'text'
      const codePrompt = (instruction: string) => sendMessage(undefined, `${instruction}\n\n\`\`\`${language}\n${code}\n\`\`\``)
      const items: FrowContextMenuItem[] = [
        { label: 'Copy code', icon: ClipboardCopy, onSelect: () => copyToClipboard(code) },
        { label: 'Explain code', icon: Code2, separatorBefore: true, onSelect: () => codePrompt('Explain what this code does, step by step.') },
        { label: 'Find bugs', icon: Bug, onSelect: () => codePrompt('Review this code for bugs and explain any fixes.') },
        { label: 'Optimize code', icon: WandSparkles, onSelect: () => codePrompt('Improve the performance and clarity of this code while preserving its behavior.') },
        { label: 'Add comments', icon: MessageSquare, onSelect: () => codePrompt('Add concise, useful comments to this code and return the complete commented code.') },
        { label: 'Convert language…', icon: Languages, onSelect: () => focusComposerWith(`Convert this ${language} code to [target language]:\n\n\`\`\`${language}\n${code}\n\`\`\`\n\nTarget language: `) },
      ]
      if ((language === 'python' || language === 'py') && codeTarget.querySelector('[data-python-run]')) {
        items.push({ label: 'Run code', icon: Play, separatorBefore: true, onSelect: () => codeTarget.querySelector<HTMLButtonElement>('[data-python-run]')?.click() })
      }
      openFrowContextMenu(event, `${language} code actions`, items)
      return
    }

    const selectedText = window.getSelection()?.toString().trim()
    if (selectedText) {
      const withSelection = (instruction: string) => sendMessage(undefined, `${instruction}\n\nSelected text:\n${selectedText}`)
      openFrowContextMenu(event, 'Actions for selected text', [
        { label: 'Ask Frow', icon: MessageSquarePlus, onSelect: () => focusComposerWith(`Use this selected text as context:\n\n${selectedText}\n\nQuestion: `) },
        { label: 'Explain', icon: HelpCircle, onSelect: () => withSelection('Explain the selected text in clear, simple terms.') },
        { label: 'Summarize', icon: TextSearch, onSelect: () => withSelection('Summarize the selected text.') },
        { label: 'Rewrite', icon: WandSparkles, onSelect: () => withSelection('Rewrite the selected text for clarity and flow while preserving its meaning.') },
        { label: 'Translate to English', icon: Languages, onSelect: () => withSelection('Translate the selected text into English.') },
        { label: 'Copy', icon: ClipboardCopy, separatorBefore: true, onSelect: () => copyToClipboard(selectedText) },
      ])
      return
    }

    const messageTarget = target.closest<HTMLElement>('[data-context-message]')
    if (messageTarget?.dataset.messageRole === 'assistant') {
      const message = messages.find(item => item.id === messageTarget.dataset.messageId)
      if (!message || typeof message.content !== 'string') return
      const plainText = messageTarget.querySelector('.prose')?.textContent?.trim() || message.content
      const messageIndex = messages.findIndex(item => item.id === message.id)
      const promptWithResponse = (instruction: string) => sendMessage(undefined, `${instruction}\n\nAssistant response:\n${message.content}`)
      openFrowContextMenu(event, 'Assistant response actions', [
        { label: 'Copy response', icon: Copy, onSelect: () => copyToClipboard(plainText) },
        { label: 'Copy as Markdown', icon: ClipboardCopy, onSelect: () => copyToClipboard(message.content) },
        { label: 'Explain further', icon: HelpCircle, separatorBefore: true, onSelect: () => promptWithResponse('Explain this response in more detail.') },
        { label: 'Summarize response', icon: TextSearch, onSelect: () => promptWithResponse('Summarize this response.') },
        { label: 'Regenerate response', icon: RefreshCw, separatorBefore: true, onSelect: () => sendMessage(undefined, messages[messageIndex - 1]?.content || 'Regenerate the response.') },
        { label: 'Continue from here', icon: ArrowRight, onSelect: () => promptWithResponse('Continue from where this response leaves off.') },
        { label: bookmarkedMessages.has(message.id) ? 'Remove saved response' : 'Save response', icon: Bookmark, separatorBefore: true, onSelect: () => { void toggleBookmark(message.id) } },
      ])
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    // Reset input so same file can be re-attached
    e.target.value = ''

    const MAX_SIZE = 2 * 1024 * 1024 // 2MB
    if (file.size > MAX_SIZE) {
      toast("File too large. Max 2MB.", "error")
      return
    }

    const textTypes = [
      'text/plain', 'text/markdown', 'text/csv', 'text/html',
      'application/json', 'application/xml', 'text/xml',
      'application/javascript', 'text/javascript',
    ]
    const isText = textTypes.includes(file.type) || /\.(txt|md|csv|json|xml|html|js|ts|py|java|c|cpp|cs|go|rs|rb|php|yaml|yml|toml|ini|env|sh|bat|sql)$/i.test(file.name)
    const isImage = file.type.startsWith('image/')

    if (isText) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = event.target?.result as string
        setAttachedFile({ name: file.name, content, type: 'text' })
        toast(`"${file.name}" attached`, "success")
      }
      reader.readAsText(file)
    } else if (isImage) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const content = event.target?.result as string
        setAttachedFile({ name: file.name, content, type: 'image' })
        toast(`Image "${file.name}" attached`, "success")
      }
      reader.readAsDataURL(file)
    } else if (file.type === 'application/pdf') {
      // Read PDF as array buffer and extract raw text naively
      const reader = new FileReader()
      reader.onload = async (event) => {
        try {
          const buffer = event.target?.result as ArrayBuffer
          const bytes = new Uint8Array(buffer)
          // Naive extraction: pull ASCII text runs from the PDF binary
          let text = ''
          for (let i = 0; i < bytes.length - 1; i++) {
            const b = bytes[i]
            if ((b >= 32 && b <= 126) || b === 10 || b === 13) {
              text += String.fromCharCode(b)
            } else {
              text += ' '
            }
          }
          // Collapse whitespace and filter garbage
          const cleaned = text
            .replace(/[ \t]{3,}/g, '  ')
            .replace(/\n{4,}/g, '\n\n')
            .replace(/[^ -~\n\r]{2,}/g, ' ')
            .slice(0, 50000) // Cap at ~50k chars
          setAttachedFile({ name: file.name, content: `[Extracted from PDF â€” layout may differ]\n${cleaned}` })
          toast(`"${file.name}" attached (PDF text extracted)`, "success")
        } catch (err) {
          toast("Could not read PDF. Try a text file instead.", "error")
        }
      }
      reader.readAsArrayBuffer(file)
    } else {
      toast("Unsupported file type. Attach a text, code, CSV, JSON, or PDF file.", "error")
    }
  }

  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast("Voice input not supported in this browser. Try Chrome.", "error")
      return
    }
    if (isListening) return
    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.continuous = false
    setIsListening(true)
    recognition.start()
    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((r: any) => r[0].transcript)
        .join('')
      setInput(transcript)
    }
    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)
  }

  const fetchProfile = async (uid: string) => {
    const { data } = await supabase.from('profiles').select('ai_memory').eq('id', uid).maybeSingle()
    if (data) {
       let mems: string[] = []
       try {
          if (Array.isArray(data.ai_memory)) mems = data.ai_memory
          else if (typeof data.ai_memory === 'string') mems = JSON.parse(data.ai_memory)
       } catch (e) { }
       setProfileMemories(Array.isArray(mems) ? mems : [])
    }
  }

  // Load persistence
  useEffect(() => {
    const checkUser = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          setIsGuest(true)
        } else {
          setIsGuest(false)
          setUser(user)
          fetchChats(user.id)
          fetchPrompts(user.id)
          fetchProfile(user.id)

          // Track return visit or google login completion
          const sessionKey = `Frow_session_${new Date().toISOString().split('T')[0]}`
          const sessionTracked = sessionStorage.getItem(sessionKey)

          if (!sessionTracked) {
            trackEvent('return_visit', { userId: user.id })
            sessionStorage.setItem(sessionKey, 'true')
          }

          if (localStorage.getItem('google_login_pending')) {
            trackEvent('google_login_completed', { userId: user.id })
            localStorage.removeItem('google_login_pending')
          }
        }
        if (typeof window !== 'undefined') {
          setHasDiscoveredSidebar(!!localStorage.getItem('Frow_sidebar_discovered'))
        }
      } finally {
        setAuthChecked(true)
      }
    }
    checkUser()

    // Trigger onboarding for new guests
    const hasSeenOnboarding = localStorage.getItem('Frow_onboarding_shown')
    if (!user && !hasSeenOnboarding) {
        setTimeout(() => {
          setOnboardingStep(0)
          trackEvent('tutorial_started')
        }, 1500)
    }

    const checkMobile = () => {
      const mobile = window.innerWidth < 1024
      setIsMobile(mobile)
      setIsNavOpen(!mobile)
      setIsSidebarOpen(!mobile)
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)

    // Handle viral prompt import
    const searchParams = new URLSearchParams(window.location.search)
    const sharedPrompt = searchParams.get('prompt')
    if (sharedPrompt) {
      setInput(sharedPrompt)
      toast("Prompt imported successfully", "success")
      // Clear URL
      window.history.replaceState({}, '', '/')
    }

    return () => {
      window.removeEventListener('resize', checkMobile)
    }
  }, [])

  useEffect(() => {
    if (currentChatId && user && !isDemo) {
      if (!skipFetchRef.current) {
        fetchMessages(currentChatId)
      }
      skipFetchRef.current = false // Reset for next selection

      let cancelled = false
      void supabase
        .from('saved_responses')
        .select('message_id')
        .eq('user_id', user.id)
        .eq('chat_id', currentChatId)
        .then(({ data, error }) => {
          if (cancelled) return
          if (error) {
            console.error('Could not load saved responses for chat:', error)
            setBookmarkedMessages(new Set())
            return
          }
          setBookmarkedMessages(new Set((data || []).map(row => row.message_id)))
        })
      return () => { cancelled = true }
    } else if (isDemo) {
      setBookmarkedMessages(new Set())
    } else if (!isDemo) {
      setMessages([])
      setBookmarkedMessages(new Set())
    }
  }, [currentChatId, isDemo, user?.id, supabase])

  useEffect(() => {
    if (!user?.id) return
    const migrationMarker = `Frow_bookmarks_migrated_${user.id}`
    if (localStorage.getItem(migrationMarker)) return

    let cancelled = false
    const migrateLegacyBookmarks = async () => {
      const prefix = 'Frow_bookmarks_'
      const legacyKeys = Object.keys(localStorage).filter(key => key.startsWith(prefix))
      if (legacyKeys.length === 0) {
        localStorage.setItem(migrationMarker, 'true')
        return
      }

      const refs = legacyKeys.flatMap(key => {
        try {
          const ids: unknown = JSON.parse(localStorage.getItem(key) || '[]')
          const chatId = key.slice(prefix.length)
          return Array.isArray(ids)
            ? ids.filter((id): id is string => typeof id === 'string').map(id => ({ id, chatId }))
            : []
        } catch {
          return []
        }
      })
      const messageIds = [...new Set(refs.map(item => item.id))]
      if (messageIds.length === 0) {
        localStorage.setItem(migrationMarker, 'true')
        return
      }

      const { data: messagesToMigrate, error: messagesError } = await supabase
        .from('messages')
        .select('id, chat_id, role')
        .in('id', messageIds)
      if (messagesError) {
        console.error('Could not read legacy saved responses:', messagesError)
        return
      }

      const refsByKey = new Set(refs.map(item => `${item.chatId}:${item.id}`))
      const rows = (messagesToMigrate || [])
        .filter(message => refsByKey.has(`${message.chat_id}:${message.id}`))
        .map(message => ({ user_id: user.id, chat_id: message.chat_id, message_id: message.id }))
      if (rows.length === 0) return

      const { error: saveError } = await supabase
        .from('saved_responses')
        .upsert(rows, { onConflict: 'user_id,message_id', ignoreDuplicates: true })
      if (saveError) {
        console.error('Could not migrate legacy saved responses:', saveError)
        return
      }
      if (cancelled) return

      const migratedChats = new Set(rows.map(row => row.chat_id))
      legacyKeys.forEach(key => {
        if (migratedChats.has(key.slice(prefix.length))) localStorage.removeItem(key)
      })
      localStorage.setItem(migrationMarker, 'true')
      if (currentChatId) {
        const currentChatBookmarks = rows
          .filter(row => row.chat_id === currentChatId)
          .map(row => row.message_id)
        if (currentChatBookmarks.length > 0) {
          setBookmarkedMessages(previous => new Set([...previous, ...currentChatBookmarks]))
        }
      }
      setSavedRefreshToken(value => value + 1)
    }

    void migrateLegacyBookmarks()
    return () => { cancelled = true }
  }, [user?.id, currentChatId, supabase])

  useEffect(() => {
    if (sidebarMode !== 'saved') return
    if (!user?.id) {
      setSavedResponses([])
      setSavedResponsesLoading(false)
      setSavedResponsesError(null)
      return
    }

    let cancelled = false
    const loadSavedResponses = async () => {
      setSavedResponsesLoading(true)
      setSavedResponsesError(null)
      const { data: bookmarks, error: bookmarksError } = await supabase
        .from('saved_responses')
        .select('message_id, chat_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (bookmarksError) {
        console.error('Could not load saved responses:', bookmarksError)
        if (!cancelled) {
          setSavedResponses([])
          setSavedResponsesLoading(false)
          setSavedResponsesError('Saved items are unavailable. Make sure the Supabase migration has been applied.')
        }
        return
      }
      const messageIds = [...new Set((bookmarks || []).map(row => row.message_id))]
      if (messageIds.length === 0) {
        if (!cancelled) {
          setSavedResponses([])
          setSavedResponsesLoading(false)
        }
        return
      }

      const { data, error: messagesError } = await supabase
        .from('messages')
        .select('id, chat_id, role, content, created_at')
        .in('id', messageIds)

      if (!cancelled) {
        if (messagesError) {
          console.error('Could not load saved message contents:', messagesError)
          setSavedResponses([])
          setSavedResponsesLoading(false)
          setSavedResponsesError('Saved items could not be loaded. Please try again.')
          return
        }
        const messagesById = new Map((data || []).map(message => [message.id, message]))
        setSavedResponses((bookmarks || []).flatMap(bookmark => {
          const message = messagesById.get(bookmark.message_id)
          return message ? [{
            ...message,
            chatTitle: chats.find(chat => chat.id === message.chat_id)?.title || 'Conversation',
          }] : []
        }))
        setSavedResponsesLoading(false)
      }
    }

    void loadSavedResponses()
    return () => { cancelled = true }
  }, [sidebarMode, user?.id, chats, savedRefreshToken, supabase])

  const toggleBookmark = async (msgId: string, e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (isDemo) {
      toast('Save items from a signed-in chat to sync them to your account.', 'error')
      return
    }
    if (!user?.id || !currentChatId) {
      toast('Sign in to sync saved responses to your account.', 'error')
      return
    }

    const wasSaved = bookmarkedMessages.has(msgId)
    const request = wasSaved
      ? supabase.from('saved_responses').delete().eq('user_id', user.id).eq('chat_id', currentChatId).eq('message_id', msgId)
      : supabase.from('saved_responses').insert({ user_id: user.id, chat_id: currentChatId, message_id: msgId })
    const { error } = await request
    if (error) {
      console.error('Could not update saved response:', error)
      toast('Could not update saved responses. Please try again.', 'error')
      return
    }

    setBookmarkedMessages(previous => {
      const next = new Set(previous)
      if (wasSaved) next.delete(msgId)
      else next.add(msgId)
      return next
    })
    if (wasSaved) {
      setSavedResponses(previous => previous.filter(message => message.id !== msgId))
      toast('Response removed from Saved', 'success')
    } else {
      const message = messages.find(item => item.id === msgId)
      if (message) {
        setSavedResponses(previous => [{
          ...message,
          chatTitle: chats.find(chat => chat.id === currentChatId)?.title || 'Conversation',
        }, ...previous.filter(item => item.id !== msgId)])
      }
      toast('Response saved to your account', 'success')
    }
    setSavedRefreshToken(value => value + 1)
  }

  const removeSavedBookmark = async (chatId: string, msgId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!user?.id) return
    const { error } = await supabase
      .from('saved_responses')
      .delete()
      .eq('user_id', user.id)
      .eq('chat_id', chatId)
      .eq('message_id', msgId)
    if (error) {
      console.error('Could not remove saved response:', error)
      toast('Could not remove saved response. Please try again.', 'error')
      return
    }
    if (chatId === currentChatId) {
      setBookmarkedMessages(previous => {
        const next = new Set(previous)
        next.delete(msgId)
        return next
      })
    }
    setSavedResponses(previous => previous.filter(message => message.id !== msgId))
    setSavedRefreshToken(value => value + 1)
  }

  useEffect(() => {
    scrollToBottom()
    
    // Viral Feature 4: Sidebar Wow Moment
    if (messages.length >= 7 && !localStorage.getItem('Frow_wow_shown')) {
       setWowPhase(true)
       localStorage.setItem('Frow_wow_shown', 'true')
    }

    // Feature: Auto-focus Input
    if (!isMobile && !loading) {
       document.getElementById('chat-input')?.focus()
    }
  }, [messages, loading, currentChatId])

  useEffect(() => {
    // Feature 16: Press "/" Anywhere to focus input or search
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        document.getElementById('chat-input')?.focus()
      }
      if (e.key === '/' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        document.getElementById('chat-input')?.focus()
      }
    }
    
    // Feature 17: Swipe Sidebar Open (Mobile)
    let touchStartX = 0
    const handleTouchStart = (e: TouchEvent) => { touchStartX = e.touches[0].clientX }
    const handleTouchEnd = (e: TouchEvent) => {
      const touchEndX = e.changedTouches[0].clientX
      if (touchStartX < 50 && touchEndX - touchStartX > 100) setIsNavOpen(true)
      if (window.innerWidth - touchStartX < 50 && touchStartX - touchEndX > 100) setIsSidebarOpen(true)
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('touchstart', handleTouchStart)
    document.addEventListener('touchend', handleTouchEnd)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [])

  const scrollToBottom = () => {
    if (loading && userScrolledUpRef.current) return;
    messagesEndRef.current?.scrollIntoView({ behavior: loading ? 'auto' : 'smooth' })
  }

  const chatMap = useMemo(() => {
    const userMsgs = messages.filter(m => m.role === 'user');
    const sections = [];
    let i = 0;
    while(i < userMsgs.length) {
       const chunk = userMsgs.slice(i, i + 4);
       let title = "Discovery Phase";
       if (i >= 4 && i < 8) title = "Deep Dive";
       else if (i >= 8 && i < 12) title = "Refinement";
       else if (i >= 12 && i < 16) title = "Complex Logic";
       else if (i >= 16) title = "Advanced Mastery";
       
       sections.push({ title, messages: chunk });
       i += 4;
    }
    return sections;
  }, [messages])

  const fetchChats = async (userId: string) => {
    const { data, error } = await supabase
      .from('chats')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    
    if (error) {
       console.error("Fetch Chats Error:", error)
       toast("Failed to load history. Run the SQL update in Supabase.", "error")
    }
    if (data) setChats(data)
  }

  const fetchMessages = async (chatId: string) => {
    if (isDemo) {
      setMessages(DEMO_CONVERSATION)
      return
    }
    setFetchingMessages(true)
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true })
    if (data) setMessages(data)
    setFetchingMessages(false)
  }

  const fetchPrompts = async (userId: string) => {
    const { data } = await supabase.from('prompts').select('*').eq('user_id', userId)
    if (data) setPrompts(data)
  }

  const createNewChat = async () => {
    if (!user) return
    const { data } = await supabase
      .from('chats')
      .insert([{ user_id: user.id, title: 'New Chat' }])
      .select()
      .single()
    
    if (data) {
      skipFetchRef.current = true
      setMessages([])
      setInput('')
      setAttachedFile(null)
      setCurrentChatId(data.id)
      setChats(prev => [data, ...prev.filter(c => c.id !== data.id)])
      trackEvent('chat_started', { method: 'button' })
      toast("New chat created", "success")
    }
  }

  const deleteChat = async (id: string) => {
    const { error } = await supabase.from('chats').delete().eq('id', id)
    if (!error) {
      setChats(chats.filter(c => c.id !== id))
      if (currentChatId === id) {
          setCurrentChatId(null)
      }
      toast("Chat deleted", "success")
    }
  }

  const updateChatTitle = async (id: string) => {
    if (!editingTitle.trim()) return
    const { error } = await supabase.from('chats').update({ title: editingTitle }).eq('id', id)
    if (!error) {
      setChats(prev => prev.map(c => c.id === id ? { ...c, title: editingTitle } : c))
      setEditingChatId(null)
      toast("Title updated", "success")
    }
  }

  const stopResponding = () => {
    if (abortControllerRef.current) {
        abortControllerRef.current.abort()
        setLoading(false)
        toast("Response stopped", "info")
    }
  }

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text)
    toast("Copied to clipboard", "success")
  }, [toast])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/auth')
  }

  const handleDeleteAccount = async () => {
    if (!confirm('Are you absolutely sure? This will permanently delete your account and all your chats.')) return
    
    setLoading(true)
    const res = await fetch('/api/user/delete', { method: 'POST' })
    if (res.ok) {
        await supabase.auth.signOut()
        router.push('/auth')
        toast("Account permanently deleted", "error")
    } else {
        toast("Failed to delete account. Try signing in again.", "error")
    }
    setLoading(false)
  }

  const togglePublicSharing = async () => {
    if (!currentChatId) return
    const newState = !isPublic
    const { error } = await supabase.from('chats').update({ is_public: newState }).eq('id', currentChatId)
    if (!error) {
      setIsPublic(newState)
      toast(newState ? "Public link activated" : "Public link disabled", "success")
    }
  }

  const shareChat = async () => {
     if (!currentChatId) return
     setSharing(true)
     
     // Ensure it's public first
     if (!isPublic) {
        const { error } = await supabase.from('chats').update({ is_public: true }).eq('id', currentChatId)
        if (error) {
           console.error("Sharing error:", error)
           toast(`Sharing failed: ${error.message}. Did you run the SQL update?`, "error")
           setSharing(false)
           return
        }
        setIsPublic(true)
     }

     const url = `${window.location.origin}/share/${currentChatId}`
     
     trackEvent('share_created', { chatId: currentChatId })
     
     if (navigator.share) {
        try {
           await navigator.share({ title: 'Frow Chat Session', url })
        } catch (e) {
           copyToClipboard(url)
        }
     } else {
        copyToClipboard(url)
     }
     setIsSharedRecently(true)
     setTimeout(() => setIsSharedRecently(false), 2000)
     setSharing(false)
  }

  const exportAsImage = async (messageId?: string) => {
    const elementId = messageId ? `msg-${messageId}` : 'chat-messages-container'
    const element = document.getElementById(elementId)
    if (!element) return

    toast("Generating snapshot...", "info")
    try {
      // Use a slightly more robust sequence for mobile Browsers
      const dataUrl = await toPng(element, {
        cacheBust: true,
        backgroundColor: '#000000', // Match pure black dark mode
        pixelRatio: 2, 
        skipAutoScale: true,
        fontEmbedCSS: '', 
        style: {
          padding: '40px',
          borderRadius: '32px',
          margin: '0',
          background: '#000000'
        }
      })
      
      const link = document.createElement('a')
      link.download = `Frow-${messageId ? 'message' : 'session'}-${Date.now()}.png`
      link.href = dataUrl
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      toast("Image exported successfully", "success")
    } catch (err: any) {
      console.error("Export error:", err)
      toast(`Export failed: ${err.message || 'Check browser permissions'}`, "error")
    }
  }

  const sendMessage = async (e?: React.FormEvent, customMsg?: string) => {
    if (e) e.preventDefault()
    
    const hasImage = attachedFile?.type === 'image'
    const rawContent = customMsg || input
    // Allow sending with just an image (no text required)
    if (!rawContent.trim() && !hasImage) return
    if (loading) return
    if (!user && !isGuest) return
    
    // If image is attached with no text, use a default vision prompt
    const displayContent = rawContent.trim() || (hasImage ? 'What is in this image?' : '')
    
    userScrolledUpRef.current = false

    // Add user message immediately
    const tempUserMsg: Message = {
      id: crypto.randomUUID(),
      chat_id: currentChatId || 'pending',
      role: 'user',
      content: displayContent,
      images: hasImage ? [attachedFile!.content] : [],
      created_at: new Date().toISOString()
    }

    // Create placeholder for assistant message immediately
    const assistantMsgId = crypto.randomUUID()
    const tempAssistantMsg: Message = {
      id: assistantMsgId,
      chat_id: currentChatId || 'pending',
      role: 'assistant',
      content: '', 
      images: [],
      created_at: new Date().toISOString()
    }

    // UI Updates immediately for responsiveness
    setMessages(prev => [...prev, tempUserMsg, tempAssistantMsg])
    setInput('')
    setAttachedFile(null)
    setLoading(true)
    abortControllerRef.current = new AbortController()

    let finalPrompt = displayContent
    let imageAttachment = undefined
    if (attachedFile) {
      if (attachedFile.type === 'image') {
        imageAttachment = attachedFile.content
      } else {
        finalPrompt = `[FILE CONTEXT: ${attachedFile.name}]\n\`\`\`\n${attachedFile.content}\n\`\`\`\n\n${displayContent}`
      }
    }

    let wasJustCreated = false
    let chatId = currentChatId
    
    // Self-healing: If currentChatId is stale or not in history, force create a new one
    if (chatId && !chats.find(c => c.id === chatId)) {
      chatId = null
      setCurrentChatId(null)
    }

    if (!chatId) {
      trackEvent('chat_started', { method: 'auto' })
      if (isGuest) {
        chatId = 'guest-session-' + Date.now()
        tempUserMsg.chat_id = chatId
        tempAssistantMsg.chat_id = chatId
        setCurrentChatId(chatId)
        setMessages(prev => prev.map(m => m.chat_id === 'pending' ? { ...m, chat_id: chatId as string } : m))
      } else {
        const { data } = await supabase
          .from('chats')
          .insert([{ user_id: user.id, title: 'New Chat' }])
          .select()
          .single()
        if (data) {
          chatId = data.id
          tempUserMsg.chat_id = data.id as string
          tempAssistantMsg.chat_id = data.id as string
          wasJustCreated = true
          skipFetchRef.current = true 
          setCurrentChatId(chatId)
          setChats(prev => [data, ...prev])
          setMessages(prev => prev.map(m => m.chat_id === 'pending' ? { ...m, chat_id: data.id as string } : m))
        } else return
      }
    }

    // Remember whether this chat needs its one automatic title request.
    const currentChat = chats.find(c => c.id === chatId)
    const isFirstMessage = messages.length === 0
    const hasDefaultTitle = !currentChat || isDefaultChatTitle(currentChat.title)
    const shouldGenerateTitle = (wasJustCreated || isFirstMessage || hasDefaultTitle) && hasDefaultTitle && !isGuest
    
    // Start DB insert immediately so its created_at timestamp is earlier than the assistant's
    const userMsgInsert = !isGuest 
      ? supabase.from('messages').insert([{ chat_id: chatId, role: 'user', content: displayContent, images: tempUserMsg.images }]).then(res => {
          if (res.error && (res.error.message?.includes('column "images" of relation "messages" does not exist') || res.error.code === '42703')) {
            console.warn("[Database] 'images' column is missing. Falling back to insert without images.")
            return supabase.from('messages').insert([{ chat_id: chatId, role: 'user', content: displayContent }])
          }
          return res
        }) 
      : Promise.resolve({ error: null, data: null }) as any

    let finalContent = ''
    let accumulatedContent = ''
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: finalPrompt, 
          image: imageAttachment,
          messages: messages.slice(-20), // Send last 20 messages for context
          chatId,
          selectedModel: selectedModel !== 'auto' ? selectedModel : undefined,
        }),
        signal: abortControllerRef.current.signal
      })

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || errData.details || `Server Error ${res.status}`);
        }

        if (!res.body) return
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let detectedImages: any[] = []

        // RAF-batched stream updates: accumulate chunks locally, push to React
        // only once per animation frame (~16ms) instead of once per chunk.
        // This prevents the entire message list from re-rendering on every token.
        let rafId: number | null = null
        const flushToReact = () => {
          const snap = accumulatedContent
          const imgs = detectedImages
          setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: snap, images: imgs } : m))
          rafId = null
        }

        // The server may prepend a [METADATA]: line for generated images.
        // Buffer only until we know whether the response starts with that line.
        const METADATA_PREFIX = '[METADATA]:'
        let initialBuffer = ''
        let metadataChecked = false
        const consumeChunk = (chunk: string) => {
          if (!chunk) return
          if (metadataChecked) {
            accumulatedContent += chunk
            return
          }

          initialBuffer += chunk
          if (initialBuffer.startsWith(METADATA_PREFIX)) {
            const newlineIndex = initialBuffer.indexOf('\n')
            if (newlineIndex === -1) return
            const metadataLine = initialBuffer.slice(0, newlineIndex)
            try {
              const metadata = JSON.parse(metadataLine.slice(METADATA_PREFIX.length))
              if (metadata.type === 'image_result') {
                detectedImages = metadata.images
              }
            } catch (e) {
              console.error('Metadata parsing failed:', e)
            }
            accumulatedContent += initialBuffer.slice(newlineIndex + 1)
            initialBuffer = ''
            metadataChecked = true
          } else if (METADATA_PREFIX.startsWith(initialBuffer)) {
            // Still could be the start of a metadata prefix; wait for more data.
            return
          } else {
            accumulatedContent += initialBuffer
            initialBuffer = ''
            metadataChecked = true
          }
        }

        while (true) {
          const { done, value } = await reader.read()
          if (done) {
            const tail = decoder.decode()
            if (tail) consumeChunk(tail)
            if (!metadataChecked && initialBuffer && !initialBuffer.startsWith(METADATA_PREFIX)) {
              accumulatedContent += initialBuffer
            }
            // Cancel any pending RAF and do a final synchronous flush
            if (rafId !== null) cancelAnimationFrame(rafId)
            flushToReact()
            break
          }
          const chunk = decoder.decode(value, { stream: true })
          consumeChunk(chunk)

          // Schedule a batched UI update if one isn't already pending
          if (rafId === null) {
            rafId = requestAnimationFrame(flushToReact)
          }
        }
        
        finalContent = accumulatedContent
        const memoryPatterns = [
           /\[MEMORY_(ADD|LEARNED|EDIT|DELETE):.*?\]/gi,
           /\n[a-z]+\|.*$/i, // Catch legacy tag|fact at the very end
        ]
        
        const addMatch = finalContent.match(/\[MEMORY_ADD:\s*(.*?)\]/i) || finalContent.match(/\[MEMORY_LEARNED:\s*(.*?)\]/i)
        const editMatch = finalContent.match(/\[MEMORY_EDIT:\s*(\d+)\s*\|\s*(.*?)\]/i)
        const deleteMatch = finalContent.match(/\[MEMORY_DELETE:\s*(\d+)\]/i)
        
        if (addMatch || editMatch || deleteMatch) {
           // Remove all memory tags
           memoryPatterns.forEach(pattern => {
              finalContent = finalContent.replace(pattern, '')
           })
           finalContent = finalContent.trim()
           
           // Sync new memory to Supabase
           const { data: { user } } = await supabase.auth.getUser()
           if (user) {
              const { data: currentProfile } = await supabase.from('profiles').select('ai_memory').eq('id', user.id).maybeSingle()
              let mems: string[] = []
              try { 
                if (Array.isArray(currentProfile?.ai_memory)) mems = currentProfile.ai_memory
                else if (typeof currentProfile?.ai_memory === 'string') mems = JSON.parse(currentProfile.ai_memory)
              } catch (e) { }

              if (!Array.isArray(mems)) mems = []

              let updated = false
              if (addMatch) {
                 const newFact = addMatch[1].trim()
                 if (!mems.includes(newFact)) {
                    mems.push(newFact)
                    updated = true
                 }
              } else if (editMatch) {
                 const targetId = parseInt(editMatch[1].trim())
                 const newFact = editMatch[2].trim()
                 if (!isNaN(targetId) && targetId >= 0 && targetId < mems.length) {
                    mems[targetId] = newFact
                    updated = true
                 }
              } else if (deleteMatch) {
                 const targetId = parseInt(deleteMatch[1].trim())
                 if (!isNaN(targetId) && targetId >= 0 && targetId < mems.length) {
                    mems.splice(targetId, 1)
                    updated = true
                 }
              }

              if (updated) {
                 const { error: upsertError } = await supabase.from('profiles').upsert({ 
                   id: user.id, 
                   ai_memory: mems,
                   updated_at: new Date().toISOString()
                 }, { onConflict: 'id' })
                 if (upsertError) console.error("Memory Upsert Error:", upsertError)
                 setProfileMemories([...mems])
                 setSavedMemoryMsgId(assistantMsgId)
                 setTimeout(() => setSavedMemoryMsgId(null), 4000)
              }
           }
        }

        // Final UI update with cleaned content
        setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: finalContent } : m))

        // Save to DB after stream finishes
        let userResult: any = { error: null }
        let assistantResult: any = { error: null }

        if (!isGuest) {
          // Await the user insert first to guarantee sequential timestamp order in the DB
          userResult = await userMsgInsert
          
          assistantResult = await supabase.from('messages').insert([{ chat_id: chatId, role: 'assistant', content: finalContent, images: detectedImages }])
          if (assistantResult.error && (assistantResult.error.message?.includes('column "images" of relation "messages" does not exist') || assistantResult.error.code === '42703')) {
             console.warn("[Database] 'images' column is missing. Falling back assistant insert without images.")
             assistantResult = await supabase.from('messages').insert([{ chat_id: chatId, role: 'assistant', content: finalContent }])
          }

          if (userResult.error) console.error("User message save error:", userResult.error)
          if (assistantResult.error) console.error("Assistant message save error:", assistantResult.error)
          
          if (userResult.error || assistantResult.error) {
             toast("Storage sync failed. History may be incomplete.", "warning")
          }
        }

      // Generate one title after the first answer, when the conversation has enough context.
      // The endpoint owns persistence; this client only updates the sidebar optimistically.
      if (finalContent.trim() && shouldGenerateTitle && chatId && !titleRequestsRef.current.has(chatId)) {
        const activeChatId = chatId
        titleRequestsRef.current.add(activeChatId)
        const titleMessages = [
          ...messages.slice(-10),
          { role: 'user', content: displayContent },
          { role: 'assistant', content: finalContent },
        ]

        void fetch('/api/chat/title', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chatId: activeChatId, messages: titleMessages }),
        })
          .then(async res => {
            if (!res.ok) throw new Error(`Title request failed (${res.status})`)
            return res.json()
          })
          .then(titleData => {
            const newTitle = typeof titleData?.title === 'string' ? titleData.title.trim() : ''
            if (newTitle && !isDefaultChatTitle(newTitle)) {
              setChats(prev => applyGeneratedChatTitle(prev, activeChatId, newTitle))
            } else {
              titleRequestsRef.current.delete(activeChatId)
            }
          })
          .catch(err => {
            titleRequestsRef.current.delete(activeChatId)
            console.error('Title generation failed:', err)
          })
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        process.env.NODE_ENV === 'development' && console.error("Fetch error:", err)
        
        let simpleReason = err.message;
        const errLower = err.message.toLowerCase();
        
        if (errLower.includes('fetch') || errLower.includes('network') || errLower.includes('failed to fetch')) {
            simpleReason = "We couldn't connect to the server. Please check your internet connection.";
        } else if (errLower.includes('500') || errLower.includes('server')) {
            simpleReason = "The AI server is currently experiencing temporary issues.";
        } else if (errLower.includes('401') || errLower.includes('unauthorized') || errLower.includes('key')) {
            simpleReason = "There is an issue with your API key or your session has expired.";
        } else if (errLower.includes('timeout')) {
            simpleReason = "The request took too long and timed out.";
        } else {
            simpleReason = `The system reported: "${err.message}"`;
        }

        const issueUrl = `https://github.com/rohanvibe/Frow-AI/issues/new?title=Chat%20Error&body=I%20encountered%20the%20following%20error:%0A%0A\`\`\`%0A${encodeURIComponent(err.message)}%0A\`\`\``;
        let errorText = `Something went wrong pls try again later.\n\n**What happened:** ${simpleReason}\n\n[Report Issue](${issueUrl})`;
        if (errLower.includes('rate limit') || errLower.includes('429') || errLower.includes('too many requests')) {
            const timeMatch = err.message.match(/(\d+\s*(?:s|sec|seconds?|m|min|minutes?|h|hours?|ms))/i);
            const waitTime = timeMatch ? timeMatch[1].trim() : "a few moments";
            errorText = `Rate limit reached. Please wait for ${waitTime} or bring your own key in Settings.`;
        }
        
        if (accumulatedContent.trim()) {
            setMessages(prev => prev.map(m => m.id === assistantMsgId
              ? { ...m, content: `${accumulatedContent}\n\n---\n**Response interrupted:** ${simpleReason}` }
              : m))
        } else {
            setMessages(prev => prev.map(m => m.id === assistantMsgId ? { ...m, content: errorText } : m))
        }
      }
    } finally {
      setLoading(false)
      abortControllerRef.current = null
    }
  }
  
  const handleEditMessage = useCallback((msg: Message) => {
    setEditingMessageId(msg.id)
    setEditValue(msg.content)
    trackEvent('sidebar_click', { action: 'edit_message' })
  }, [])

  const cancelEdit = useCallback(() => {
    setEditingMessageId(null)
    setEditValue('')
  }, [])

  const submitEdit = async (msgId: string) => {
    if (!editValue.trim() || !currentChatId) return
    
    // Find index of the message being edited
    const index = messages.findIndex(m => m.id === msgId)
    if (index === -1) return

    const messagesToDelete = messages.slice(index)
    const idsToDelete = messagesToDelete.map(m => m.id)

    // Delete from state immediately
    setMessages(prev => prev.slice(0, index))
    setEditingMessageId(null)

    // Delete from DB
    await supabase.from('messages').delete().in('id', idsToDelete)

    // Resend with new content
    sendMessage(undefined, editValue)
  }

  const scrollToMessage = (msgId: string) => {
    setHighlightedAnchor(msgId)
    const el = document.getElementById(`msg-${msgId}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      trackEvent('sidebar_click', { action: 'jump_to_message', msgId })
      
      if (isDemo) {
        setDemoInteractionCount(prev => prev + 1)
        trackEvent('demo_interaction', { msgId, count: demoInteractionCount + 1 })
        
        // Auto-advance tutorial if they click during the navigation step
        if (onboardingStep === 1) {
           setHasInteracted(true)
           // Stay on this step for 4 seconds so they see the result
           setTimeout(() => {
              setHasInteracted(false)
              setOnboardingStep(2)
           }, 4000)
        }

        // Show conversion modal after 3 interactions
        if (demoInteractionCount + 1 >= 3) {
           setShowBigSignup(true)
        }
      }
      
      // Clear highlight after 2s
      setTimeout(() => setHighlightedAnchor(null), 2000)
    }
  }

  useEffect(() => {
    if (!pendingSavedMessageId || fetchingMessages) return
    if (!messages.some(message => message.id === pendingSavedMessageId)) return
    window.requestAnimationFrame(() => scrollToMessage(pendingSavedMessageId))
    setPendingSavedMessageId(null)
  }, [pendingSavedMessageId, fetchingMessages, messages, scrollToMessage])

  const enterDemo = () => {
    // Force set everything at once to avoid race conditions
    const demoId = 'demo-chat'
    setIsDemo(true)
    setCurrentChatId(demoId)
    setMessages(DEMO_CONVERSATION)
    setChats([{ id: demoId, title: 'Lunar Base Infrastructure', created_at: new Date().toISOString() }])
    setShowLanding(false)
    trackEvent('demo_opened')
    
    // Trigger interactive onboarding for demo
    setTimeout(() => {
      setOnboardingStep(0)
    }, 500)
  }

  const memoizedMarkdownComponents = useMemo(() => ({
    table: ({ children }: any) => (
      <div className="w-full overflow-x-auto my-8 rounded-2xl border border-white/10 bg-white/2 shadow-2xl custom-scrollbar">
        <table className="min-w-full divide-y divide-white/5 border-collapse">{children}</table>
      </div>
    ),
    th: ({ children }: any) => <th className="px-6 py-4 text-left text-[11px] font-black uppercase tracking-[0.2em] text-blue-400 bg-white/5 whitespace-nowrap">{children}</th>,
    td: ({ children }: any) => <td className="px-6 py-4 text-sm border-t border-white/5 text-gray-300 whitespace-nowrap min-w-30">{children}</td>,
    ul: ({ children }: any) => <ul className="list-disc pl-5 space-y-2 mb-4 wrap-break-word">{children}</ul>,
    ol: ({ children }: any) => <ol className="list-decimal pl-5 space-y-2 mb-4 wrap-break-word">{children}</ol>,
    li: ({ children }: any) => <li className="leading-relaxed wrap-break-word">{children}</li>,
    img: ({ src, alt }: any) => (
      <a href={typeof src === 'string' ? src : undefined} target="_blank" rel="noopener noreferrer" className="block my-6 max-w-2xl group relative cursor-zoom-in">
        <img src={typeof src === 'string' ? src : undefined} alt={typeof alt === 'string' ? alt : "Image"} className="w-full rounded-2xl border border-white/10 shadow-2xl transition-transform group-hover:scale-[1.01]" loading="lazy" />
        <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
      </a>
    ),
    a: ({ href, children, ...props }: any) => {
      if (href && /\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(href)) {
        return (
          <a href={typeof href === 'string' ? href : undefined} target="_blank" rel="noopener noreferrer" className="block my-6 max-w-2xl group relative cursor-zoom-in">
            <img src={typeof href === 'string' ? href : undefined} alt={String(children) || "Image"} className="w-full rounded-2xl border border-white/10 shadow-2xl transition-transform group-hover:scale-[1.01]" loading="lazy" />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
          </a>
        )
      }
      return <a href={typeof href === 'string' ? href : undefined} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline underline-offset-4" {...props}>{children}</a>
    },
    code: ({ node, className, children, ...props }: any) => {
      const match = /language-(\w+)/.exec(className || '');
      if (match?.[1] === 'calculator') {
        return <Calculator initialExpression={String(children).replace(/\n$/, '')} />
      }
      if (match?.[1] === 'mermaid') {
        return <Mermaid chart={String(children).replace(/\n$/, '')} />
      }
      if (match?.[1] === 'python' || match?.[1] === 'py') {
        return (
          <div data-context-code="true" data-code-language={match[1]} className="space-y-4">
            <div className="relative group my-4 rounded-xl overflow-hidden border border-white/10 bg-[#09090b]">
              <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/5">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Python Source</span>
                <button onClick={() => copyToClipboard(String(children).replace(/\n$/, ''))} className="text-gray-500 hover:text-white transition-colors flex items-center gap-1.5">
                  <Copy className="w-3 h-3" />
                  <span className="text-[9px] font-black uppercase tracking-widest">Copy</span>
                </button>
              </div>
              <div className="p-4 overflow-x-auto text-[13px] leading-relaxed custom-scrollbar text-gray-300">
                <code className={className} {...props}>{children}</code>
              </div>
            </div>
            <PythonSandbox code={String(children).replace(/\n$/, '')} />
          </div>
        )
      }
      if (!className) {
        return <code className="bg-white/10 px-1.5 py-0.5 rounded-md text-[13px]" {...props}>{children}</code>
      }
      return (
        <div data-context-code="true" data-code-language={match?.[1] || 'text'} className="relative group my-4 rounded-xl overflow-hidden border border-white/10 bg-[#09090b]">
          <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-b border-white/5">
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{match?.[1] || 'Code'}</span>
            <button onClick={() => copyToClipboard(String(children).replace(/\n$/, ''))} className="text-gray-500 hover:text-white transition-colors flex items-center gap-1.5">
              <Copy className="w-3 h-3" />
              <span className="text-[9px] font-black uppercase tracking-widest">Copy</span>
            </button>
          </div>
          <div className="p-4 overflow-x-auto text-[13px] leading-relaxed custom-scrollbar text-gray-300">
            <code className={className} {...props}>{children}</code>
          </div>
        </div>
      )
    }
  }), [copyToClipboard])

  const matchingChats = chats.filter(chat =>
    chatSearch.trim() === '' ||
    (typeof chat.title === 'string' && chat.title.toLowerCase().includes(chatSearch.toLowerCase()))
  )
  const activeSidebarChats = matchingChats
    .filter(chat => !archivedChatIds.has(chat.id))
    .sort((a, b) => Number(pinnedChatIds.has(b.id)) - Number(pinnedChatIds.has(a.id)))
  const archivedSidebarChats = matchingChats.filter(chat => archivedChatIds.has(chat.id))

  const renderChatListItem = (chat: Chat) => (
    <div key={chat.id} className="group relative">
      {editingChatId === chat.id ? (
        <div className="flex items-center gap-2 p-2 bg-white/5 rounded-xl border border-blue-500/50">
          <input
            value={editingTitle}
            onChange={e => setEditingTitle(e.target.value)}
            className="bg-transparent border-none outline-none text-xs w-full font-medium"
            autoFocus
            aria-label="Rename chat"
            onKeyDown={e => e.key === 'Enter' && updateChatTitle(chat.id)}
          />
        </div>
      ) : (
        <motion.button
          data-context-chat-id={chat.id}
          whileHover={{ x: 4 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setCurrentChatId(chat.id)
            if (isMobile) setIsNavOpen(false)
            trackEvent('sidebar_click', { action: 'select_chat', chat_id: chat.id })
          }}
          className={`w-full text-left p-4 rounded-2xl text-[13px] font-bold tracking-tight transition-all flex items-center gap-3 group relative overflow-hidden ${
            currentChatId === chat.id ? 'bg-(--apple-blue)/10 text-(--apple-blue)' : 'text-(--apple-gray) hover:bg-(--surface-tertiary) hover:text-(--foreground)'
          }`}
        >
          {pinnedChatIds.has(chat.id)
            ? <Pin className="w-4 h-4 shrink-0 text-(--apple-blue)" aria-label="Pinned" />
            : <MessageSquare className={`w-4 h-4 shrink-0 transition-all ${currentChatId === chat.id ? 'text-(--apple-blue) scale-110' : 'text-(--apple-gray) group-hover:text-gray-300'}`} />}
          <span className="truncate">{typeof chat.title === 'string' ? chat.title : JSON.stringify(chat.title)}</span>
          {currentChatId === chat.id && (
            <motion.div layoutId="active-chat-indicator" className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-(--apple-blue) rounded-r-full" />
          )}
        </motion.button>
      )}

      {editingChatId !== chat.id && (
        <div className={`absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 transition-opacity ${isMobile ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
          <AppleTooltip text="Edit Title">
            <Button aria-label={`Rename ${chat.title}`} variant="ghost" size="icon" className="w-7 h-7" onClick={(e) => { e.stopPropagation(); setEditingChatId(chat.id); setEditingTitle(chat.title); }}>
              <Edit2 className="w-3 h-3" />
            </Button>
          </AppleTooltip>
          <AppleTooltip text="Delete Thread">
            <Button aria-label={`Delete ${chat.title}`} variant="destructive" size="icon" className="w-7 h-7" onClick={(e) => {
              e.stopPropagation()
              if (window.confirm(`Delete “${chat.title}” and its messages? This cannot be undone.`)) void deleteChat(chat.id)
            }}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </AppleTooltip>
        </div>
      )}
    </div>
  )

  if (!authChecked) {
    return (
      <div className="flex h-dvh w-screen items-center justify-center bg-(--background)">
        <img src="/Frow.svg" alt="Frow" className="w-10 h-10 animate-pulse" />
      </div>
    )
  }

  if (showLanding && !user) {
    return <LandingPage onEnter={() => { setShowLanding(false); trackEvent('chat_started'); }} onTryDemo={enterDemo} mouseX={mouseX} mouseY={mouseY} />
  }

  return (
    <div onContextMenu={handleFrowContextMenu} className="flex h-dvh w-screen max-w-[100vw] text-(--foreground) overflow-hidden relative font-sans selection:bg-blue-500/30">

      <AnimatePresence>
        {isNavOpen && (
          <motion.div 
            layout
            initial={isMobile ? { x: -300 } : { width: 0, opacity: 0 }}
            animate={isMobile ? { x: 0 } : { width: 280, opacity: 1 }}
            exit={isMobile ? { x: -300 } : { width: 0, opacity: 0 }}
            transition={{ type: 'spring', damping: 32, stiffness: 180 }}
            className={`${isMobile ? 'absolute inset-y-0 left-0 w-80 z-50' : 'w-72 relative'} border-r border-(--border-color) flex flex-col bg-(--surface-secondary)/80 backdrop-blur-2xl h-full shadow-2xl overflow-hidden`}
          >
            <div className="p-8 flex items-center justify-between shrink-0">
              <h1 className="font-bold text-xl flex items-center gap-3 tracking-tight text-(--foreground)">
                <div className="w-8 h-8 squircle bg-(--apple-blue) flex items-center justify-center shadow-lg shadow-blue-500/20">
                   <Globe className="w-4 h-4 text-(--background)" />
                </div>
                Frow
              </h1>
              <AppleTooltip text="Dismiss">
                <Button variant="ghost" size="icon" className="rounded-xl hover:bg-white/5" onClick={() => { setIsNavOpen(false); }}>
                  <X className="w-4 h-4 text-gray-500" />
                </Button>
              </AppleTooltip>
            </div>

            <div className="px-8 mb-8 space-y-4">
              <motion.div whileTap={{ scale: 0.98 }}>
                <Button onClick={() => { createNewChat(); }} className="w-full py-7 rounded-2xl flex items-center gap-2 group shadow-2xl bg-white text-black hover:bg-gray-100 no-border font-bold text-[13px] tracking-tight">
                  <Plus className="w-4 h-4 transition-transform group-hover:rotate-90" />
                  New Session
                </Button>
              </motion.div>
              <div className="relative group">
                <Search className="w-3.5 h-3.5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-blue-500 transition-colors" />
                <input
                  type="text"
                  placeholder="Search thoughts..."
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  className="w-full bg-(--surface) border border-(--border-color) rounded-2xl py-3.5 pl-11 pr-4 text-[13px] font-medium text-(--foreground) placeholder-(--apple-gray) focus:ring-1 focus:ring-blue-500/30 outline-none transition-all shadow-sm"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 space-y-1.5 py-2 custom-scrollbar">
              {chats.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center p-6 space-y-4 mt-10">
                  <MessageSquare className="w-8 h-8 text-(--apple-gray)" />
                  <p className="text-xs font-bold text-(--apple-gray)">Empty workspace.</p>
                  <p className="text-[10px] text-(--apple-gray)/60">Kick off a new intelligent session.</p>
                </div>
              ) : (
                <>
                  {activeSidebarChats.length > 0
                    ? activeSidebarChats.map(renderChatListItem)
                    : <p className="px-3 py-4 text-xs text-(--apple-gray)">{archivedSidebarChats.length ? 'No active chats match.' : 'No matching chats.'}</p>}
                  {archivedSidebarChats.length > 0 && (
                    <section className="pt-3 mt-2 border-t border-(--border-color)">
                      <button
                        type="button"
                        aria-expanded={showArchivedChats}
                        onClick={() => setShowArchivedChats(value => !value)}
                        className="w-full flex items-center justify-between px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-(--apple-gray) hover:text-(--foreground)"
                      >
                        <span>Archived ({archivedSidebarChats.length})</span>
                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showArchivedChats ? 'rotate-180' : ''}`} />
                      </button>
                      {showArchivedChats && <div className="space-y-1">{archivedSidebarChats.map(renderChatListItem)}</div>}
                    </section>
                  )}
                </>
              )}
            </div>

            <div className="p-4 border-t border-(--border-color) space-y-2">
              <div className="flex items-center gap-3 p-4 bg-(--surface) rounded-md border border-(--border-color) mb-4 shadow-sm">
                <div className="w-10 h-10 rounded-lg bg-(--apple-blue) flex items-center justify-center text-xs font-semibold text-white shadow-lg overflow-hidden">
                  {user?.user_metadata?.avatar_url ? (
                     <img src={user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                     user?.email?.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-(--apple-gray) mb-0.5">Account</span>
                  <span className="text-[13px] font-semibold text-(--foreground) truncate">{user?.email}</span>
                </div>
                <div className="flex items-center gap-1">
                  <AppleTooltip text="Log Out">
                    <button onClick={handleLogout} className="p-2 hover:bg-(--surface-tertiary) rounded-xl transition-all"><LogOut className="w-4 h-4 text-(--apple-gray)" /></button>
                  </AppleTooltip>
                  <AppleTooltip text="Delete Account">
                    <button onClick={handleDeleteAccount} className="p-2 hover:bg-red-500/5 rounded-xl transition-all group/del"><UserMinus className="w-4 h-4 text-(--apple-gray) group-hover/del:text-red-500" /></button>
                  </AppleTooltip>
                </div>
              </div>
              {/* Mobile: compact icon row */}
              {isMobile ? (
                <div className="flex items-center gap-2 pt-1">
                  <AppleTooltip text="Saved Prompts">
                    <button
                      id="tutorial-prompts"
                      onClick={() => setShowPrompts(true)}
                      onContextMenu={e => openContextMenu(e, 'openPrompts')}
                      className="flex-1 flex items-center justify-center p-3 rounded-xl hover:bg-(--surface-tertiary) transition-all border border-(--border-color)"
                    >
                      <Command className="w-5 h-5 text-(--apple-blue)" />
                    </button>
                  </AppleTooltip>
                  <AppleTooltip text="Saved Responses">
                    <button
                      aria-label="Saved Responses"
                      aria-pressed={sidebarMode === 'saved'}
                      onClick={() => setSidebarMode('saved')}
                      className={`flex-1 flex items-center justify-center p-3 rounded-xl transition-all border border-(--border-color) ${sidebarMode === 'saved' ? 'bg-(--surface-tertiary)' : 'hover:bg-(--surface-tertiary)'}`}
                    >
                      <Bookmark className="w-5 h-5 text-(--apple-blue)" />
                    </button>
                  </AppleTooltip>
                  <AppleTooltip text="Settings">
                    <button
                      id="tutorial-settings"
                      onClick={() => { trackEvent('byok_opened'); setShowSettings(true); }}
                      onContextMenu={e => openContextMenu(e, 'openSettings')}
                      className="flex-1 flex items-center justify-center p-3 rounded-xl hover:bg-(--surface-tertiary) transition-all border border-(--border-color)"
                    >
                      <Settings className="w-5 h-5 text-(--apple-blue)" />
                    </button>
                  </AppleTooltip>
                  <AppleTooltip text={`Theme: ${theme}`}>
                    <button
                      onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
                      className="flex-1 flex items-center justify-center p-3 rounded-xl hover:bg-(--surface-tertiary) transition-all border border-(--border-color)"
                    >
                      {theme === 'light' ? <Sun className="w-5 h-5 text-(--apple-blue)" /> : theme === 'dark' ? <Moon className="w-5 h-5 text-(--apple-blue)" /> : <Monitor className="w-5 h-5 text-(--apple-blue)" />}
                    </button>
                  </AppleTooltip>
                </div>
              ) : (
                <>
                  <Button id="tutorial-prompts" variant="ghost" className="w-full justify-start gap-4 rounded-xl py-6 hover:bg-(--surface-tertiary) text-(--foreground)" onClick={() => { setShowPrompts(true); }} onContextMenu={e => openContextMenu(e, 'openPrompts')}>
                    <Command className="w-4 h-4 text-(--apple-blue)" />
                    <span className="text-[13px] font-semibold tracking-tight">Saved Prompts</span>
                    <span className="ml-auto text-[8px] font-mono text-(--apple-gray)">{getShortcutLabel('openPrompts')}</span>
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      aria-pressed={sidebarMode === 'saved'}
                      className={`flex-1 justify-start gap-3 rounded-xl py-5 hover:bg-(--surface-tertiary) text-(--foreground) ${sidebarMode === 'saved' ? 'bg-(--surface-tertiary)' : ''}`}
                      onClick={() => setSidebarMode('saved')}
                    >
                      <Bookmark className="w-4 h-4 text-(--apple-blue)" />
                      <span className="text-[13px] font-semibold tracking-tight">Saved</span>
                    </Button>
                    <Button id="tutorial-settings" variant="ghost" className="flex-1 justify-start gap-3 rounded-xl py-5 hover:bg-(--surface-tertiary) text-(--foreground)" onClick={() => { trackEvent('byok_opened'); setShowSettings(true); }} onContextMenu={e => openContextMenu(e, 'openSettings')}>
                      <Settings className="w-4 h-4 text-(--apple-blue)" />
                      <span className="text-[13px] font-semibold tracking-tight">Settings</span>
                    </Button>
                  </div>
                  <div className="pt-4 mt-2 border-t border-white/5">
                    <div className="flex bg-(--surface-tertiary) p-1 rounded-xl items-center border border-white/5">
                      <button onClick={() => setTheme('light')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${theme === 'light' ? 'bg-(--foreground) text-(--background) shadow-sm' : 'text-(--apple-gray) hover:text-(--foreground)'}`}>
                        <Sun className="w-3.5 h-3.5" />Light
                      </button>
                      <button onClick={() => setTheme('dark')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${theme === 'dark' ? 'bg-(--foreground) text-(--background) shadow-sm' : 'text-(--apple-gray) hover:text-(--foreground)'}`}>
                        <Moon className="w-3.5 h-3.5" />Dark
                      </button>
                      <button onClick={() => setTheme('system')} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${theme === 'system' ? 'bg-(--foreground) text-(--background) shadow-sm' : 'text-(--apple-gray) hover:text-(--foreground)'}`}>
                        <Monitor className="w-3.5 h-3.5" />Auto
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <OnboardingTutorial 
        step={onboardingStep} 
        isDemo={isDemo}
        hasInteracted={hasInteracted}
        onNext={() => {
          trackEvent('sidebar_jump', { step: onboardingStep })
          setOnboardingStep(s => s + 1)
        }} 
        onComplete={() => {
          trackEvent('tutorial_completed')
          setOnboardingStep(-1)
          setShowBigSignup(true)
          localStorage.setItem('Frow_onboarding_shown', 'true')
        }}
      />

      <AnimatePresence>
        {showBigSignup && (
          <BigSignupModal onClose={() => setShowBigSignup(false)} onAction={() => {
            trackEvent('signup_started')
            router.push('/auth')
          }} />
        )}
      </AnimatePresence>

      <motion.div layout transition={{ type: 'spring', damping: 32, stiffness: 180 }} className={`flex-1 min-w-0 overflow-hidden flex flex-col relative bg-(--background) ${isMobile ? 'pt-14' : ''}`}>
        <AnimatePresence>
          {isMobile && (isNavOpen || isSidebarOpen) && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { setIsNavOpen(false); setIsSidebarOpen(false); }} className="absolute inset-0 bg-black/60 backdrop-blur-sm z-40" />
          )}
        </AnimatePresence>

          <div className="flex items-center absolute left-6 top-6 z-30 gap-4">
            <button onClick={() => { setIsNavOpen(true); }} className="hover:text-(--apple-blue) transition-all flex items-center gap-2 group">
              <Menu className="w-6 h-6 group-hover:scale-110" />
            </button>
          </div>

        {isMobile && (
          <div className="absolute top-0 left-0 right-0 h-14 border-b border-(--border-color) bg-(--surface-secondary)/40 backdrop-blur-xl flex items-center justify-between px-4 z-40">
            <button onClick={() => { setIsNavOpen(true); }} className="p-2 hover:bg-(--surface-tertiary) rounded-xl"><Menu className="w-5 h-5 text-(--apple-gray)" /></button>
            <h1 className="font-bold text-[13px] tracking-tight text-(--foreground)">Frow</h1>
            <div className="flex items-center gap-1">
               {currentChatId && (
                  <button onClick={() => { shareChat(); }} className="p-2 hover:bg-white/5 rounded-xl text-(--apple-blue) transition-all active:scale-95">
                     <Share2 className="w-5 h-5" />
                  </button>
               )}
                <button onClick={() => { createNewChat(); if (isMobile) setIsNavOpen(false); }} className="p-2 hover:bg-(--surface-tertiary) rounded-xl text-(--foreground) transition-all active:scale-95">
                   <Plus className="w-5 h-5" />
                </button>
                <button onClick={() => { setIsSidebarOpen(!isSidebarOpen); }} className={`p-2 rounded-xl transition-all ${isSidebarOpen ? 'text-(--apple-blue)' : 'text-(--apple-gray)'}`}><History className="w-5 h-5" /></button>
            </div>
          </div>
        )}

        {/* Desktop Header Actions */}
        {!isMobile && (
               <div className="absolute top-8 right-8 z-40 flex items-center gap-3">
              {currentChatId && (
                 <Button 
                   variant="ghost" 
                   size="sm" 
                   onClick={() => { shareChat(); }}
                   onContextMenu={e => openContextMenu(e, 'shareChat')}
                   className="rounded-(--radius-pill) px-5 py-5 flex items-center gap-2 border-none bg-white text-black hover:bg-gray-100 shadow-xl font-semibold text-[13px] transition-all"
                 >
                   {isSharedRecently ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Share2 className="w-3.5 h-3.5" />}
                   <span className={isSharedRecently ? "text-green-500" : ""}>{isSharedRecently ? 'Shared' : 'Share Chat'}</span>
                 </Button>
              )}
              <button 
               onContextMenu={e => openContextMenu(e, 'toggleSidebar')} 
               onClick={() => { setIsSidebarOpen(!isSidebarOpen); setHasDiscoveredSidebar(true); localStorage.setItem('Frow_sidebar_discovered', 'true'); }} 
               className={`relative p-3 rounded-(--radius-pill) transition-all shadow-xl ${isSidebarOpen ? 'bg-(--apple-blue) text-white' : 'bg-(--surface) text-(--apple-gray) hover:text-(--foreground)'}`}
              >
                {!hasDiscoveredSidebar && messages.length > 2 && (
                   <span className="absolute -top-1 -right-1 flex h-3 w-3">
                     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                     <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                   </span>
                )}
                <History className="w-5 h-5" />
              </button>
           </div>
        )}

        {/* Conversation Minimap */}
        {messages.filter(m => m.role === 'user').length > 0 && (
           <div className="absolute right-2 md:right-6 top-32 bottom-40 w-4 z-40 opacity-50 hover:opacity-100 transition-opacity flex flex-col items-center justify-center">
              <div className="flex flex-col items-center gap-2.5">
                {messages.filter(m => m.role === 'user').map((m) => {
                  const isActive = activeSidebarMsgId === m.id
                  return (
                    <button
                      key={m.id}
                      onClick={() => { setIsSidebarOpen(true); scrollToMessage(getResponseAnchorId(messages, m.id)); }}
                      className={`w-2.5 h-2.5 rounded-full transition-all z-10 ${isActive ? 'bg-purple-500 scale-125 shadow-[0_0_10px_rgba(168,85,247,0.5)]' : 'bg-gray-600 hover:bg-purple-400'}`}
                    />
                  )
                })}
              </div>
           </div>
        )}

        <div 
           className={`flex-1 min-w-0 overflow-x-hidden ${messages.length === 0 ? 'overflow-y-hidden' : 'overflow-y-auto'} custom-scrollbar scroll-smooth relative z-10`} 
           id="chat-messages-container"
           onScroll={(e) => {
              const target = e.currentTarget
              
              // Throttle via requestAnimationFrame to avoid synchronous layout trashing
              if (!target.dataset.scrollQueued) {
                 target.dataset.scrollQueued = 'true'
                 requestAnimationFrame(() => {
                    const { scrollTop, scrollHeight, clientHeight } = target
                    if (currentChatId) {
                       setChatScrolls(prev => ({ ...prev, [currentChatId]: scrollTop }))
                    }
                    const isScrolledUp = scrollHeight - scrollTop - clientHeight > 300
                    setShowJumpToBottom(isScrolledUp)
                    userScrolledUpRef.current = isScrolledUp
                    
                    // Feature 2: Sidebar minimap active position — use scroll ratio
                    // instead of querySelectorAll+getBoundingClientRect to avoid reflow.
                    const userMsgs = messages.filter(m => m.role === 'user')
                    if (userMsgs.length > 0 && scrollHeight > clientHeight) {
                       const ratio = Math.min(1, scrollTop / (scrollHeight - clientHeight))
                       const idx = Math.min(userMsgs.length - 1, Math.floor(ratio * userMsgs.length))
                       setActiveSidebarMsgId(userMsgs[idx].id)
                    }
                    delete target.dataset.scrollQueued
                 })
              }
           }}
        >
          {fetchingMessages ? (
            <div className="max-w-3xl mx-auto p-6 md:p-10 space-y-8">
              <Skeleton className="h-32 w-full rounded-2xl bg-white/5" />
              <Skeleton className="h-24 w-[80%] rounded-2xl bg-white/5" />
              <Skeleton className="h-32 w-full rounded-2xl bg-white/5" />
            </div>
          ) : messages.length === 0 ? (
            <EmptyState 
              onCreateNew={() => createNewChat()} 
              onSelectPrompt={(prompt) => { setInput(prompt); document.getElementById('chat-input')?.focus() }}
            />
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-8 md:p-10 space-y-12 pb-32">
              <div className="space-y-12">
                {messages.map((msg, i) => (
                  <div
                    key={msg.id}
                    className="msg-entry"
                  >
                    <MessageBubble
                      msg={msg}
                      isLast={i === messages.length - 1}
                      loading={loading}
                      isEditing={editingMessageId === msg.id}
                      editValue={editValue}
                      setEditValue={setEditValue}
                      cancelEdit={cancelEdit}
                      submitEdit={submitEdit}
                      handleEditMessage={handleEditMessage}
                      copyToClipboard={copyToClipboard}
                      exportAsImage={exportAsImage}
                      onRegenerate={() => sendMessage(undefined, messages[i - 1]?.content)}
                      isMobile={isMobile}
                      highlightedAnchor={highlightedAnchor}
                      savedMemoryMsgId={savedMemoryMsgId}
                      bookmarkedMessages={bookmarkedMessages}
                      markdownComponents={memoizedMarkdownComponents}
                      cleanContent={cleanDisplayContent(msg.content)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} className="h-20" />
        </div>

        <div className="p-4 md:p-12 relative z-20">
           <div id="tutorial-input" className="w-full max-w-4xl mx-auto relative group">
              <AnimatePresence>
                {showJumpToBottom && (
                  <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    onClick={scrollToBottom}
                    className="absolute -top-14 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-4 py-2 rounded-full text-xs font-bold shadow-xl flex items-center gap-2 hover:bg-blue-500 transition-all z-50 hover:scale-105 active:scale-95"
                  >
                    <ArrowDown className="w-3 h-3" />
                    Return to latest
                  </motion.button>
                )}
              </AnimatePresence>
              <form onSubmit={sendMessage}>
                <ChatInput 
                  input={input} 
                  setInput={setInput} 
                  sendMessage={sendMessage} 
                  loading={loading} 
                  startVoiceInput={startVoiceInput} 
                  isListening={isListening} 
                  fileInputRef={fileInputRef} 
                  imageInputRef={imageInputRef} 
                  currentChatId={currentChatId} 
                  setChatDrafts={setChatDrafts} 
                  isMobile={isMobile} 
                  stopResponding={stopResponding} 
                  setAttachedFile={setAttachedFile}
                />
                
                {/* Model Selection Dropdown */}
                <ModelSelector selectedModel={selectedModel} onSelectModel={handleModelChange} />
              </form>

              {/* Hidden document/file input */}
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".txt,.md,.csv,.json,.xml,.html,.js,.ts,.py,.java,.c,.cpp,.cs,.go,.rs,.rb,.php,.yaml,.yml,.toml,.ini,.sh,.bat,.sql,.pdf"
                onChange={handleFileUpload}
              />

              {/* Hidden image input */}
              <input
                ref={imageInputRef}
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleFileUpload}
              />

              {/* Attached file chip */}
              {attachedFile && (
                <div className="flex items-center gap-2 mt-3 px-1">
                  <div data-context-file="true" className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-(--surface-tertiary) border border-(--border-color) text-sm text-(--foreground) font-medium max-w-xs truncate">
                    {attachedFile.type === 'image' ? (
                      <img src={attachedFile.content} alt={attachedFile.name} className="w-5 h-5 object-cover rounded-md shrink-0" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-(--apple-blue) shrink-0" />
                    )}
                    <span className="truncate">{attachedFile.name}</span>
                    <button onClick={() => setAttachedFile(null)} className="ml-1 text-(--apple-gray) hover:text-red-500 shrink-0 transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="text-xs text-(--apple-gray)">
                    {attachedFile.type === 'image' ? 'AI will see this image' : 'AI will read this file'}
                  </span>
                </div>
              )}
              
              {messages.length > 0 && (
                <div className="hidden md:flex justify-between items-center mt-6 px-4">
                   <div className="flex items-center gap-3">
                      <span className="text-[9px] font-black text-(--apple-gray) uppercase tracking-[0.4em]">GPT-4o</span>
                      <div className="w-1 h-1 rounded-full bg-(--apple-gray)" />
                      <span className="text-[9px] font-black text-(--apple-gray) uppercase tracking-[0.4em]">Optimized Inference</span>
                   </div>
                   <p className="text-[9px] font-bold text-(--apple-gray) uppercase tracking-widest opacity-50">âŒ˜ + Enter to dispatch</p>
                </div>
              )}
           </div>
        </div>
      </motion.div>

      {/* Mascot Feedback Toast */}
      <AnimatePresence>
        {mascotMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="fixed bottom-36 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-(--surface) border border-white/10 rounded-full px-5 py-3 shadow-2xl shadow-black/40 backdrop-blur-xl"
          >
            <div className="w-8 h-8 shrink-0">
              <img src="/Frow.svg" alt="Frow" className="w-full h-full object-contain" />
            </div>
            <span className="text-[13px] font-semibold text-(--foreground) tracking-tight">{mascotMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global shortcut context menu */}
      <ShortcutContextMenu
        state={contextMenu}
        currentKey={contextMenu ? shortcuts[contextMenu.shortcutId] : ''}
        onAssign={updateShortcut}
        onClose={() => setContextMenu(null)}
      />
      <FrowContextMenu state={frowContextMenu} onClose={() => setFrowContextMenu(null)} />

      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            layout
            initial={isMobile ? { x: '100%' } : { width: 0, opacity: 0 }}
            animate={isMobile ? { x: 0 } : { width: 320, opacity: 1 }}
            exit={isMobile ? { x: '100%' } : { width: 0, opacity: 0 }}
            transition={{ type: 'spring', damping: 32, stiffness: 180 }}
            className={`${isMobile ? 'absolute inset-y-0 right-0 w-[85%] z-50' : 'w-80 relative'} border-l border-(--border-color) flex flex-col bg-(--surface-secondary)/80 backdrop-blur-3xl h-full shadow-2xl sidebar-tint`}
          >
            <div className="flex flex-col h-full">
              {/* Guest Banner */}
              {isGuest && (
                <div className="m-4 p-4 rounded-2xl bg-(--surface) border border-blue-500/30 shadow-lg shadow-blue-500/10 relative overflow-hidden group">
                  <div className="absolute -right-6 -bottom-6 w-28 h-28 opacity-10 group-hover:opacity-20 transition-opacity">
                    <img src="/Frow.svg" alt="Frow" className="w-full h-full object-contain" />
                  </div>
                  <div className="flex items-start gap-3 relative z-10">
                    <div className="w-10 h-10 rounded-2xl bg-(--apple-blue) flex items-center justify-center shrink-0 shadow-xl overflow-hidden border border-white/10">
                      <img src="/Frow.svg" alt="Frow" className="w-8 h-8 object-contain" />
                    </div>
                    <div className="flex flex-col">
                      <h3 className="text-[13px] font-bold tracking-tight text-(--foreground)">Unlock Infinite Flow</h3>
                      <p className="text-[11px] text-(--apple-gray) font-medium leading-relaxed mt-1">
                        Persistent history, intelligent AI memory, and cross-device sync.
                      </p>
                      <button 
                        onClick={() => { 
                          trackEvent('signup_started', { location: 'guest_banner' });
                          router.push('/auth'); 
                        }}
                        className="mt-4 w-full py-2.5 bg-(--apple-blue) hover:bg-blue-600 text-white text-[11px] font-bold tracking-tight rounded-xl transition-all active:scale-95 shadow-lg"
                      >
                        Claim My Workspace
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Identity & Memory Card */}
              <div id="tutorial-memory" className="p-6 border-b border-(--border-color) bg-(--surface-secondary)">
                <div className="flex items-center justify-between mb-6">
                   <div className="flex items-center gap-4">
                      <div className="w-12 h-12 squircle bg-(--apple-blue) flex items-center justify-center font-bold text-white shadow-xl uppercase overflow-hidden">
                         {user?.user_metadata?.avatar_url ? (
                            <img src={user.user_metadata.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                         ) : (
                            user?.email?.[0] || 'U'
                         )}
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[14px] font-bold tracking-tight text-(--foreground) truncate max-w-35">
                            {user?.user_metadata?.full_name || user?.email?.split('@')[0]}
                         </span>
                         <span className="text-[11px] font-medium tracking-tight text-(--apple-gray)">System Operator</span>
                      </div>
                   </div>
                   <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="rounded-xl"><X className="w-4 h-4" /></Button>
                </div>

                {profileMemories.length > 0 && (
                   <div className="space-y-3">
                      <div className="flex items-center justify-between">
                         <h3 className="text-[11px] font-bold uppercase tracking-widest text-(--apple-blue)">Memory Store</h3>
                         <span className="text-[10px] font-bold bg-blue-500/10 text-(--apple-blue) px-2.5 py-1 rounded-full">{profileMemories.length} Facts</span>
                      </div>
                      <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto custom-scrollbar pr-2">
                         {profileMemories.slice(0, 5).map((mem, i) => {
                            const cleaned = typeof mem === 'string' ? (mem.includes('|') ? mem.split('|').slice(1).join('|').trim() : mem) : JSON.stringify(mem);
                            return (
                               <div key={i} className="px-3 py-1.5 rounded-xl bg-(--surface) text-[10px] font-medium text-(--apple-gray)">
                                  {cleaned.length > 25 ? cleaned.slice(0, 25) + '...' : cleaned}
                               </div>
                            );
                         })}
                         {profileMemories.length > 5 && (
                            <button onClick={() => setShowSettings(true)} className="text-[8px] font-bold text-blue-500 hover:underline pl-1">+ More</button>
                         )}
                      </div>
                   </div>
                )}
              </div>

              {/* Chat Index (Session Data) */}
              <div id="tutorial-history" className="p-5 border-b border-white/5 flex flex-col shrink-0 gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-black text-[9px] uppercase tracking-[0.4em] text-gray-600 pt-1 flex items-center gap-2">
                     {sidebarMode === 'saved' ? <Bookmark className="w-3 h-3" /> : <Activity className="w-3 h-3" />}
                     {sidebarMode === 'saved' ? 'Saved' : `Session ${sidebarMode === 'map' ? 'Map' : 'Flow'}`}
                  </h2>
                  <div className="flex bg-(--surface-tertiary) p-1 rounded-lg">
                    <button onClick={() => setSidebarMode('flow')} className={`p-1 rounded-md transition-colors ${sidebarMode === 'flow' ? 'bg-(--foreground) text-(--background) shadow-sm' : 'text-(--apple-gray) hover:text-(--foreground)'}`}><List className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setSidebarMode('map')} className={`p-1 rounded-md transition-colors ${sidebarMode === 'map' ? 'bg-(--foreground) text-(--background) shadow-sm' : 'text-(--apple-gray) hover:text-(--foreground)'}`}><MapIcon className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                {isDemo && showDemoTooltip && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 p-3 bg-blue-600 rounded-xl shadow-lg relative"
                  >
                    <p className="text-[10px] font-black text-white uppercase tracking-widest leading-relaxed">
                      ðŸ’¡ Click any item below to jump instantly to that part of the conversation.
                    </p>
                    <div className="absolute -top-1 left-4 w-2 h-2 bg-blue-600 rotate-45" />
                  </motion.div>
                )}
                {isDemo && (
                  <div className="space-y-2 mt-4">
                    {demoSidebarItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => scrollToMessage(getResponseAnchorId(messages, item.targetId))}
                        className="w-full text-left p-4 rounded-2xl border border-blue-500/10 bg-blue-500/5 hover:bg-blue-600/10 hover:border-blue-500/30 transition-all group active:scale-[0.98] flex items-center gap-3"
                      >
                         <span className="text-[10px] font-black w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-blue-500/20 text-blue-400 group-hover:bg-blue-500 group-hover:text-white transition-all">
                            {item.label[0]}
                         </span>
                         <span className="text-[11px] font-bold text-gray-400 group-hover:text-white transition-colors">{item.label}</span>
                      </button>
                    ))}
                  </div>
                )}
                {sidebarMode === 'flow' && !isDemo && (
                  <div className="relative">
                    <Search className="w-3 h-3 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                    <input
                      id="sidebar-search"
                      type="text"
                      placeholder="Search flow (Ctrl/Cmd+K)"
                      value={sidebarSearch}
                      onChange={(e) => setSidebarSearch(e.target.value)}
                      className="w-full bg-(--surface) border border-(--border-color) rounded-lg py-2 pl-8 pr-3 text-xs text-(--foreground) placeholder-(--apple-gray) focus:outline-none focus:border-blue-500/50 transition-colors shadow-sm"
                    />
                  </div>
                )}
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                {sidebarMode === 'saved' ? (
                  savedResponsesError ? (
                    <p role="alert" className="px-3 py-6 text-center text-xs text-red-400">{savedResponsesError}</p>
                  ) : savedResponsesLoading ? (
                    <p className="px-3 py-6 text-center text-xs text-(--apple-gray)">Loading saved responses…</p>
                  ) : savedResponses.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center p-6 mt-10 space-y-3 text-(--apple-gray)">
                      <Bookmark className="w-7 h-7 opacity-50" />
                      <p className="text-xs font-semibold">No saved items yet.</p>
                      <p className="text-[10px] opacity-70">Save an assistant response from its right-click menu, or star a message in Flow.</p>
                    </div>
                  ) : (
                    savedResponses.map(message => (
                      <div key={message.id} className="flex items-start gap-1 rounded-xl border border-(--border-color) bg-(--surface) hover:bg-(--surface-tertiary) transition-colors">
                        <button
                          type="button"
                          onClick={() => {
                            trackEvent('sidebar_click', { type: 'saved_response', messageId: message.id })
                            if (message.chat_id === currentChatId && !fetchingMessages && messages.some(item => item.id === message.id)) {
                              scrollToMessage(message.id)
                            } else {
                              setPendingSavedMessageId(message.id)
                              if (message.chat_id !== currentChatId) setCurrentChatId(message.chat_id)
                            }
                            if (isMobile) setIsSidebarOpen(false)
                          }}
                          title={message.content}
                          className="min-w-0 flex-1 p-3 text-left"
                        >
                          <span className="block text-[9px] font-bold uppercase tracking-wider text-(--apple-blue) truncate">{message.chatTitle}</span>
                          <span className="mt-1 block text-[11px] leading-relaxed text-(--foreground) line-clamp-3">{message.content}</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Remove saved item"
                          title="Remove from saved"
                          onClick={event => removeSavedBookmark(message.chat_id, message.id, event)}
                          className="p-2 mt-1 mr-1 text-yellow-500 hover:text-(--foreground) rounded-lg"
                        >
                          <Star className="w-3.5 h-3.5" fill="currentColor" />
                        </button>
                      </div>
                    ))
                  )
                ) : sidebarMode === 'map' ? (
                   chatMap.map((section, sidx) => (
                      <div key={sidx} className="space-y-3 mb-6">
                         <h3 className="text-[10px] font-black uppercase tracking-widest text-blue-500 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                            {section.title}
                         </h3>
                         <div className="space-y-2 border-l border-(--border-color) ml-0.5 pl-3">
                            {section.messages.map((msg) => (
                               <button
                                 key={msg.id}
                                 onClick={() => { 
                                   trackEvent('sidebar_click', { type: 'thread_anchor' });
                                   scrollToMessage(getResponseAnchorId(messages, msg.id));
                                   if (isMobile) setIsSidebarOpen(false); 
                                 }}
                                 onDoubleClick={() => copyToClipboard(window.location.href.split('#')[0] + '#msg-' + getResponseAnchorId(messages, msg.id))}
                                 title={msg.content}
                                 className={`w-full text-left p-2 rounded-xl transition-all group flex items-center gap-2 ${activeSidebarMsgId === msg.id ? 'bg-(--surface-tertiary) ring-1 ring-blue-500/30' : 'hover:bg-(--surface-tertiary)'}`}
                               >
                                  <span className="w-1 h-1 rounded-full bg-(--apple-gray) group-hover:bg-(--foreground) transition-colors shrink-0" />
                                  <span className="text-[11px] font-medium text-(--apple-gray) group-hover:text-(--foreground) truncate transition-colors">
                                    {msg.content}
                                  </span>
                               </button>
                            ))}
                         </div>
                      </div>
                   ))
                ) : (
                   messages
                     .filter(m => m.role === 'user')
                     .filter(m => sidebarSearch.trim() === '' || (typeof m.content === 'string' && m.content.toLowerCase().includes(sidebarSearch.toLowerCase())))
                     .map((msg, idx) => {
                       const isBookmarked = bookmarkedMessages.has(msg.id)
                       const isActive = highlightedMessageId === msg.id
                       return (
                         <button
                           key={msg.id}
                           onClick={() => { 
                             trackEvent('sidebar_click', { type: 'chat_select' });
                             scrollToMessage(getResponseAnchorId(messages, msg.id));
                             if (isMobile) setIsSidebarOpen(false); 
                           }}
                           onDoubleClick={() => copyToClipboard(window.location.href.split('#')[0] + '#msg-' + getResponseAnchorId(messages, msg.id))}
                           title={typeof msg.content === 'string' ? msg.content : "Message preview"}
                           className={`w-full text-left p-4 rounded-2xl border transition-all group active:scale-[0.98] relative overflow-hidden ${isActive || activeSidebarMsgId === msg.id ? 'bg-blue-600/10 border-blue-500/30' : 'border-white/3 bg-white/1 hover:bg-blue-600/5 hover:border-blue-500/20'}`}
                         >
                           <div className="flex items-center justify-between gap-4 relative z-10">
                             <div className="flex items-center gap-3 min-w-0 flex-1">
                               <span 
                                 onClick={(e) => { e.stopPropagation(); copyToClipboard(window.location.href.split('#')[0] + '#msg-' + getResponseAnchorId(messages, msg.id)); }}
                                 title="Click to copy response link"
                                 className={`cursor-pointer active:scale-95 text-[10px] font-black w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${isActive || isBookmarked ? 'text-blue-400 bg-blue-500/20 border-blue-500/30' : 'text-gray-500 bg-white/5 border-white/5 group-hover:text-blue-500'}`}
                               >
                                  {idx + 1}
                               </span>
                               <span className={`text-xs font-bold truncate transition-colors ${isActive || isBookmarked ? 'text-gray-200' : 'text-gray-500 group-hover:text-white'}`}>
                                 {typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)}
                               </span>
                             </div>
                             <button onClick={(e) => toggleBookmark(msg.id, e)} className={`p-1 rounded-md transition-all ${isBookmarked ? 'opacity-100 text-yellow-500' : 'opacity-0 group-hover:opacity-100 text-gray-600 hover:text-white hover:bg-white/10'}`}>
                                <Star className="w-3.5 h-3.5" fill={isBookmarked ? "currentColor" : "none"} />
                             </button>
                           </div>
                           <div className={`absolute inset-y-0 left-0 w-1 bg-blue-600 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} />
                         </button>
                       )
                   })
                )}
                {messages.filter(m => m.role === 'user').length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center p-10 space-y-6 opacity-20 filter grayscale">
                    <Globe className="w-12 h-12" />
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] leading-loose">Waiting for interaction to index flow...</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} shortcuts={shortcuts} updateShortcut={updateShortcut} resetShortcuts={resetShortcuts} />}
      {showPrompts && <PromptManager userId={user?.id} onClose={() => setShowPrompts(false)} onSelect={(p) => setInput(p)} />}
    </div>
  )
}

function SettingsModal({ onClose, shortcuts, updateShortcut, resetShortcuts }: { onClose: () => void, shortcuts: any, updateShortcut: (id: ShortcutId, key: string) => void, resetShortcuts: () => void }) {
  const [activeTab, setActiveTab] = useState<'general' | 'personalization' | 'shortcuts'>('general')
  const [keys, setKeys] = useState({ groq: '', gemini: '', openai: '' })
  const [configured, setConfigured] = useState({ groq: false, gemini: false, openai: false })
  const [removing, setRemoving] = useState<null | 'groq' | 'gemini' | 'openai'>(null)
  const [profile, setProfile] = useState({ custom_instructions: '', ai_memory: [] as string[] })
  const [showMemories, setShowMemories] = useState(false)
  const [newMemory, setNewMemory] = useState('')
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  // Load only whether keys are configured; key values are never sent to the client.
  const loadByokStatus = async () => {
    try {
      const res = await fetch('/api/byok')
      if (!res.ok) return
      const data = await res.json().catch(() => null)
      if (data?.configured) {
        setConfigured({
          groq: Boolean(data.configured.groq),
          gemini: Boolean(data.configured.gemini),
          openai: Boolean(data.configured.openai),
        })
      }
    } catch {
      // Non-fatal: status badges simply stay unset.
    }
  }

  useEffect(() => {
    loadByokStatus()

    // Load server profile
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
        if (data) {
          let memoryArray: string[] = []
          try {
             if (Array.isArray(data.ai_memory)) memoryArray = data.ai_memory as string[]
             else if (typeof data.ai_memory === 'string') memoryArray = JSON.parse(data.ai_memory)
          } catch (e) { }
          setProfile({ 
             custom_instructions: data.custom_instructions || '', 
             ai_memory: Array.isArray(memoryArray) ? memoryArray : [] 
          })
        }
      }
    }
    loadProfile()
  }, [])

  const saveAll = async () => {
    setSaving(true)
    try {
      // Persist any newly entered keys to the encrypted server vault.
      // Empty inputs are treated as "leave unchanged"; use Remove to clear a key.
      for (const provider of ['groq', 'gemini', 'openai'] as const) {
        const key = keys[provider].trim()
        if (!key) continue
        const res = await fetch('/api/byok', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider, key }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || `Failed to save ${provider} key`)
        }
      }

      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { error } = await supabase.from('profiles').upsert({
          id: user.id,
          custom_instructions: profile.custom_instructions,
          ai_memory: profile.ai_memory,
          updated_at: new Date().toISOString()
        })
        if (error) throw error
      }

      // Clear the write-only inputs now that the server holds the keys.
      setKeys({ groq: '', gemini: '', openai: '' })
      await loadByokStatus()
      toast("Configuration updated", "success")
      onClose()
    } catch (err: any) {
      toast(`Save failed: ${err.message}`, "error")
    } finally {
      setSaving(false)
    }
  }

  const removeStoredKey = async (provider: 'groq' | 'gemini' | 'openai') => {
    setRemoving(provider)
    try {
      const res = await fetch(`/api/byok?provider=${provider}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || `Failed to remove ${provider} key`)
      }
      setConfigured(prev => ({ ...prev, [provider]: false }))
      setKeys(prev => ({ ...prev, [provider]: '' }))
      toast(`${provider} key removed`, "success")
    } catch (err: any) {
      toast(`Remove failed: ${err.message}`, "error")
    } finally {
      setRemoving(null)
    }
  }

  const addMemory = () => {
    if (!newMemory.trim()) return
    setProfile(prev => ({ ...prev, ai_memory: [...prev.ai_memory, newMemory.trim()] }))
    setNewMemory('')
  }

  const removeMemory = (index: number) => {
    setProfile(prev => ({ ...prev, ai_memory: prev.ai_memory.filter((_, i) => i !== index) }))
  }

  /** Generate a detailed but concise summary from raw memory entries. */
  const generateMemorySummary = (memories: string[]): string => {
    if (!memories || memories.length === 0) return 'No memories saved yet.'
    const summaryParts = memories
      .slice(0, 3)
      .map(m => {
        const text = typeof m === 'string' ? m : JSON.stringify(m)
        return text.length > 80 ? text.slice(0, 77) + '...' : text
      })
    if (memories.length > 3) {
      return `${summaryParts.join('. ')}. And ${memories.length - 3} more saved fact${memories.length - 3 !== 1 ? 's' : ''}.`
    }
    return summaryParts.join('. ') + '.'
  }

  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="absolute inset-0 bg-black/80 backdrop-blur-md" 
        onClick={onClose}
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 220 }}
        className="w-full max-w-2xl relative z-20"
      >
        <div className="glass rounded-[2.5rem] overflow-hidden apple-shadow border border-(--border-color) flex flex-col max-h-[85vh]">
          <div className="p-8 border-b border-(--border-color) flex items-center justify-between">
             <div className="flex items-center gap-4">
                <div className="w-10 h-10 squircle bg-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                   <Settings className="w-5 h-5 text-white" />
                </div>
                <div>
                    <h3 className="text-sm font-black uppercase tracking-[0.3em] text-(--foreground)">Workspace Infrastructure</h3>
                   <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">Configure your intelligent environment</p>
                </div>
             </div>
              <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl hover:bg-(--surface-tertiary)"><X className="w-5 h-5 text-(--apple-gray)" /></Button>
          </div>

          <div className="flex bg-white/1 px-8 py-2 gap-8 border-b border-white/5">
             {['general', 'personalization', 'shortcuts'].map((tab) => (
                <button 
                  key={tab}
                  onClick={() => setActiveTab(tab as any)}
                  className={`py-4 text-[9px] font-black uppercase tracking-[0.4em] transition-all relative ${
                    activeTab === tab ? 'text-(--foreground)' : 'text-(--apple-gray) hover:text-(--foreground)'
                  }`}
                >
                  {tab}
                  {activeTab === tab && (
                     <motion.div layoutId="settings-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-purple-500 rounded-full" />
                  )}
                </button>
             ))}
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
            {activeTab === 'general' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ type: 'spring', damping: 30, stiffness: 250 }}
                className="space-y-6"
              >
                <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-300">
                  <p className="font-semibold mb-1">Bring Your Own Key (BYOK)</p>
                  <p className="text-[11px] text-gray-300">
                    Add your personal API keys to bypass rate limits and server quotas. Keys are encrypted and stored server-side; they are never exposed to the browser.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between ml-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400">Groq API Key (Speed &amp; Coding)</label>
                    {configured.groq && (
                      <button
                        type="button"
                        onClick={() => removeStoredKey('groq')}
                        disabled={removing === 'groq'}
                        className="text-[9px] font-black uppercase tracking-widest text-emerald-400/80 hover:text-red-400 transition-colors disabled:opacity-40"
                      >
                        {removing === 'groq' ? 'Removing…' : 'Stored ✓ Remove'}
                      </button>
                    )}
                  </div>
                  <Input 
                    type="password" 
                    value={keys.groq} 
                    onChange={(e) => setKeys({...keys, groq: e.target.value})} 
                    placeholder={configured.groq ? 'Stored securely — enter a new key to replace' : 'gsk_••••••••••••••••••••••••••••••••••••'} 
                    className="bg-white/5 py-6 rounded-2xl border-white/5 focus:ring-1 focus:ring-purple-500/30 font-mono text-xs" 
                  />
                  <p className="text-[10px] text-gray-500 ml-2">Powers Llama 3.3, 3.1, and ultra-fast generation.</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between ml-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400">Google Gemini API Key (Vision &amp; Multimodal)</label>
                    {configured.gemini && (
                      <button
                        type="button"
                        onClick={() => removeStoredKey('gemini')}
                        disabled={removing === 'gemini'}
                        className="text-[9px] font-black uppercase tracking-widest text-emerald-400/80 hover:text-red-400 transition-colors disabled:opacity-40"
                      >
                        {removing === 'gemini' ? 'Removing…' : 'Stored ✓ Remove'}
                      </button>
                    )}
                  </div>
                  <Input 
                    type="password" 
                    value={keys.gemini} 
                    onChange={(e) => setKeys({...keys, gemini: e.target.value})} 
                    placeholder={configured.gemini ? 'Stored securely — enter a new key to replace' : 'AIzaSy••••••••••••••••••••••••••••••••'} 
                    className="bg-white/5 py-6 rounded-2xl border-white/5 focus:ring-1 focus:ring-purple-500/30 font-mono text-xs" 
                  />
                  <p className="text-[10px] text-gray-500 ml-2">Powers Gemini 2.5 Flash and multimodal/image queries.</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between ml-2">
                    <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-400">OpenAI API Key (Fallback)</label>
                    {configured.openai && (
                      <button
                        type="button"
                        onClick={() => removeStoredKey('openai')}
                        disabled={removing === 'openai'}
                        className="text-[9px] font-black uppercase tracking-widest text-emerald-400/80 hover:text-red-400 transition-colors disabled:opacity-40"
                      >
                        {removing === 'openai' ? 'Removing…' : 'Stored ✓ Remove'}
                      </button>
                    )}
                  </div>
                  <Input 
                    type="password" 
                    value={keys.openai} 
                    onChange={(e) => setKeys({...keys, openai: e.target.value})} 
                    placeholder={configured.openai ? 'Stored securely — enter a new key to replace' : 'sk-••••••••••••••••••••••••••••••••••••'} 
                    className="bg-white/5 py-6 rounded-2xl border-white/5 focus:ring-1 focus:ring-purple-500/30 font-mono text-xs" 
                  />
                  <p className="text-[10px] text-gray-500 ml-2">Powers OpenAI fallback models.</p>
                </div>
              </motion.div>
            )}

            {activeTab === 'personalization' && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }} 
                transition={{ type: 'spring', damping: 30, stiffness: 250 }}
                className="space-y-10"
              >
                <div className="space-y-4">
                  <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-500 ml-2">AI Instructions</label>
                  <textarea 
                    value={profile.custom_instructions}
                    onChange={(e) => setProfile({...profile, custom_instructions: e.target.value})}
                    className="w-full bg-white/5 border border-white/5 rounded-3xl p-6 text-sm font-bold outline-none focus:border-purple-500/50 min-h-40 resize-none custom-scrollbar transition-all"
                    placeholder="Define how the AI should behave..."
                  />
                </div>

                <div className="space-y-4">
                  <label className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-500 ml-2">AI Memory</label>
                  <div className="flex gap-3">
                    <Input 
                      value={newMemory}
                      onChange={(e) => setNewMemory(e.target.value)}
                      placeholder="Save a fact..."
                      className="bg-white/5 border-white/5 rounded-2xl h-14 text-sm"
                      onKeyDown={(e) => e.key === 'Enter' && addMemory()}
                    />
                    <Button onClick={addMemory} className="h-14 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl px-6"><Plus className="w-5 h-5" /></Button>
                  </div>
                  <div className="space-y-3">
                    {profile.ai_memory.length > 0 && (
                      <div className="mt-4 p-6 rounded-2xl bg-purple-500/10 border border-purple-500/20">
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-purple-300 mb-4">Your AI's Memory Summary</p>
                        <p className="text-sm text-gray-300 leading-relaxed">
                          {generateMemorySummary(profile.ai_memory)}
                        </p>
                        <p className="text-[8px] text-gray-500 mt-2">
                          <span className="font-black uppercase tracking-[0.2em] cursor-pointer" onClick={() => setShowMemories(!showMemories)}>
                            {showMemories ? 'Hide detailed memories' : 'View all memories'}
                          </span>
                        </p>
                      </div>
                    )}
                    {showMemories && (
                      <div className="mt-4 space-y-3 max-h-[400px] overflow-y-auto">
                        {profile.ai_memory.map((mem, idx) => (
                          <div 
                            key={idx} 
                            className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/20 transition-all cursor-pointer"
                            onClick={() => {
                              toast(`Memory ${idx + 1}: ${typeof mem === 'string' ? mem : JSON.stringify(mem)}`, "info")
                            }}
                          >
                            <div className="font-black text-[9px] uppercase tracking-[0.3em] text-purple-300 mb-1">{typeof mem === 'string' ? mem : 'Custom entry'}</div>
                            <p className="text-xs text-gray-400 line-clamp-2">{typeof mem === 'string' ? mem : JSON.stringify(mem)}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    {profile.ai_memory.length === 0 && (
                      <div className="py-12 text-center border-2 border-dashed border-white/5 rounded-4xl">
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-700">No memories saved</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
            
            {activeTab === 'shortcuts' && (
              <ShortcutsTab shortcuts={shortcuts} updateShortcut={updateShortcut} resetShortcuts={resetShortcuts} />
            )}
          </div>

          <div className="p-8 bg-white/1 border-t border-white/5 flex justify-end gap-4">
            <Button variant="ghost" onClick={onClose} className="font-black text-[10px] uppercase tracking-widest px-8 rounded-2xl opacity-40 hover:opacity-100 transition-opacity">Discard</Button>
            <Button 
              onClick={saveAll} 
              disabled={saving}
              className="bg-purple-600 hover:bg-purple-500 text-white rounded-2xl px-12 font-black text-[10px] uppercase tracking-widest shadow-2xl shadow-purple-500/20 active:scale-95 transition-all h-14 no-border"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin mr-3" /> : <Zap className="w-4 h-4 mr-3" />}
              Save Changes
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function PromptManager({ userId, onClose, onSelect }: { userId: string, onClose: () => void, onSelect: (t: string) => void }) {
    const [prompts, setPrompts] = useState<Prompt[]>([])
    const [newTitle, setNewTitle] = useState('')
    const [newTemplate, setNewTemplate] = useState('')
    const supabase = createClient()
    const { toast } = useToast()

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text)
        toast("Link copied to workspace clipboard", "success")
    }

    useEffect(() => { if (userId) fetchPrompts() }, [userId])

    const fetchPrompts = async () => {
        const { data } = await supabase.from('prompts').select('*').eq('user_id', userId)
        if (data) setPrompts(data)
    }

    const savePrompt = async () => {
        if (!newTitle || !newTemplate) return
        const { data } = await supabase.from('prompts').insert([{ user_id: userId, title: newTitle, template: newTemplate }]).select().single()
        if (data) {
            setPrompts([...prompts, data])
            setNewTitle(''); setNewTemplate('')
            toast("New prompt saved", "success")
        }
    }

    return (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6">
            <Card className="w-full max-w-3xl border-white/5 flex flex-col max-h-[85vh] shadow-2xl">
                <CardHeader className="shrink-0 border-b border-white/5">
                    <CardTitle className="uppercase tracking-widest text-sm flex items-center gap-2">
                       <Command className="w-4 h-4 text-purple-500" />
                       Prompt Library
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto space-y-8 p-6 custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {prompts.map(p => (
                            <div key={p.id} className="p-5 rounded-2xl border border-white/5 bg-white/2 hover:bg-purple-600/5 hover:border-purple-500/20 text-left transition-all active:scale-[0.98] group relative">
                                <h4 className="font-black text-[10px] uppercase tracking-widest text-purple-500 mb-2">{p.title}</h4>
                                <p className="text-xs text-gray-500 font-bold line-clamp-2 leading-relaxed mb-4">{p.template}</p>
                                <div className="flex items-center gap-2">
                                   <Button size="sm" onClick={() => { onSelect(p.template); onClose(); }} className="h-8 rounded-lg bg-white text-black text-[9px] font-black uppercase px-4 hover:bg-gray-200">Use</Button>
                                   <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg border border-white/5 text-gray-500 hover:text-white" onClick={() => copyToClipboard(`${window.location.origin}/p/${p.id}`)}>
                                      <LinkIcon className="w-3.5 h-3.5" />
                                   </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="p-6 rounded-2xl border border-white/10 bg-white/1 space-y-4">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-500">Inject New Preset</h4>
                        <Input placeholder="Architecture Pattern / Function Name" value={newTitle} onChange={e => setNewTitle(e.target.value)} className="bg-black py-6" />
                        <textarea className="w-full h-32 rounded-2xl border border-white/5 bg-black px-4 py-3 text-sm font-bold custom-scrollbar outline-none focus:border-purple-500/50 transition-all" placeholder="Enter full template logic..." value={newTemplate} onChange={e => setNewTemplate(e.target.value)} />
                        <Button className="w-full py-6 rounded-2xl bg-purple-600 hover:bg-purple-700" onClick={savePrompt}>Commit to Store</Button>
                    </div>
                </CardContent>
                <CardFooter className="shrink-0 justify-end border-t border-white/5 pt-6">
                    <Button variant="ghost" onClick={onClose} className="rounded-xl">Close</Button>
                </CardFooter>
            </Card>
        </div>
    )
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Shortcuts Tab (used inside SettingsModal)
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ShortcutsTab({
  shortcuts,
  updateShortcut,
  resetShortcuts,
}: {
  shortcuts: Record<string, string>
  updateShortcut: (id: any, key: string) => void
  resetShortcuts: () => void
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [captured, setCaptured] = useState<string | null>(null)

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    e.preventDefault()
    e.stopPropagation()
    const ignoredKeys = ['Control', 'Alt', 'Shift', 'Meta', 'CapsLock', 'Tab']
    if (ignoredKeys.includes(e.key)) return
    const parts: string[] = []
    if (e.ctrlKey)  parts.push('Ctrl')
    if (e.altKey)   parts.push('Alt')
    if (e.shiftKey) parts.push('Shift')
    if (e.metaKey)  parts.push('Cmd')
    parts.push(e.key === ' ' ? 'Space' : e.key)
    setCaptured(parts.join('+'))
  }

  const confirm = (id: string) => {
    if (captured) { updateShortcut(id as any, captured) }
    setEditingId(null)
    setCaptured(null)
  }

  const cancel = () => { setEditingId(null); setCaptured(null) }

  const LABELS: Record<string, string> = {
    newChat: 'New Chat', sendMessage: 'Send Message', stopResponse: 'Stop Response',
    toggleNav: 'Toggle Sidebar', toggleSidebar: 'Toggle History',
    focusSearch: 'Search Chats', openSettings: 'Open Settings', openPrompts: 'Open Saved Prompts',
    shareChat: 'Share Chat', attachFile: 'Attach File',
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[9px] font-black uppercase tracking-widest text-gray-500">Keyboard Shortcuts</p>
        <button
          onClick={resetShortcuts}
          className="text-[9px] font-bold text-purple-500 hover:text-purple-400 uppercase tracking-widest transition-colors"
        >
          Reset to Defaults
        </button>
      </div>

      {Object.entries(shortcuts).map(([id, key]) => (
        <div key={id} className="flex items-center justify-between p-3 rounded-xl bg-white/2 border border-white/5 group">
          <span className="text-xs font-bold text-gray-300">{LABELS[id] || id}</span>
          {editingId === id ? (
            <div className="flex items-center gap-2">
              <div
                tabIndex={0}
                autoFocus
                onKeyDown={(e) => handleKeyDown(e as any, id)}
                className="px-2 py-1 rounded-lg border-2 border-purple-500/60 bg-purple-500/5 text-xs font-mono text-white outline-none min-w-20 text-center"
              >
                {captured ?? <span className="text-gray-500 animate-pulse text-[9px]">Press keys...</span>}
              </div>
              <button onClick={() => confirm(id)} className="text-[9px] font-black text-purple-500 hover:text-purple-400 uppercase">Save</button>
              <button onClick={cancel} className="text-[9px] font-black text-gray-600 hover:text-white uppercase">âœ•</button>
            </div>
          ) : (
            <button
              onClick={() => { setEditingId(id); setCaptured(null) }}
              className="flex items-center gap-2 group/btn"
            >
              <kbd className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 text-[10px] font-mono text-gray-300 group-hover/btn:border-purple-500/40 transition-all">{key as string}</kbd>
              <span className="text-[8px] text-gray-600 group-hover/btn:text-purple-400 transition-colors uppercase tracking-widest opacity-0 group-hover/btn:opacity-100">Edit</span>
            </button>
          )}
        </div>
      ))}
    </motion.div>
  )
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Onboarding Tutorial Components
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function OnboardingTutorial({ step, onNext, onComplete, isDemo, hasInteracted }: { step: number, onNext: () => void, onComplete: () => void, isDemo?: boolean, hasInteracted?: boolean }) {
  const steps = [
    { 
      targetId: 'tutorial-input', 
      title: 'Solve Complex Problems', 
      text: 'Instead of losing track of your ideas in a single chat box, Frow organizes your thoughts into a structured workspace so you can always see the big picture.',
      actionHint: 'See How It Works',
      requireAction: false
    },
    { 
      targetId: 'tutorial-history', 
      title: 'Never Lose Context', 
      text: 'Click any point in the sidebar to instantly jump back. You never have to scroll endlessly to find that one important idea again.',
      successText: 'Perfect! You just saved yourself minutes of searching.',
      actionHint: 'Waiting for interaction...',
      requireAction: true
    },
    { 
      targetId: 'tutorial-memory', 
      title: 'A Memory That Adapts to You', 
      text: 'Frow automatically remembers your preferences and past decisions. You never have to repeat yourself or start from scratch.',
      actionHint: 'I understand',
      requireAction: false
    },
  ]

  const current = steps[step]
  const [rect, setRect] = useState<DOMRect | null>(null)

  useEffect(() => {
    const updateRect = () => {
      if (current) {
        const el = document.getElementById(current.targetId)
        if (el) {
          setRect(el.getBoundingClientRect())
          if (!isDemo) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }
    }
    updateRect()
    window.addEventListener('resize', updateRect)
    return () => window.removeEventListener('resize', updateRect)
  }, [step, current, isDemo])

  if (step < 0 || step >= steps.length || !rect) return null

  const isLast = step === steps.length - 1
  const isActionStep = current.requireAction && isDemo

  return (
    <div className={`fixed inset-0 z-100 ${isActionStep ? 'pointer-events-none' : 'pointer-events-auto'} overflow-hidden`}>
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} 
        className={`absolute inset-0 bg-black/40 ${isActionStep ? 'backdrop-blur-0' : 'backdrop-blur-xs'} transition-all duration-700`} 
        onClick={(e) => !isActionStep && e.stopPropagation()}
      />
      
      {/* The Glow Highlight */}
      <motion.div
        animate={{
          top: rect.top - 12,
          left: rect.left - 12,
          width: rect.width + 24,
          height: rect.height + 24,
        }}
        transition={{ type: 'spring', damping: 30, stiffness: 200 }}
        className="absolute border-2 border-purple-500 rounded-3xl shadow-[0_0_40px_rgba(59,130,246,0.4)] z-101 will-change-transform"
      />

      {/* The Mascot & Thought Bubble */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{
          opacity: 1, scale: 1,
          top: Math.min(window.innerHeight - 300, rect.top + rect.height + 32),
          left: Math.min(window.innerWidth - 450, Math.max(20, rect.left + rect.width / 2 - 200)),
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 180 }}
        className="absolute z-102 pointer-events-auto flex items-end gap-3"
      >
        {/* Mascot */}
        <motion.div 
           animate={{ y: [0, -8, 0] }}
           transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
           className="w-28 h-28 relative shrink-0 z-10"
        >
            <div className="absolute inset-0 bg-purple-500/20 blur-[20px] rounded-full" />
            <img src="/Frow.svg" alt="Frow Mascot" className="w-full h-full object-contain relative z-10 drop-shadow-[0_0_20px_rgba(0,240,255,0.2)]" />
        </motion.div>

        {/* Thought Cloud */}
        <div className="relative w-85 mb-8">
          {/* Cloud Bubbles connecting to mascot */}
          <div className="absolute -left-4 bottom-2 w-5 h-5 rounded-full bg-[#1c1c1e] shadow-lg z-0 border border-white/10"></div>
          <div className="absolute -left-8 -bottom-2 w-3 h-3 rounded-full bg-[#1c1c1e] shadow-md z-0 border border-white/10"></div>
          
          {/* Main Bubble container */}
          <div className="relative bg-[#1c1c1e] rounded-4xl p-6 shadow-2xl z-10 border border-white/10">
            <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                </div>
                <h4 className="text-[13px] font-black uppercase tracking-widest text-white/90">{current.title}</h4>
            </div>
            
            <p className="text-[14px] text-gray-300 leading-relaxed font-medium mb-6">
              {hasInteracted && current.successText ? current.successText : current.text}
            </p>
            
            <div className="flex flex-col gap-3">
                {!isActionStep ? (
                  <button 
                      onClick={isLast ? onComplete : onNext}
                      className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white text-[12px] font-black uppercase tracking-widest rounded-2xl shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                      {current.actionHint}
                      <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className={`w-full py-4 ${hasInteracted ? 'bg-green-500/20 border-green-500/30 text-green-400' : 'bg-white/5 border-white/10 text-gray-400'} border text-[10px] font-black uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all duration-500`}>
                     {hasInteracted ? (
                        <>
                           <CheckCircle2 className="w-4 h-4" />
                           Action Recorded!
                        </>
                     ) : (
                        <>
                           <MousePointer2 className="w-4 h-4 animate-pulse" />
                           Waiting for Sidebar Click...
                        </>
                     )}
                  </div>
                )}
                {step > 0 && !isActionStep && (
                   <button onClick={onComplete} className="text-[10px] font-bold text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors">Skip Workspace Tour</button>
                )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function BigSignupModal({ onClose, onAction }: { onClose: () => void, onAction: () => void }) {
    return (
        <div className="fixed inset-0 z-200 flex items-center justify-center p-4">
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/80 backdrop-blur-md" 
                onClick={onClose}
            />
            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} 
                animate={{ opacity: 1, scale: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                className="relative w-full max-w-lg bg-(--surface) border border-white/5 rounded-lg overflow-hidden shadow-2xl"
            >
                <div className="absolute top-0 inset-x-0 h-1 bg-linear-to-r from-purple-600 via-indigo-600 to-purple-600" />
                
                <div className="p-10 text-center">
                    <div className="w-16 h-16 bg-(--apple-blue) rounded-xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-purple-600/20">
                        <Sparkles className="w-8 h-8 text-white" />
                    </div>
                    
                    <h2 className="text-3xl font-semibold text-white tracking-tight mb-4">Get More Power</h2>
                    <p className="text-(--apple-gray) leading-relaxed mb-8 text-[15px]">
                        Save your chats, use smarter memory, and get faster answers by creating an account.
                    </p>
                    
                    <div className="grid grid-cols-1 gap-3 mb-8 text-left">
                        {[
                            { icon: <History className="w-5 h-5 text-(--apple-blue)" />, text: "Infinite Cross-Device History" },
                            { icon: <Zap className="w-5 h-5 text-(--apple-orange)" />, text: "Self-Learning AI Memory" },
                            { icon: <Globe className="w-5 h-5 text-(--apple-green)" />, text: "Priority System Infrastructure" }
                        ].map((feat, i) => (
                            <div key={i} className="flex items-center gap-4 p-5 rounded-md bg-white/2 border border-white/5">
                                {feat.icon}
                                <span className="text-[14px] font-semibold text-gray-100">{feat.text}</span>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-col gap-4">
                        <button 
                            onClick={() => { onAction(); }}
                            className="w-full py-5 bg-white text-black font-semibold rounded-(--radius-pill) shadow-xl hover:bg-gray-100 transition-all active:scale-[0.98]"
                        >
                            Create Account
                        </button>
                        <button 
                            onClick={onClose}
                            className="text-[10px] font-bold text-gray-600 hover:text-white uppercase tracking-widest transition-colors py-2"
                        >
                            I'll explore more first
                        </button>
                    </div>

                    <div className="mt-8 pt-6 border-t border-white/5">
                        <p className="text-[8px] font-black text-gray-700 uppercase tracking-[0.3em] mb-4">Powered by Infrastructure From</p>
                        <div className="flex justify-center gap-8 opacity-20 grayscale brightness-200">
                             <span className="text-[10px] font-black tracking-tighter text-white italic">Groq</span>
                             <span className="text-[10px] font-black tracking-tighter text-white italic">Vercel</span>
                             <span className="text-[10px] font-black tracking-tighter text-white italic">Supabase</span>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    )
}



function EmptyState({ onCreateNew, onSelectPrompt }: { onCreateNew: () => void, onSelectPrompt: (prompt: string) => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }} 
      animate={{ opacity: 1, scale: 1 }} 
      transition={{ type: 'spring', damping: 28, stiffness: 220 }} 
      className="h-full flex flex-col items-center justify-center text-center space-y-6 md:space-y-8 px-6 max-w-2xl mx-auto py-10 pt-20"
    >
      <motion.div 
        animate={{ y: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
        className="relative group hidden md:block w-64 h-64 mb-4"
      >
        <div className="absolute inset-0 bg-purple-500/10 blur-[50px] rounded-full group-hover:bg-purple-500/20 transition-colors duration-700" />
        <img src="/Frow.svg" alt="Frow Mascot" className="w-full h-full object-contain relative z-10 drop-shadow-[0_0_30px_rgba(0,240,255,0.15)] group-hover:scale-105 transition-transform duration-500" />
      </motion.div>

      <div className="space-y-2 md:space-y-4 relative z-20">
        <motion.h2 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-4xl md:text-6xl font-black tracking-tighter text-(--foreground) leading-tight"
        >
          Clear mind. <br/> <span className="bg-linear-to-r from-purple-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Simple work.</span>
        </motion.h2>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="hidden md:block text-lg text-(--apple-gray) font-medium leading-relaxed max-w-lg mx-auto"
        >
          Welcome to your new workspace. Ask anything to get started.
        </motion.p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="flex flex-wrap items-center justify-center gap-3 w-full relative z-20"
      >
          <Button onClick={() => onSelectPrompt('Help me write ')} variant="outline" className="rounded-full px-5 py-6 border-(--border-color) bg-(--surface) hover:bg-(--surface-tertiary) text-(--foreground) font-semibold transition-all shadow-lg text-[13px]">
            <Edit2 className="w-4 h-4 text-purple-500 mr-2" />
            Write or edit
          </Button>
          <Button onClick={() => onSelectPrompt('Look up information about ')} variant="outline" className="rounded-full px-5 py-6 border-(--border-color) bg-(--surface) hover:bg-(--surface-tertiary) text-(--foreground) font-semibold transition-all shadow-lg text-[13px]">
            <Globe className="w-4 h-4 text-green-500 mr-2" />
            Look something up
          </Button>
          <Button onClick={onCreateNew} className="rounded-full px-5 py-6 bg-(--foreground) text-(--background) hover:opacity-90 font-bold transition-all shadow-2xl border-none text-[13px] ml-2">
            <Plus className="w-4 h-4 mr-2" />
            New Thread
          </Button>
      </motion.div>
    </motion.div>
  )
}



