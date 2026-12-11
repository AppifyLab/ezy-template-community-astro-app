import {Hono} from 'hono';

import type {PricingPlan, PricingPrice} from '../../lib/types';
import {publicGet} from '../../platform/api';

/**
 * `GET /site-api/plans` — the plans an AGENCY sells, for its pricing section:
 * `/api/public/plans/v1`, re-projected field by field. Only the agency's own
 * host answers; on a community site the platform says 404 and this returns
 * `{plans: []}`.
 *
 * Kept 5 minutes in memory: the platform caches it as long, and it shares a
 * 60-a-minute budget per caller (all of this Worker's visitors are one caller).
 * Each plan's button links its `signupPath` (`/signup?plan_id=<id>`, an App
 * page on this same host).
 */

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? value : []);

function toPrice(raw: Record<string, unknown>): PricingPrice {
  const interval = (raw.interval ?? {}) as Record<string, unknown>;
  return {
    amount: String(raw.amount ?? '0.00'),
    strikeThroughAmount: (raw.strikeThroughAmount as string | null) ?? null,
    currency: String(raw.currency ?? ''),
    priceType: String(raw.priceType ?? ''),
    trialDays: Number(raw.trialDays ?? 0),
    isDefault: raw.isDefault === true,
    intervalLabel: String(interval.label ?? ''),
  };
}

function toPlan(raw: Record<string, unknown>): PricingPlan {
  const id = Number(raw.id);
  return {
    id,
    title: String(raw.title ?? ''),
    description: (raw.description as string | null) ?? null,
    cardlessTrial: raw.cardlessTrial === true,
    // A same-host PATH only; anything else falls back to the documented shape.
    signupPath:
      typeof raw.signupPath === 'string' && raw.signupPath.startsWith('/')
        ? raw.signupPath
        : `/signup?plan_id=${id}`,
    prices: list<Record<string, unknown>>(raw.prices).map(toPrice),
  };
}

export const planRoutes = new Hono().get('/', async c => {
  const raw = await publicGet<{plans?: unknown}>(c.req.url, '/plans/v1', {
    ttlSeconds: 300,
  }).catch(() => null);
  const plans = list<Record<string, unknown>>(raw?.plans)
    .map(toPlan)
    .filter(plan => plan.prices.length > 0);
  return c.json({plans});
});
