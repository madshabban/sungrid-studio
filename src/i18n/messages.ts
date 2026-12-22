import type { DeepString } from './types.ts'
import { en } from './locales/en.ts'

export type Messages = DeepString<typeof en>
