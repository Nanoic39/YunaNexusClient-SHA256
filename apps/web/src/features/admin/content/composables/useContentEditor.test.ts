import { describe, expect, it } from 'vitest'
import type { ContentPage } from '@yuna/core'
import {
  ELEMENT_TEMPLATES,
  createElement,
  createItem,
  createSection,
  moveWithin,
  normalizePath,
  validatePagePath,
} from './useContentEditor'

function page(id: string, path: string, title = id): ContentPage {
  return { id, path, title, description: '', nav: false, sections: [] }
}

describe('path helpers', () => {
  it('normalizes leading and trailing slashes', () => {
    expect(normalizePath('')).toBe('/')
    expect(normalizePath('/')).toBe('/')
    expect(normalizePath('about')).toBe('/about')
    expect(normalizePath('/about/')).toBe('/about')
    expect(normalizePath('  /about//  ')).toBe('/about')
  })

  it('accepts a free path', () => {
    expect(validatePagePath('/pricing', [page('a', '/')])).toBe('')
  })

  it('rejects a path already used by another page', () => {
    const pages = [page('a', '/'), page('b', '/pricing', '价格')]
    expect(validatePagePath('/pricing/', pages, 'a')).toContain('价格')
  })

  it('ignores the page itself when checking conflicts', () => {
    const pages = [page('a', '/about')]
    expect(validatePagePath('/about', pages, 'a')).toBe('')
  })

  it('rejects characters outside the allowed set', () => {
    expect(validatePagePath('/关于', [])).not.toBe('')
    expect(validatePagePath('/a b', [])).not.toBe('')
  })
})

describe('moveWithin', () => {
  it('swaps with the neighbour in both directions', () => {
    const list = ['a', 'b', 'c']
    moveWithin(list, 1, -1)
    expect(list).toEqual(['b', 'a', 'c'])
    moveWithin(list, 1, 1)
    expect(list).toEqual(['b', 'c', 'a'])
  })

  it('is a no-op at the boundaries', () => {
    const list = ['a', 'b']
    moveWithin(list, 0, -1)
    moveWithin(list, 1, 1)
    expect(list).toEqual(['a', 'b'])
  })

  it('ignores out-of-range indexes', () => {
    const list = ['a']
    moveWithin(list, -1, 1)
    moveWithin(list, 5, 1)
    expect(list).toEqual(['a'])
  })
})

describe('factories', () => {
  it('creates unique ids for every node', () => {
    const ids = [
      createSection().id,
      createSection().id,
      createItem().id,
      createItem().id,
      ...ELEMENT_TEMPLATES.map((template) => createElement(template.value).id),
    ]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('seeds a default title per element type', () => {
    expect(createElement('metrics').title).toBe('关键指标')
    expect(createElement('hero').title).toBe('')
    expect(createElement('text').text).toBeTruthy()
  })

  it('keeps every declared template reachable as a valid element type', () => {
    const allowed = new Set([
      'hero',
      'text',
      'list',
      'metrics',
      'cards',
      'links',
      'timeline',
      'services',
      'divider',
    ])
    for (const template of ELEMENT_TEMPLATES) {
      expect(allowed.has(template.value)).toBe(true)
      expect(createElement(template.value).type).toBe(template.value)
    }
    expect(ELEMENT_TEMPLATES).toHaveLength(allowed.size)
  })
})
