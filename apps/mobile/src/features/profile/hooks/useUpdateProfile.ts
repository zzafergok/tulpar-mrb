import type { UpdateMeBody, UserDto } from '@tulpar/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToastStore } from '@/components/ui/Toast';
import { posthogAnalytics } from '@/core/analytics/posthog';
import { toErrorKey } from '@/core/errors/api-error-map';
import { queryKeys } from '@/core/query/query-keys';
import { profileApi } from '../api/profile.api';

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { t } = useTranslation();
  const showToast = useToastStore((s) => s.show);

  return useMutation({
    mutationFn: (body: UpdateMeBody) => profileApi.updateMe(body),
    onMutate: async (body) => {
      const key = queryKeys.profile.me();
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<UserDto>(key);

      if (previous) {
        qc.setQueryData<UserDto>(key, {
          ...previous,
          displayName: body.displayName,
          locale: body.locale ?? previous.locale,
          photoUrl: body.photoUrl !== undefined ? body.photoUrl : previous.photoUrl,
          updatedAt: new Date().toISOString(),
        });
      }
      return { previous };
    },
    onSuccess: (updated) => {
      qc.setQueryData(queryKeys.profile.me(), updated);
      posthogAnalytics.track('profile_updated', { locale: updated.locale });
    },
    onError: (error, _vars, context) => {
      if (context?.previous !== undefined) {
        qc.setQueryData(queryKeys.profile.me(), context.previous);
      }
      showToast(t(toErrorKey(error)), 'error');
    },
  });
}
