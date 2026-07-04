// src/lib/utils/admin-auth.ts
//
// Client-side admin session helper. Separate from the customer-facing
// `useAuth` store in src/store/index.ts on purpose — an admin's JWT and
// a customer's JWT carry different roles and shouldn't be conflated in
// the same persisted localStorage key (a shared device used for both
// browsing as a customer and managing the store as staff would otherwise
// leak admin tokens into the customer session surface, or vice versa).

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AdminUser {
  id: string
  name: string
  phone: string
  role: string
}

interface AdminAuthState {
  adminUser: AdminUser | null
  adminToken: string | null
  setAdminSession: (user: AdminUser, token: string) => void
  clearAdminSession: () => void
}

export const useAdminAuth = create<AdminAuthState>()(
  persist(
    (set) => ({
      adminUser: null,
      adminToken: null,
      setAdminSession: (adminUser, adminToken) => set({ adminUser, adminToken }),
      clearAdminSession: () => set({ adminUser: null, adminToken: null }),
    }),
    { name: 'evekartstores-admin-auth' }
  )
)

/**
 * Drop-in replacement for fetch() that automatically attaches the admin
 * Bearer token. Use this for every API call made from /admin pages.
 *
 * On a 401/403 response, also clears the stale session so the layout's
 * guard redirects to the admin login screen instead of leaving the user
 * stuck on a page that silently fails every request.
 */
export async function adminFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = useAdminAuth.getState().adminToken
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  const res = await fetch(input, { ...init, headers })

  if (res.status === 401 || res.status === 403) {
    useAdminAuth.getState().clearAdminSession()
  }

  return res
}
