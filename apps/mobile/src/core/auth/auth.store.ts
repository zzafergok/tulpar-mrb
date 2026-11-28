import { create } from 'zustand';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

export interface AuthSessionState {
  status: AuthStatus;
  userId: string | null;
  setSignedIn: (userId: string) => void;
  setSignedOut: () => void;
  setLoading: () => void;
}

export const useAuthStore = create<AuthSessionState>((set) => ({
  status: 'loading',
  userId: null,
  setSignedIn: (userId) => set({ status: 'signedIn', userId }),
  setSignedOut: () => set({ status: 'signedOut', userId: null }),
  setLoading: () => set({ status: 'loading' }),
}));
