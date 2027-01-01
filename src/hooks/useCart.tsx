import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product, CartItem } from '@/types/store';

interface CartStore {
  items: CartItem[];
  activeBundleId: string | null;
  addItem: (product: Product, quantity?: number) => void;
  setActiveBundle: (bundleId: string | null) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCart = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      activeBundleId: null,

      addItem: (product: Product, quantity = 1) => {
        set((state) => {
          const existingItem = state.items.find(item => item.product.id === product.id);

          if (existingItem) {
            return {
              activeBundleId:null,
              items: state.items.map(item =>
                item.product.id === product.id
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            };
          }

          return {
            activeBundleId:null,
            items: [...state.items, { product, quantity }],
          };
        });
      },

      setActiveBundle: (bundleId: string | null) => {
        set({ activeBundleId: bundleId });
      },

      removeItem: (productId: string) => {
        set((state) => {
          const nextItems = state.items.filter(item => item.product.id !== productId);
          return {
            items: nextItems,
            activeBundleId:null,
          };
        });
      },

      updateQuantity: (productId: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }

        set((state) => ({
          activeBundleId:null,
          items: state.items.map(item =>
            item.product.id === productId
              ? { ...item, quantity }
              : item
          ),
        }));
      },

      clearCart: () => set({ items: [], activeBundleId: null }),

      getTotal: () => {
        return get().items.reduce(
          (total, item) => total + item.product.price * item.quantity,
          0
        );
      },

      getItemCount: () => {
        return get().items.reduce((count, item) => count + item.quantity, 0);
      },
    }),
    {
      name: 'azkasmart-cart',
    }
  )
);
