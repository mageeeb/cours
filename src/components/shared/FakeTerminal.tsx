'use client'
import { useState, useRef, useEffect, useCallback } from 'react'

// ── Virtual filesystem ────────────────────────────────────────────────────────

type FSNode = { type: 'dir' } | { type: 'file'; content: string }
type VFS = Map<string, FSNode>

function dir(vfs: VFS, path: string) { vfs.set(path, { type: 'dir' }) }
function file(vfs: VFS, path: string, content: string) { vfs.set(path, { type: 'file', content }) }

function createVFS(): VFS {
  const vfs: VFS = new Map()
  dir(vfs, '/')
  dir(vfs, '/home')
  dir(vfs, '/home/user')
  dir(vfs, '/home/user/Desktop')
  dir(vfs, '/home/user/Documents')
  dir(vfs, '/home/user/Downloads')
  dir(vfs, '/etc')
  dir(vfs, '/var')
  dir(vfs, '/var/log')
  file(vfs, '/home/user/.bashrc', '# .bashrc\nexport PS1="\\u@linux:~$ "\nalias ll="ls -la"\nalias la="ls -A"')
  file(vfs, '/home/user/Documents/notes.txt', 'Mes notes de cours\n===================\n- Apprendre bash\n- Pratiquer les commandes')
  file(vfs, '/etc/hosts', '127.0.0.1    localhost\n::1          localhost ip6-localhost')
  file(vfs, '/etc/os-release', 'NAME="Ubuntu"\nVERSION="22.04 LTS"\nID=ubuntu')
  file(vfs, '/var/log/syslog', 'May 10 10:00:01 linux systemd[1]: Started Daily apt download activities.')
  return vfs
}

// ── Path helpers ──────────────────────────────────────────────────────────────

function normalizePath(path: string): string {
  const parts = path.split('/').filter(Boolean)
  const out: string[] = []
  for (const p of parts) {
    if (p === '..') out.pop()
    else if (p !== '.') out.push(p)
  }
  return '/' + out.join('/')
}

function resolve(cwd: string, path: string): string {
  if (!path || path === '~') return '/home/user'
  if (path.startsWith('~/')) return normalizePath('/home/user/' + path.slice(2))
  if (path.startsWith('/')) return normalizePath(path)
  return normalizePath(cwd + '/' + path)
}

function displayCwd(cwd: string): string {
  if (cwd === '/home/user') return '~'
  if (cwd.startsWith('/home/user/')) return '~' + cwd.slice('/home/user'.length)
  return cwd
}

// ── Command executor ──────────────────────────────────────────────────────────

type ExecResult = { lines: string[]; clear?: boolean; newCwd?: string; newVfs?: VFS }

