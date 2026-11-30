import type { Metadata } from "next";
import { LegalPageLayout } from "@/components/LegalPageLayout";

export const metadata: Metadata = {
  title: "Privacy Policy | Khetivo",
  description:
    "Learn how Khetivo Technologies Pvt. Ltd. collects, uses, protects, and respects your farm, personal, and operational data.",
};

const SECTIONS = [
  { id: "overview", title: "Overview & Commitment" },
  { id: "data-collected", title: "Information We Collect" },
  { id: "how-we-use", title: "How We Use Your Information" },
  { id: "data-sharing", title: "Data Sharing & Third-Party Services" },
  { id: "security-retention", title: "Data Security & Retention" },
  { id: "your-rights", title: "Your Rights & Choices" },
  { id: "contact", title: "Contact & Grievance Redressal" },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="How Khetivo Technologies Pvt. Ltd. collects, processes, and safeguards farmer, field, and operational data across our web and mobile platforms."
      lastUpdated="November 30, 2026"
      currentPath="/privacy"
      sections={SECTIONS}
    >
      <section id="overview" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">1. Overview &amp; Commitment</h2>
        <p>
          Khetivo Technologies Pvt. Ltd. (&ldquo;Khetivo&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) respects the privacy of every farmer, agronomist, FPO, and farm worker using the Khetivo Farm Management OS web dashboard and mobile application.
        </p>
        <p>
          Your farm boundaries, crop cycles, soil logs, and mandi financials belong to you. This Privacy Policy explains what information we collect, why we collect it, and how you can control or delete your data in accordance with applicable Indian data protection laws, including the Digital Personal Data Protection Act (DPDPA).
        </p>
      </section>

      <section id="data-collected" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">2. Information We Collect</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Account &amp; Identity Details:</strong> Name, mobile number, email address, state/district location, and authentication identifiers (including Google OAuth or OTP verification records).
          </li>
          <li>
            <strong>Farm &amp; Geospatial Data:</strong> Field names, acreage, GPS coordinates/polygons, soil test readings, irrigation schedules, and crop sowing/harvest records you enter or map.
          </li>
          <li>
            <strong>Operations &amp; Financial Logs:</strong> Equipment fleet maintenance records, store inventory (seeds, fertilizers, inputs), worker task assignments, attendance, and mandi sale/expense ledger entries.
          </li>
          <li>
            <strong>Diagnostics &amp; Leaf Scanner Media:</strong> Images uploaded to the AI Leaf Disease Scanner, support tickets, and basic device/browser telemetry needed for reliability and offline sync.
          </li>
        </ul>
      </section>

      <section id="how-we-use" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">3. How We Use Your Information</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Deliver hyper-local weather forecasts, satellite crop health insights, and PAU-aligned agronomic advisories tailored to your crops and pin codes.</li>
          <li>Power multi-farm management, worker delegation, equipment service reminders, and profit &amp; loss reporting.</li>
          <li>Verify identity via OTP/OAuth, process subscription payments, and send critical alerts (such as frost, heavy rain, or pest warnings).</li>
          <li>Improve platform accuracy, troubleshoot bugs, and provide Farmer Support Desk assistance.</li>
        </ul>
      </section>

      <section id="data-sharing" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">4. Data Sharing &amp; Third-Party Services</h2>
        <p>
          <strong>We never sell your personal or farm data to third parties.</strong> We share limited data only with trusted infrastructure and service partners strictly necessary to operate Khetivo:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Cloud &amp; Authentication:</strong> Appwrite and cloud hosting providers for secure data storage and login sessions.</li>
          <li><strong>Payments:</strong> Razorpay for processing subscription plans and invoices securely (we do not store full card or UPI credentials).</li>
          <li><strong>Weather &amp; Mapping APIs:</strong> Coordinates or district identifiers sent to weather and satellite providers solely to fetch forecasts and imagery.</li>
          <li><strong>Legal Compliance:</strong> When required by applicable law, court order, or government regulation.</li>
        </ul>
      </section>

      <section id="security-retention" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">5. Data Security &amp; Retention</h2>
        <p>
          We use TLS encryption in transit, role-based access controls, and scoped session tokens to protect your records. Account and farm records are retained while your account remains active or as needed to provide services and comply with tax/accounting obligations. Upon account deletion, personal identifiers are removed or anonymized within a reasonable operational window.
        </p>
      </section>

      <section id="your-rights" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">6. Your Rights &amp; Choices</h2>
        <p>You may at any time:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Access, review, or update your profile and farm details directly inside Khetivo.</li>
          <li>Export your crop, inventory, and ledger records.</li>
          <li>Withdraw consent or request permanent deletion of your account and associated personal data.</li>
        </ul>
      </section>

      <section id="contact" className="scroll-mt-24 space-y-3">
        <h2 className="text-lg font-semibold text-[#0C4B32]">7. Contact &amp; Grievance Redressal</h2>
        <p>
          For privacy questions, data access requests, or grievance redressal, contact our Data Protection &amp; Farmer Support Desk:
        </p>
        <div className="rounded-xl border border-[#DCE6DE] bg-[#F4F8F4] p-4 text-xs space-y-1">
          <p><strong>Khetivo Technologies Pvt. Ltd.</strong></p>
          <p>
            Email:{" "}
            <a href="mailto:hello@khetivo.com" className="font-medium text-[#0C4B32] underline underline-offset-4">
              hello@khetivo.com
            </a>
          </p>
          <p>Coverage: Punjab, Haryana, Rajasthan, Madhya Pradesh, Maharashtra &amp; Pan-India</p>
        </div>
      </section>
    </LegalPageLayout>
  );
}
