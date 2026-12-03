/**
 * r8 Enterprise / Cloud Pro Boundary (ee/)
 *
 * Everything outside `ee/` is licensed under GNU AGPL-3.0.
 * Features gated here power r8 Cloud Pro ($19/mo) and self-hosted Enterprise licenses:
 * - Removing the "Collected with r8" viral widget badge
 * - Custom widget & collection form domains (e.g., love.yourdomain.com)
 * - Auto-syncing social mentions (X/Twitter, LinkedIn, Product Hunt)
 * - Multi-seat team workspaces & RBAC
 */

export type EnterpriseFeature =
  | "remove_badge"
  | "custom_domains"
  | "social_auto_sync"
  | "team_seats";

export interface EnterpriseEntitlements {
  tier: "community" | "pro" | "enterprise";
  licenseValid: boolean;
  features: Record<EnterpriseFeature, boolean>;
  maxSeats: number;
}

const VALID_PREFIXES = ["r8_pro_", "r8_ent_"] as const;

export function getEnterpriseEntitlements(
  licenseKey: string | undefined = process.env.R8_LICENSE_KEY
): EnterpriseEntitlements {
  const trimmed = (licenseKey ?? "").trim();

  if (trimmed.startsWith("r8_ent_") && trimmed.length >= 20) {
    return {
      tier: "enterprise",
      licenseValid: true,
      features: {
        remove_badge: true,
        custom_domains: true,
        social_auto_sync: true,
        team_seats: true,
      },
      maxSeats: 100,
    };
  }

  if (trimmed.startsWith("r8_pro_") && trimmed.length >= 20) {
    return {
      tier: "pro",
      licenseValid: true,
      features: {
        remove_badge: true,
        custom_domains: true,
        social_auto_sync: true,
        team_seats: false,
      },
      maxSeats: 3,
    };
  }

  // Default Community (AGPL-3.0) entitlements — full product, keeps subtle viral badge
  void VALID_PREFIXES;
  return {
    tier: "community",
    licenseValid: false,
    features: {
      remove_badge: false,
      custom_domains: false,
      social_auto_sync: false,
      team_seats: false,
    },
    maxSeats: 1,
  };
}

export function canUseEnterpriseFeature(
  feature: EnterpriseFeature,
  licenseKey?: string
): boolean {
  return getEnterpriseEntitlements(licenseKey).features[feature];
}
