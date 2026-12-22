import { useEffect, useMemo, useState } from 'react'
import { defaultProps } from '../engine/catalog.ts'
import { createEmptyDoc } from '../engine/defaults.ts'
import { canConnect, solveStudio } from '../engine/graph.ts'
import { nextId, snap } from '../engine/ids.ts'
import { buildShareUrl, readUrlState } from '../engine/share.ts'
import { applyTemplate, type TemplateId } from '../engine/templates.ts'
import type {
  CityId,
  Lang,
  NodeKind,
  NodeProps,
  Season,
  StudioDoc,
  StudioNode,
  ThemeMode,
} from '../engine/types.ts'
import { LANGS } from '../engine/types.ts'
import { isRtl } from '../i18n/index.ts'

function detectLang(): Lang {
  const fromUrl = readUrlState(window.location.search).lang
  if (fromUrl) return fromUrl
  const nav = navigator.language.slice(0, 2)
  return LANGS.includes(nav as Lang) ? (nav as Lang) : 'en'
}

function detectTheme(): ThemeMode {
  const stored = localStorage.getItem('sungrid-theme')
  if (stored === 'light' || stored === 'dark') return stored
  return 'dark'
}

function initialDoc(): StudioDoc {
  const url = readUrlState(window.location.search)
  if (url.doc) {
    return { ...url.doc, lang: url.lang ?? url.doc.lang, theme: url.doc.theme ?? detectTheme() }
  }
  return createEmptyDoc(detectLang(), detectTheme())
}

export function useStudio() {
  const [doc, setDoc] = useState<StudioDoc>(initialDoc)
  const [past, setPast] = useState<StudioDoc[]>([])
  const [future, setFuture] = useState<StudioDoc[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const solved = useMemo(() => solveStudio(doc, doc.settings.hour), [doc])

  const commit = (next: StudioDoc | ((current: StudioDoc) => StudioDoc)) => {
    setDoc((current) => {
      const resolved = typeof next === 'function' ? next(current) : next
      setPast((stack) => [...stack.slice(-39), current])
      setFuture([])
      return resolved
    })
  }

  useEffect(() => {
    document.documentElement.lang = doc.lang
    document.documentElement.dir = isRtl(doc.lang) ? 'rtl' : 'ltr'
    document.documentElement.dataset.theme = doc.theme
    localStorage.setItem('sungrid-theme', doc.theme)
    const url = new URL(window.location.href)
    url.searchParams.set('lang', doc.lang)
    window.history.replaceState({}, '', `${url.pathname}${url.search}`)
  }, [doc.lang, doc.theme])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(id)
  }, [toast])

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      setDoc((current) => ({
        ...current,
        settings: { ...current.settings, hour: (current.settings.hour + 1) % 24 },
      }))
    }, 700)
    return () => window.clearInterval(id)
  }, [playing])

  const addNode = (kind: NodeKind, x: number, y: number) => {
    const node: StudioNode = {
      id: nextId(kind),
      kind,
      x: snap(x),
      y: snap(y),
      rotation: 0,
      props: defaultProps(kind),
    }
    commit((current) => ({ ...current, nodes: [...current.nodes, node] }))
    return node.id
  }

  const moveNode = (id: string, x: number, y: number) => {
    setDoc((current) => ({
      ...current,
      nodes: current.nodes.map((node) =>
        node.id === id ? { ...node, x: snap(x), y: snap(y) } : node,
      ),
    }))
  }

  const updateNode = (id: string, patch: Partial<NodeProps>) => {
    commit((current) => ({
      ...current,
      nodes: current.nodes.map((node) =>
        node.id === id ? { ...node, props: { ...node.props, ...patch } } : node,
      ),
    }))
  }

  const connect = (fromNode: string, fromPort: string, toNode: string, toPort: string) => {
    commit((current) => {
      if (!canConnect(current, fromNode, fromPort, toNode, toPort)) return current
      return {
        ...current,
        wires: [
          ...current.wires,
          { id: nextId('wire'), fromNode, fromPort, toNode, toPort },
        ],
      }
    })
  }

  return {
    doc,
    solved,
    toast,
    playing,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    setPlaying,
    addNode,
    moveNode,
    updateNode,
    connect,
    commitDoc: commit,
    setHour: (hour: number) =>
      setDoc((current) => ({ ...current, settings: { ...current.settings, hour } })),
    setCity: (cityId: CityId) =>
      commit((current) => ({ ...current, settings: { ...current.settings, cityId } })),
    setSeason: (season: Season) =>
      commit((current) => ({ ...current, settings: { ...current.settings, season } })),
    setLang: (lang: Lang) => setDoc((current) => ({ ...current, lang })),
    setTheme: (theme: ThemeMode) => setDoc((current) => ({ ...current, theme })),
    deleteNode: (id: string) =>
      commit((current) => ({
        ...current,
        nodes: current.nodes.filter((node) => node.id !== id),
        wires: current.wires.filter((wire) => wire.fromNode !== id && wire.toNode !== id),
      })),
    deleteWire: (id: string) =>
      commit((current) => ({
        ...current,
        wires: current.wires.filter((wire) => wire.id !== id),
      })),
    duplicateNode: (id: string) =>
      commit((current) => {
        const node = current.nodes.find((item) => item.id === id)
        if (!node) return current
        return {
          ...current,
          nodes: [
            ...current.nodes,
            { ...node, id: nextId(node.kind), x: node.x + 40, y: node.y + 40 },
          ],
        }
      }),
    rotateNode: (id: string) =>
      commit((current) => ({
        ...current,
        nodes: current.nodes.map((node) =>
          node.id === id ? { ...node, rotation: (node.rotation + 90) % 360 } : node,
        ),
      })),
    loadTemplate: (templateId: TemplateId) =>
      commit((current) => applyTemplate(current, templateId)),
    clear: () => commit((current) => ({ ...current, nodes: [], wires: [] })),
    undo: () => {
      setPast((stack) => {
        const prev = stack[stack.length - 1]
        if (!prev) return stack
        setFuture((items) => [doc, ...items])
        setDoc(prev)
        return stack.slice(0, -1)
      })
    },
    redo: () => {
      setFuture((stack) => {
        const next = stack[0]
        if (!next) return stack
        setPast((items) => [...items, doc])
        setDoc(next)
        return stack.slice(1)
      })
    },
    share: async (copiedLabel: string) => {
      const url = buildShareUrl(doc, window.location.origin, window.location.pathname)
      await navigator.clipboard.writeText(url)
      window.history.replaceState({}, '', url)
      setToast(copiedLabel)
    },
  }
}
