import { hartaSchema } from '../../shared/schema.js'
import type { HartaData } from './types'

export function looksLikeData(value: unknown): value is HartaData {
  return hartaSchema.safeParse(value).success
}
