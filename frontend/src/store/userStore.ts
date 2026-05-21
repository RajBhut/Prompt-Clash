import { create } from 'zustand';
import type { User } from '../types';

interface UserStore {
  user: User | null;
  token: string | null;
  isHost: boolean;
  hydrated: boolean;
  setUser: (user: User, token: string) => void;
  setIsHost: (isHost: boolean) => void;
  logout: () => void;
  hydrate: () => void;
}

export const useUserStore = create<UserStore>((set) => ({
  user: null,
  token: null,
  isHost: false,
  hydrated: false,

  setUser: (user, token) => {
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
    set({ user, token });
  },

  setIsHost: (isHost) => {
    sessionStorage.setItem('isHost', JSON.stringify(isHost));
    set({ isHost });
  },

  logout: () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    sessionStorage.removeItem('isHost');
    set({ user: null, token: null, isHost: false });
  },

  hydrate: () => {
    try {
      const userStr = localStorage.getItem('user');
      const token = localStorage.getItem('token');
      if (userStr && token) {
        const isHostStr = sessionStorage.getItem('isHost');
        const isHost = isHostStr ? JSON.parse(isHostStr) : false;
        set({ user: JSON.parse(userStr), token, isHost, hydrated: true });
      } else {
        set({ hydrated: true });
      }
    } catch {
      set({ hydrated: true });
    }
  },
}));
