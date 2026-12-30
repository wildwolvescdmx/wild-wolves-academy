/**
 * Wild Wolves CDMX (Carmen Serdán OS)
 * Organ 6: Immune & Security System — Access Guard & Commercial Gate
 * Free Forever vs. Hybrid AI Trial (14 days / 5 AI uses) vs. PRO Tier
 */

export type UserPlanTier = 'free' | 'trial' | 'pro';

export interface PlanAccessCheck {
  canAccess: boolean;
  tier: UserPlanTier;
  remainingAiUses: number;
  messageES?: string;
  isUpgradeRequired: boolean;
}

export class ImmuneAccessGuard {
  public static checkFeatureAccess(
    feature: 'camera_ai' | 'shot_variants' | 'jump_bosco' | 'gamefilm' | 'full_catalog' | 'manual_tontos' | 'baseline_tests',
    planTier: UserPlanTier = 'free',
    remainingTrialUses: number = 5
  ): PlanAccessCheck {
    // 1. FREE FOREVER FEATURES (Always allowed)
    if (
      feature === 'manual_tontos' ||
      feature === 'baseline_tests' ||
      feature === 'shot_variants'
    ) {
      return {
        canAccess: true,
        tier: planTier,
        remainingAiUses: remainingTrialUses,
        isUpgradeRequired: false
      };
    }

    // 2. PRO SUBSCRIBER (Unconditional full access)
    if (planTier === 'pro') {
      return {
        canAccess: true,
        tier: 'pro',
        remainingAiUses: 9999,
        isUpgradeRequired: false
      };
    }

    // 3. TRIAL USERS (5 free AI uses)
    if (remainingTrialUses > 0) {
      return {
        canAccess: true,
        tier: 'trial',
        remainingAiUses: remainingTrialUses,
        isUpgradeRequired: false,
        messageES: `Prueba IA Activa: Te quedan ${remainingTrialUses} análisis de alta precisión.`
      };
    }

    // 4. FREE USER EXHAUSTED TRIAL -> Upgrade Required
    return {
      canAccess: false,
      tier: 'free',
      remainingAiUses: 0,
      isUpgradeRequired: true,
      messageES: 'Has aprovechado tus 5 análisis de prueba IA. Activa Alpha Lab PRO para acceso ilimitado en cancha.'
    };
  }

  public static generateReferralLink(athleteId: string): string {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://wild-wolves-academy.vercel.app';
    return `${baseUrl}/?ref=${encodeURIComponent(athleteId)}`;
  }
}
