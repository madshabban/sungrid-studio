let counter = 0

export function nextId(prefix: string): string {
  counter += 1
  return `${prefix}-${Date.now().toString(36)}-${counter}`
}

export function snap(value: number, grid = 20): number {
  return Math.round(value / grid) * grid
}
