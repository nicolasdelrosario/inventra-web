import type { QueryClient } from "@tanstack/react-query";

export const unreadAlertsKey = ["inventory-alerts", "unread-count"] as const;

export async function refreshUnreadAlertCount(queryClient: QueryClient) {
  const filters = { queryKey: unreadAlertsKey };
  await queryClient.cancelQueries(filters);
  await queryClient.invalidateQueries(filters);
}
