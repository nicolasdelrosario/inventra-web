export function getVisibleAlertCount(
  alerts: readonly unknown[],
  canReadAlerts: boolean
) {
  return canReadAlerts ? alerts.length : undefined;
}
