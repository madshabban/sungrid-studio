export type DeepString<T> = {
  [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>
}

export interface MessageTree {
  [key: string]: string | MessageTree
}

export function collectKeys(tree: MessageTree, prefix = ''): string[] {
  const keys: string[] = []
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') keys.push(path)
    else keys.push(...collectKeys(value, path))
  }
  return keys.sort()
}

export function lookup(tree: MessageTree, path: string): string {
  const parts = path.split('.')
  let current: string | MessageTree = tree
  for (const part of parts) {
    if (typeof current === 'string') return path
    current = current[part]
    if (current === undefined) return path
  }
  return typeof current === 'string' ? current : path
}

export function interpolate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] === undefined ? `{${key}}` : String(vars[key]),
  )
}
