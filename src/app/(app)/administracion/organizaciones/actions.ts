"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/documents/metadata";
import { t } from "@/lib/i18n";
import { organizationErrorKey } from "@/lib/organizations/errors";
import { parseStorageLimit } from "@/lib/organizations/storage";
import { isOrganizationStatus } from "@/lib/organizations/team";
import { errorSummary } from "@/lib/security/log";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "../../medicacion/actions";

const a = t.adminOrganizations;

// Only platform admins pass the RPCs (0016, 0017); everyone else gets not_platform_admin.

function revalidateOrganizations(id: string) {
  revalidatePath("/administracion/organizaciones");
  revalidatePath("/organizaciones");
  revalidatePath(`/organizaciones/${id}`);
}

function failure(context: string, error: { message?: string } | null) {
  const key = organizationErrorKey(error?.message);
  if (key === "notPlatformAdmin") return { ok: false, error: a.errors.notPlatformAdmin } as const;
  if (key === "organizationNotFound") return { ok: false, error: a.errors.organizationNotFound } as const;
  if (key === "invalidStorageLimit") return { ok: false, error: a.errors.invalidStorageLimit } as const;
  console.error(context, errorSummary(error));
  return { ok: false, error: a.errors.saveFailed } as const;
}

export async function setOrganizationStatus(orgId: string, status: string): Promise<ActionResult> {
  if (!isUuid(orgId) || !isOrganizationStatus(status)) return { ok: false, error: a.errors.saveFailed };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_status", { p_org: orgId, p_status: status });
  if (error) return failure("Failed to set organization status", error);
  revalidateOrganizations(orgId);
  return { ok: true, message: a.statusSaved };
}

export async function setStorageLimit(orgId: string, formData: FormData): Promise<ActionResult> {
  if (!isUuid(orgId)) return { ok: false, error: a.errors.saveFailed };
  const amount = formData.get("amount");
  const unit = formData.get("unit");
  const parsed = parseStorageLimit(typeof amount === "string" ? amount : null, typeof unit === "string" ? unit : null);
  if (!parsed.ok) return { ok: false, error: a.errors[parsed.error] };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_storage_limit", { p_org: orgId, p_bytes: parsed.bytes });
  if (error) return failure("Failed to set storage limit", error);
  revalidateOrganizations(orgId);
  return { ok: true, message: a.limitSaved };
}