function execCmd(raw: string, cwd: string, vfs: VFS): ExecResult {
  const trimmed = raw.trim()
  if (!trimmed) return { lines: [] }

  const tokens = trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? []
  const unquote = (s: string) => s.replace(/^['"]|['"]$/g, '')
  const [cmd, ...rest] = tokens
  const args = rest.map(unquote)

  const flags = args.filter(a => a.startsWith('-')).join('')
  const positional = args.filter(a => !a.startsWith('-'))

  switch (cmd) {
    case 'pwd':
      return { lines: [cwd] }

    case 'echo': {
      const redir = args.indexOf('>')
      if (redir !== -1) {
        const text = args.slice(0, redir).join(' ')
        const dest = args[redir + 1]
        if (!dest) return { lines: ["bash: syntax error near '>'"] }
        const resolved = resolve(cwd, dest)
        const next = new Map(vfs)
        next.set(resolved, { type: 'file', content: text })
        return { lines: [], newVfs: next }
      }
      return { lines: [args.join(' ')] }
    }

    case 'ls': {
      const hasL = flags.includes('l')
      const hasA = flags.includes('a')
      const target = positional[0] ? resolve(cwd, positional[0]) : cwd
      const node = vfs.get(target)
      if (!node) return { lines: [`ls: cannot access '${positional[0] || target}': No such file or directory`] }
      if (node.type === 'file') return { lines: [target.split('/').pop()!] }

      const children = [...vfs.entries()]
        .filter(([p]) => {
          if (p === target) return false
          const parent = p.substring(0, p.lastIndexOf('/')) || '/'
          return parent === target
        })
        .map(([p, n]) => {
          const name = p.split('/').pop()!
          if (!hasA && name.startsWith('.')) return null
          if (hasL) {
            const size = n.type === 'file' ? String(n.content.length).padStart(6) : '  4096'
            const perm = n.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'
            const color = n.type === 'dir' ? '\x1b[34m' : ''
            return `${perm}  user user ${size}  ${color}${name}${n.type === 'dir' ? '/' : ''}\x1b[0m`
          }
          return n.type === 'dir' ? `\x1b[34m${name}/\x1b[0m` : name
        })
        .filter((x): x is string => x !== null)

      if (!children.length) return { lines: [''] }
      return { lines: hasL ? children : [children.join('  ')] }
    }

    case 'cd': {
      const target = positional[0] ? resolve(cwd, positional[0]) : '/home/user'
      const node = vfs.get(target)
      if (!node) return { lines: [`bash: cd: ${positional[0]}: No such file or directory`] }
      if (node.type !== 'dir') return { lines: [`bash: cd: ${positional[0]}: Not a directory`] }
      return { lines: [], newCwd: target }
    }

    case 'mkdir': {
      const hasP = flags.includes('p')
      const next = new Map(vfs)
      const errors: string[] = []
      for (const p of positional) {
        const resolved = resolve(cwd, p)
        const parent = resolved.substring(0, resolved.lastIndexOf('/')) || '/'
        if (!hasP && !next.has(parent)) { errors.push(`mkdir: cannot create directory '${p}': No such file or directory`); continue }
        if (next.has(resolved) && !hasP) { errors.push(`mkdir: cannot create directory '${p}': File exists`); continue }
        if (hasP) {
          const parts = resolved.split('/').filter(Boolean)
          let cur = ''
          for (const part of parts) { cur += '/' + part; if (!next.has(cur)) next.set(cur, { type: 'dir' }) }
        } else {
          next.set(resolved, { type: 'dir' })
        }
      }
      return { lines: errors, newVfs: next }
    }

    case 'touch': {
      const next = new Map(vfs)
      for (const p of positional) {
        const resolved = resolve(cwd, p)
        if (!next.has(resolved)) next.set(resolved, { type: 'file', content: '' })
      }
      return { lines: [], newVfs: next }
    }

    case 'rm': {
      const hasR = flags.includes('r') || flags.includes('R')
      const hasF = flags.includes('f')
      const next = new Map(vfs)
      const errors: string[] = []
      for (const p of positional) {
        const resolved = resolve(cwd, p)
        const node = next.get(resolved)
        if (!node) { if (!hasF) errors.push(`rm: cannot remove '${p}': No such file or directory`); continue }
        if (node.type === 'dir' && !hasR) { errors.push(`rm: cannot remove '${p}': Is a directory`); continue }
        for (const key of [...next.keys()]) {
          if (key === resolved || key.startsWith(resolved + '/')) next.delete(key)
        }
      }
      return { lines: errors, newVfs: next }
    }

    case 'cat': {
      const lines: string[] = []
      for (const p of positional) {
        const resolved = resolve(cwd, p)
        const node = vfs.get(resolved)
        if (!node) { lines.push(`cat: ${p}: No such file or directory`); continue }
        if (node.type === 'dir') { lines.push(`cat: ${p}: Is a directory`); continue }
        lines.push(...node.content.split('\n'))
      }
      return { lines }
    }

    case 'cp': {
      if (positional.length < 2) return { lines: ['cp: missing file operand'] }
      const src = resolve(cwd, positional[0])
      const node = vfs.get(src)
      if (!node) return { lines: [`cp: cannot stat '${positional[0]}': No such file or directory`] }
      if (node.type === 'dir') return { lines: [`cp: -r not specified; omitting directory '${positional[0]}'`] }
      const destBase = resolve(cwd, positional[1])
      const destNode = vfs.get(destBase)
      const dest = destNode?.type === 'dir' ? destBase + '/' + src.split('/').pop() : destBase
      const next = new Map(vfs)
      next.set(dest, { type: 'file', content: (node as { type: 'file'; content: string }).content })
      return { lines: [], newVfs: next }
    }

    case 'mv': {
      if (positional.length < 2) return { lines: ['mv: missing file operand'] }
      const src = resolve(cwd, positional[0])
      const node = vfs.get(src)
      if (!node) return { lines: [`mv: cannot stat '${positional[0]}': No such file or directory`] }
      const destBase = resolve(cwd, positional[1])
      const destNode = vfs.get(destBase)
      const dest = destNode?.type === 'dir' ? destBase + '/' + src.split('/').pop() : destBase
      const next = new Map(vfs)
      next.delete(src)
      next.set(dest, node)
      return { lines: [], newVfs: next }
    }

    case 'grep': {
      if (positional.length < 2) return { lines: ['grep: usage: grep PATTERN FILE'] }
      const pattern = positional[0]
      const filePath = resolve(cwd, positional[1])
      const node = vfs.get(filePath)
      if (!node) return { lines: [`grep: ${positional[1]}: No such file or directory`] }
      if (node.type === 'dir') return { lines: [`grep: ${positional[1]}: Is a directory`] }
      const re = new RegExp(pattern, flags.includes('i') ? 'i' : '')
      const matches = node.content.split('\n').filter(l => re.test(l))
      return { lines: matches.length ? matches : [] }
    }

    case 'find': {
      const startPath = positional[0] ? resolve(cwd, positional[0]) : cwd
      const results = [...vfs.keys()].filter(p => p.startsWith(startPath + '/') || p === startPath)
      return { lines: results }
    }

    case 'wc': {
      if (!positional[0]) return { lines: ['wc: missing operand'] }
      const resolved = resolve(cwd, positional[0])
      const node = vfs.get(resolved)
      if (!node || node.type !== 'file') return { lines: [`wc: ${positional[0]}: No such file or directory`] }
      const lines = node.content.split('\n').length
      const words = node.content.split(/\s+/).filter(Boolean).length
      const chars = node.content.length
      return { lines: [`  ${lines}  ${words} ${chars} ${positional[0]}`] }
    }

    case 'clear':
      return { lines: [], clear: true }

    case 'help':
      return {
        lines: [
          'Commandes disponibles :',
          '',
          '  ls [-la] [path]      Lister le contenu d\'un répertoire',
          '  cd [path]            Changer de répertoire (~ = /home/user)',
          '  pwd                  Afficher le chemin courant',
          '  mkdir [-p] <path>    Créer un répertoire',
          '  touch <file>         Créer un fichier vide',
          '  rm [-rf] <path>      Supprimer fichier ou dossier',
          '  cat <file>           Afficher le contenu d\'un fichier',
          '  echo <text>          Afficher du texte',
          '  echo <text> > file   Écrire dans un fichier',
          '  cp <src> <dest>      Copier un fichier',
          '  mv <src> <dest>      Déplacer / renommer',
          '  grep <pat> <file>    Chercher dans un fichier',
          '  find [path]          Lister récursivement',
          '  wc <file>            Compter lignes/mots/chars',
          '  clear                Effacer l\'écran',
          '  help                 Afficher cette aide',
        ],
      }

    default:
      return { lines: [`bash: ${cmd}: commande introuvable`] }
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

type TermLine = { id: number; type: 'cmd' | 'out' | 'err'; text: string }
let _seq = 0
const nid = () => ++_seq

export function FakeTerminal() {
  const [vfs, setVfs] = useState<VFS>(createVFS)
  const [cwd, setCwd] = useState('/home/user')
  const [lines, setLines] = useState<TermLine[]>([
    { id: nid(), type: 'out', text: 'Terminal bash interactif — tapez \x1b[32mhelp\x1b[0m pour les commandes' },
  ])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [lines])

  const addLines = useCallback((newLines: string[], type: 'out' | 'err') => {
    setLines(prev => [...prev, ...newLines.map(text => ({ id: nid(), type, text }))])
  }, [])

  function submit() {
    const cmd = input.trim()
    const prompt = `user@linux:${displayCwd(cwd)}$ ${cmd}`
    setLines(prev => [...prev, { id: nid(), type: 'cmd', text: prompt }])
    if (cmd) setHistory(prev => [cmd, ...prev.filter(h => h !== cmd)])
    setHistIdx(-1)
    setInput('')

    if (!cmd) return
    const result = execCmd(cmd, cwd, vfs)

    if (result.clear) {
      setLines([])
      return
    }
    if (result.newCwd) setCwd(result.newCwd)
    if (result.newVfs) setVfs(result.newVfs)
    if (result.lines.length) addLines(result.lines, 'out')
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation()
    if (e.key === 'Enter') { submit(); return }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      const idx = Math.min(histIdx + 1, history.length - 1)
      setHistIdx(idx)
      setInput(history[idx] ?? '')
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const idx = Math.max(histIdx - 1, -1)
      setHistIdx(idx)
      setInput(idx === -1 ? '' : (history[idx] ?? ''))
    }
    if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault()
      setLines([])
    }
  }

  // Render ANSI-colored text (basic subset: \x1b[34m blue, \x1b[32m green, \x1b[0m reset)
  function renderText(text: string) {
    const COLORS: Record<string, string> = {
      '30': '#555', '31': '#ff6b6b', '32': '#7fff7f', '33': '#ffd93d',
      '34': '#5ac8fa', '35': '#ff79c6', '36': '#8be9fd', '37': '#f8f8f2',
    }
    const parts = text.split(/\x1b\[([0-9;]*)m/)
    let color = ''
    return parts.map((part, i) => {
      if (i % 2 === 0) return <span key={i} style={{ color: color || undefined }}>{part}</span>
      if (part === '0' || part === '') { color = ''; return null }
      color = COLORS[part] || ''
      return null
    })
  }

  return (
    <div
      style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#0d1117', fontFamily: 'monospace', fontSize: 13, minHeight: 0 }}
      onClick={() => inputRef.current?.focus()}
    >
      {/* Output */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px', lineHeight: 1.7 }}>
        {lines.map(l => (
          <div key={l.id} style={{ color: l.type === 'cmd' ? '#7fff7f' : l.type === 'err' ? '#ff6b6b' : 'rgba(220,220,240,0.85)', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {renderText(l.text)}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input row */}
      <div style={{ display: 'flex', alignItems: 'center', padding: '6px 14px', borderTop: '1px solid rgba(255,255,255,0.07)', background: '#0d1117', flexShrink: 0 }}>
        <span style={{ color: '#7fff7f', marginRight: 8, whiteSpace: 'nowrap' }}>
          user@linux:<span style={{ color: '#5ac8fa' }}>{displayCwd(cwd)}</span>$
        </span>
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
          style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#f8f8f2', fontFamily: 'monospace', fontSize: 13, caretColor: '#7fff7f' }}
        />
      </div>
    </div>
  )
}
