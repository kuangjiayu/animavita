import { describe, expect, it } from 'vitest'
import { isAdminForbiddenPath } from './roles'

describe('isAdminForbiddenPath', () => {
  it('blocks member-only pages', () => {
    const blocked = [
      '/pets/new',
      '/pets/favorites',
      '/requests',
      '/community/new',
      '/notifications',
      '/follow-ups',
      '/chat',
      '/chat/abc123',
    ]

    for (const path of blocked) {
      expect(isAdminForbiddenPath(path), path).toBe(true)
    }
  })

  it('allows the pages an admin needs for review', () => {
    const allowed = [
      '/admin',
      '/pets',
      '/community',
      '/community/post-1',
      '/pets/pet-1',
      '/terms',
      '/privacy',
    ]

    for (const path of allowed) {
      expect(isAdminForbiddenPath(path), path).toBe(false)
    }
  })

  it('does not treat a pet id starting with "new" as the create page', () => {
    expect(isAdminForbiddenPath('/pets/new-arrival')).toBe(false)
  })
})
