import { requireStaffUser } from "@/lib/auth/require-staff";
import SettingsHubClient from "./SettingsHubClient";

export default async function SettingsHubPage() {
  await requireStaffUser();
  return <SettingsHubClient />;
}
