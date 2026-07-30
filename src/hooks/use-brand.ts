import { useQuery } from "@tanstack/react-query";
import { DEFAULT_SETTINGS, siteSettingsQuery } from "@/lib/settings.functions";

/** Brand + currency config, admin-editable, with a safe fallback. */
export function useBrand() {
  const { data } = useQuery(siteSettingsQuery());
  return data ?? DEFAULT_SETTINGS;
}
