import { calves, push, triceps } from './poses/push'
import { biceps, pull } from './poses/pull'
import { lower, mobility } from './poses/lower'
import { core } from './poses/core'
import type { Clip } from './types'

export const CLIPS: Record<string, Clip> = { ...push, ...triceps, ...calves, ...pull, ...biceps, ...lower, ...mobility, ...core }
