import { t } from "@/lib/i18n";
import { ShelterMessage, ShelterShell } from "./shell";

export default function ShelterNotFound() {
  return (
    <ShelterShell>
      <ShelterMessage title={t.shelterPage.notFoundTitle}>{t.shelterPage.notFoundBody}</ShelterMessage>
    </ShelterShell>
  );
}
