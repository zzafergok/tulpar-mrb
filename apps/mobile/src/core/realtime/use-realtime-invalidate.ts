import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAuthStore } from '@/core/auth/auth.store';
import { queryKeys } from '@/core/query/query-keys';
import { realtimeSocket } from './socket';

export function useRealtimeInvalidate(): void {
  const qc = useQueryClient();
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (status !== 'signedIn') {
      realtimeSocket.disconnect();
      return;
    }

    void realtimeSocket.connect();
    const unsubSocket = realtimeSocket.subscribe((event) => {
      if (event.type === 'profile.updated') {
        qc.setQueryData(queryKeys.profile.me(), (old: Record<string, unknown> | undefined) =>
          old ? { ...old, ...event.payload } : old,
        );
      } else {
        void qc.invalidateQueries({ queryKey: [event.entity] });
      }
    });

    const subAppState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void realtimeSocket.connect();
        void qc.invalidateQueries();
      } else if (state === 'background') {
        realtimeSocket.disconnect();
      }
    });

    return () => {
      unsubSocket();
      subAppState.remove();
      realtimeSocket.disconnect();
    };
  }, [qc, status]);
}
