// src/store/index.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CartItem {
  productId: string
  title: string
  image: string
  price: number
  mrp: number
  gstRate: number
  quantity: number
  sku: string
  variantInfo?: Record<string, string>
}

export interface User {
  id: string
  name: string
  phone: string
  email?: string
  avatar?: string
  role: string
  loyaltyPoints: number
  referralCode: string
}

interface CartState {
  items: CartItem[]
  isOpen: boolean
  addItem: (item: CartItem) => void
  removeItem: (productId: string) => void
  updateQty: (productId: string, qty: number) => void
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
  total: () => number
  itemCount: () => number
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      addItem: (newItem) => set(state => {
        const existing = state.items.find(i => i.productId === newItem.productId && JSON.stringify(i.variantInfo) === JSON.stringify(newItem.variantInfo))
        if (existing) {
          return { items: state.items.map(i => i.productId === newItem.productId ? { ...i, quantity: i.quantity + newItem.quantity } : i), isOpen: true }
        }
        return { items: [...state.items, newItem], isOpen: true }
      }),
      removeItem: (productId) => set(state => ({ items: state.items.filter(i => i.productId !== productId) })),
      updateQty: (productId, qty) => set(state => ({
        items: qty <= 0 ? state.items.filter(i => i.productId !== productId) : state.items.map(i => i.productId === productId ? { ...i, quantity: qty } : i),
      })),
      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      total: () => get().items.reduce((s, i) => s + i.price * i.quantity, 0),
      itemCount: () => get().items.reduce((s, i) => s + i.quantity, 0),
    }),
    { name: 'evekartstores-cart' }
  )
)

interface AuthState {
  user: User | null
  token: string | null
  setUser: (user: User, token: string) => void
  logout: () => void
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setUser: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'evekartstores-auth' }
  )
)

interface WishlistState {
  ids: string[]
  toggle: (id: string) => void
  has: (id: string) => boolean
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (id) => set(state => ({ ids: state.ids.includes(id) ? state.ids.filter(i => i !== id) : [...state.ids, id] })),
      has: (id) => get().ids.includes(id),
    }),
    { name: 'evekartstores-wishlist' }
  )
)
