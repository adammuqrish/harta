// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_DATA } from './data/types'
import { downloadJson, downloadText } from './lib/backup'

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('backup download types', () => {
  it('sends CSV as text/csv and JSON as application/json', () => {
    vi.useFakeTimers()
    const blobs: Blob[] = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((obj) => {
      blobs.push(obj as Blob)
      return 'blob:test'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    downloadText('a,b\n1,2', 'harta.csv')
    downloadJson(EMPTY_DATA)

    expect(blobs).toHaveLength(2)
    expect(blobs[0].type).toBe('text/csv;charset=utf-8')
    expect(blobs[1].type).toBe('application/json')
  })
})
