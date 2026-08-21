import { useQuery } from '@tanstack/react-query';
import { listAlerts } from '@/api/alert.api';
import { queryKeys } from '@/api/queryKeys';

export function useAlerts() {
  return useQuery({
    queryKey: queryKeys.alerts,
    queryFn: listAlerts,
  });
}
