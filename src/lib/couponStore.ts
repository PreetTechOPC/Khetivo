export interface CouponCode {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  label: string;
  active: boolean;
  usageCount: number;
  createdAt: string;
}

const STORAGE_KEY = "khetivo_admin_coupons_v1";

const DEFAULT_COUPONS: CouponCode[] = [
  {
    id: "cpn_1",
    code: "KHETIVO10",
    type: "percent",
    value: 10,
    label: "10% off",
    active: true,
    usageCount: 0,
    createdAt: "2026-12-01",
  },
  {
    id: "cpn_2",
    code: "KHETIVO20",
    type: "percent",
    value: 20,
    label: "20% off",
    active: true,
    usageCount: 0,
    createdAt: "2026-12-01",
  },
  {
    id: "cpn_3",
    code: "FARMER50",
    type: "percent",
    value: 50,
    label: "50% off",
    active: true,
    usageCount: 0,
    createdAt: "2026-12-01",
  },
  {
    id: "cpn_4",
    code: "SAVE500",
    type: "flat",
    value: 500,
    label: "₹500 flat off",
    active: true,
    usageCount: 0,
    createdAt: "2026-12-01",
  },
];

export function getCoupons(): CouponCode[] {
  if (typeof window === "undefined") return DEFAULT_COUPONS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_COUPONS));
      return DEFAULT_COUPONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_COUPONS;
  } catch {
    return DEFAULT_COUPONS;
  }
}

export function saveCoupons(coupons: CouponCode[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(coupons));
  } catch {
    // ignore storage errors
  }
}

export function findActiveCoupon(code: string): CouponCode | undefined {
  const normalized = code.trim().toUpperCase();
  return getCoupons().find((c) => c.active && c.code.toUpperCase() === normalized);
}

export function recordCouponUsage(code: string): void {
  const normalized = code.trim().toUpperCase();
  const coupons = getCoupons();
  const updated = coupons.map((c) =>
    c.code.toUpperCase() === normalized
      ? { ...c, usageCount: (c.usageCount ?? 0) + 1 }
      : c
  );
  saveCoupons(updated);
}
