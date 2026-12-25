import { request } from '../../../api'
import type { AdminPet, AdminPost } from '../types/admin.types'

function withQuery(path: string, query?: string) {
  const keyword = query?.trim()
  return keyword
    ? `${path}?q=${encodeURIComponent(keyword)}`
    : path
}

export function fetchAdminPets(query?: string): Promise<AdminPet[]> {
  return request<AdminPet[]>(withQuery('/admin/pets', query))
}

export function fetchAdminPosts(query?: string): Promise<AdminPost[]> {
  return request<AdminPost[]>(withQuery('/admin/posts', query))
}
