import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export const metadata: Metadata = {
  title: "Terms of Service | Khetivo",
  description:
    "Terms and conditions governing your use of the Khetivo Precision Farm Management OS web platform and mobile application.",
};

const SECTIONS = [
  { id: "acceptance", title: "Acceptance of Terms" },
  { id: "services", title: "Platform Services & Advisory Disclaimer" },
  { id: "accounts", title: "User Accounts & Farm Teams" },
  { id: "subscriptions", title: "Subscriptions, Billing & Refunds" },
  { id: "acceptable-use", title: "Acceptable Use" },
  { id: "intellectual-property", title: "Intellectual Property & Your Data" },
  { id: "liability", title: "Limitation of Liability" },
  { id: "governing-law", title: "Governing Law & Contact" },
];

export default function TermsOfServicePage() {
  return (
    <LegalPageLayout
      title="Terms of Service"
      subtitle="The terms governing access to and use of Khetivo Technologies Pvt. Ltd.’s farm management software, weather intelligence, and mobile companion apps."
      lastUpdated="November 30, 2026"
      currentPath="/terms"
      sections={SECTIONS}
    >
      <section id="acceptance" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">1. Acceptance of Terms</h2>
        <p>
          By accessing or using Khetivo (website, web dashboard, or mobile applications), you agree to be bound by these Terms of Service and our{" "}
          <Link href="/privacy" className="font-medium text-[#0C4B32] underline underline-offset-4">
            Privacy Policy
          </Link>
          . If you are using Khetivo on behalf of a farm, FPO, or agribusiness, you confirm that you are authorized to accept these terms on its behalf.
        </p>
      </section>

      <section id="services" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">2. Platform Services &amp; Advisory Disclaimer</h2>
        <p>
          Khetivo provides digital tools for multi-farm GPS mapping, live weather monitoring, crop cycle tracking, PAU-aligned agronomic advisories, AI leaf disease scanning, fleet maintenance, store inventory, worker delegation, and mandi ledger accounting.
        </p>
        <p>
          <strong>Agronomic &amp; Weather Disclaimer:</strong> Weather forecasts, satellite indices, AI leaf scan detections, and crop advisories are decision-support tools based on third-party data and agronomic models. Farming outcomes depend on local soil, weather, seed quality, and field execution; Khetivo does not guarantee specific crop yields, mandi prices, or pest-control outcomes. Always verify critical chemical or dosage decisions with a qualified local agronomist.
        </p>
      </section>

      <section id="accounts" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">3. User Accounts &amp; Farm Teams</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>You are responsible for maintaining the confidentiality of your login credentials, OTPs, and session access.</li>
          <li>When you invite farm workers or managers to your Khetivo workspace, you are responsible for managing their permissions and activities within your organization.</li>
          <li>You must provide accurate contact and farm information and promptly notify us of any unauthorized account access.</li>
        </ul>
      </section>

      <section id="subscriptions" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">4. Subscriptions, Billing &amp; Refunds</h2>
        <p>
          Certain Khetivo features are offered free of charge, while advanced plans or enterprise/FPO tiers may require a paid subscription processed via Razorpay or authorized payment partners.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Applicable plan pricing and billing cycles (monthly or annual) are displayed clearly prior to checkout.</li>
          <li>You may cancel renewal at any time before the next billing cycle; access continues through the end of the paid period.</li>
          <li>Duplicate charges or billing errors are refunded promptly upon verification with our support desk.</li>
        </ul>
      </section>

      <section id="acceptable-use" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">5. Acceptable Use</h2>
        <p>You agree not to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Reverse-engineer, scrape, or disrupt Khetivo APIs, dashboards, or underlying infrastructure.</li>
          <li>Upload unlawful, fraudulent, or malicious content, or impersonate another farmer or organization.</li>
          <li>Use automated bots to abuse OTP, weather, or AI scanning endpoints.</li>
        </ul>
      </section>

      <section id="intellectual-property" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">6. Intellectual Property &amp; Your Data</h2>
        <p>
          Khetivo retains all rights to the Khetivo platform, software, trademarks, UI, and proprietary models. You retain full ownership of the farm boundaries, crop logs, inventory records, and financial data you submit to Khetivo.
        </p>
      </section>

      <section id="liability" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">7. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by law, Khetivo is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. Khetivo Technologies Pvt. Ltd. shall not be liable for indirect, incidental, or consequential damages, including crop loss, market price fluctuations, or third-party network/power outages, beyond the fees paid by you to Khetivo in the preceding 12 months.
        </p>
      </section>

      <section id="governing-law" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">8. Governing Law &amp; Contact</h2>
        <p>
          These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the competent courts in India.
        </p>
        <div className="rounded-xl border border-[#DCE6DE] bg-[#F4F8F4] p-4 text-xs space-y-1">
          <p><strong>Khetivo Technologies Pvt. Ltd.</strong></p>
          <p>
            Support &amp; Legal Inquiries:{" "}
            <a href="mailto:hello@khetivo.com" className="font-medium text-[#0C4B32] underline underline-offset-4">
              hello@khetivo.com
            </a>
          </p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
