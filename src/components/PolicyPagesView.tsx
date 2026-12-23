import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import { OZAAS_WHATSAPP_DISPLAY } from '../data/initialCatalog';
import { AppRoute } from '../types/store';
import { AnimatedNumber } from './AnimatedNumber';
import { PhoneNumberInput } from './PhoneNumberInput';
import { WhatsAppIcon } from './WhatsAppIcon';
import { buildWhatsAppUrl } from '../utils/formatters';
import { sanitizeUserText } from '../utils/security';

interface PolicyPagesViewProps {
  route: Exclude<AppRoute, 'store' | 'admin'>;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export const PolicyPagesView: React.FC<PolicyPagesViewProps> = ({
  route,
  onNavigate,
}) => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const [delName, setDelName] = useState('');
  const [delEmail, setDelEmail] = useState('');
  const [delPhoneOrOrder, setDelPhoneOrOrder] = useState('');
  const [delScope, setDelScope] = useState('Delete entire account & saved profile');
  const [delNotes, setDelNotes] = useState('');
  const [delSubmitted, setDelSubmitted] = useState<{
    name: string;
    email: string;
    phoneOrOrder: string;
    scope: string;
    notes: string;
  } | null>(null);

  const policyNavItems: Array<{ route: AppRoute; href: string; label: string }> = [
    { route: 'about', href: '/about', label: 'About Us' },
    { route: 'contact', href: '/contact', label: 'Contact & Support' },
    { route: 'privacy', href: '/privacy-policy', label: 'Privacy Policy' },
    { route: 'terms', href: '/terms', label: 'Terms of Service' },
    { route: 'data-deletion', href: '/data-deletion', label: 'Data Deletion' },
    { route: 'shipping', href: '/shipping-policy', label: 'Shipping & Returns' },
    { route: 'disclaimer', href: '/disclaimer', label: 'Disclaimer' },
  ];

  const handlePolicyLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetRoute: AppRoute
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(targetRoute);
  };

  const handleDeletionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = sanitizeUserText(delName, 100);
    const safeEmail = sanitizeUserText(delEmail, 140);
    const safePhoneOrOrder = sanitizeUserText(delPhoneOrOrder, 80);
    const safeScope = sanitizeUserText(delScope, 120);
    const safeNotes = sanitizeUserText(delNotes, 1000);

    if (!safeName || !safeEmail) {
      return;
    }
    setDelSubmitted({
      name: safeName,
      email: safeEmail,
      phoneOrOrder: safePhoneOrOrder,
      scope: safeScope,
      notes: safeNotes,
    });
    setDelName('');
    setDelEmail('');
    setDelPhoneOrOrder('');
    setDelNotes('');
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeName = sanitizeUserText(contactName, 100);
    const safeEmail = sanitizeUserText(contactEmail, 120);
    const safePhone = sanitizeUserText(contactPhone, 30);
    const safeMessage = sanitizeUserText(contactMessage, 1500);

    if (!safeName || !safeEmail || !safePhone || !safeMessage) {
      return;
    }
    setContactSent(true);
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setContactSubject('');
    setContactMessage('');
  };

  return (
    <main className="mx-auto max-w-5xl px-3.5 py-5 sm:px-6 sm:py-12 lg:px-8">
      {/* Clean Back Link (no duplicate navigation button bar) */}
      <div className="mb-4 sm:mb-6">
        <button
          type="button"
          onClick={() => onNavigate('store')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] hover:border-[#0F3D3E]/40 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Storefront</span>
        </button>
      </div>

      {/* Content Container */}
      <article className="rounded-3xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0D2728] p-4 sm:p-10 shadow-sm text-[#112425] dark:text-[#FAF9F6]">
        {route === 'about' && (
          <div className="space-y-6">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                OZAAS · Ideas Life
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
                About OZAAS · Authorized Thermex™ Store
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80 max-w-3xl">
                Headquartered in Karachi, Pakistan, OZAAS (ozaaspk.com)
                exclusively retails original Thermex™ insulated kitchenware —
                spanning vacuum thermal flasks, beverage coolers, casserole
                hotpots, and bridal giftsets delivered across Pakistan and
                worldwide.
              </p>
            </header>

            <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-5">
                <ShieldCheck className="h-5 w-5 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                <h2 className="mt-3 font-display text-lg font-bold">
                  <AnimatedNumber value={100} suffix="%" durationMs={1650} /> Original Thermex™
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                  Every Thermex vacuum flask, water cooler faucet, insulated
                  hotpot, and giftset carton is physically inspected at our North
                  Karachi dispatch facility before packing to verify finish and
                  thermal seal integrity.
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-5">
                <Truck className="h-5 w-5 text-[#E05A36] dark:text-[#F59E0B]" />
                <h2 className="mt-3 font-display text-lg font-bold">
                  Pakistan &amp; Global Dispatch
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                  Dispatched daily from our Sector 7D/1 North Karachi
                  headquarters with Cash on Delivery across all cities in
                  Pakistan and tracked international express delivery worldwide.
                </p>
              </div>

              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-5">
                <FileText className="h-5 w-5 text-[#15803D] dark:text-[#4ADE80]" />
                <h2 className="mt-3 font-display text-lg font-bold">
                  Transparent Pricing
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                  All storefront prices are clearly stated in Pakistani Rupees
                  (PKR), with exact delivery charges calculated upfront based on
                  your chosen city, neighborhood, or country before confirmation.
                </p>
              </div>
            </section>

            <section className="space-y-3 text-sm sm:text-base leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
              <h2 className="font-display text-xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Our Thermex™ Collections
              </h2>
              <p>
                <strong>Vacuum Thermal Flasks:</strong> Full{' '}
                <AnimatedNumber value={2026} useGrouping={false} durationMs={1800} /> range across
                Series MS, SS, CS, SSD, SSPG, SSPS, Gold, Plastic Body, Imported,
                IMH, Ibex, and Day Night — engineered for up to{' '}
                <AnimatedNumber value={24} durationMs={1600} />-hour hot and
                cold retention.
              </p>
              <p>
                <strong>Water Coolers &amp; Dispensers:</strong> Heavy-duty TC001
                (<AnimatedNumber value={11.0} decimals={1} useGrouping={false} durationMs={1600} />L), TC002 (<AnimatedNumber value={9.0} decimals={1} useGrouping={false} durationMs={1600} />L), and IMH5001 (<AnimatedNumber value={4.5} decimals={1} useGrouping={false} durationMs={1600} />L) insulated coolers built
                in brushed steel, metallic copper, mirror chrome, and mirror gold.
              </p>
              <p>
                <strong>Insulated Hotpots &amp; Bridal Giftsets:</strong> Single
                Small/Medium/Large casseroles, <AnimatedNumber value={3} useGrouping={false} durationMs={1400} />-piece nested hotpot sets, and{' '}
                <AnimatedNumber value={4} useGrouping={false} durationMs={1400} />-piece / <AnimatedNumber value={5} useGrouping={false} durationMs={1400} />-piece Vol:<AnimatedNumber value={1} useGrouping={false} durationMs={1400} /> &amp; Vol:<AnimatedNumber value={2} useGrouping={false} durationMs={1400} /> Giftsets ready for family dining
                and gifting.
              </p>
            </section>
          </div>
        )}

        {route === 'contact' && (
          <div className="space-y-8">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                Customer Support · Pakistan &amp; Worldwide
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
                Contact Us
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80">
                Have a question about an order, product specifications, wholesale
                inquiries, or domestic &amp; international shipping? Reach out
                directly to our support team.
              </p>
            </header>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="md:col-span-5 space-y-4">
                <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-5 space-y-4">
                  <h2 className="font-display text-lg font-bold">
                    Official Store Details
                  </h2>
                  <ul className="space-y-3 text-sm text-gray-700 dark:text-[#FAF9F6]/85">
                    <li className="flex items-start gap-3">
                      <MapPin className="h-4 w-4 mt-1 shrink-0 text-[#E05A36]" />
                      <div>
                        <p className="font-semibold">Dispatch &amp; Office Address</p>
                        <p className="text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                          Sector 7D/1 North Karachi, Karachi, Sindh, Pakistan
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <Mail className="h-4 w-4 mt-1 shrink-0 text-[#E05A36]" />
                      <div>
                        <p className="font-semibold">Support Email</p>
                        <a
                          href="mailto:info@ozaaspk.com"
                          className="text-xs text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline"
                        >
                          info@ozaaspk.com
                        </a>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <Phone className="h-4 w-4 mt-1 shrink-0 text-[#E05A36]" />
                      <div>
                        <p className="font-semibold">Phone &amp; WhatsApp</p>
                        <a
                          href="tel:+923376188887"
                          className="font-mono-num text-xs text-[#0F3D3E] dark:text-[#5EEAD4] hover:underline"
                        >
                          {OZAAS_WHATSAPP_DISPLAY}
                        </a>
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <Clock className="h-4 w-4 mt-1 shrink-0 text-[#E05A36]" />
                      <div>
                        <p className="font-semibold">Business Hours</p>
                        <p className="text-xs text-gray-500 dark:text-[#FAF9F6]/65">
                          Monday – Saturday, <AnimatedNumber value={9} useGrouping={false} durationMs={1400} />:00 AM – <AnimatedNumber value={5} useGrouping={false} durationMs={1400} />:00 PM PKT
                        </p>
                      </div>
                    </li>
                  </ul>

                  <a
                    href={buildWhatsAppUrl(
                      'Assalam-o-Alaikum OZAAS Support! I need assistance regarding your kitchenware products.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-whatsapp-cta px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-105 transition"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>Message Us on WhatsApp</span>
                  </a>
                </div>
              </div>

              <div className="md:col-span-7">
                {contactSent ? (
                  <div className="rounded-2xl border border-green-200 dark:border-green-500/30 bg-green-50 dark:bg-green-950/40 p-6 text-center space-y-3">
                    <CheckCircle2 className="mx-auto h-10 w-10 text-[#15803D] dark:text-[#4ADE80]" />
                    <h3 className="font-display text-xl font-bold">
                      Message Received
                    </h3>
                    <p className="text-sm text-gray-700 dark:text-[#FAF9F6]/80">
                      Thank you for contacting OZAAS. Our support desk at{' '}
                      <span className="font-semibold">info@ozaaspk.com</span>{' '}
                      responds to all inquiries within <AnimatedNumber value={1} useGrouping={false} durationMs={1400} /> business day.
                    </p>
                    <button
                      type="button"
                      onClick={() => setContactSent(false)}
                      className="min-h-[42px] rounded-xl bg-emerald-luxury px-5 py-2 text-xs font-semibold text-white"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Full Name *
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="e.g. Maqsood Khan"
                          className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Email Address *
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="iamaqsoodkhan@gmail.com"
                          className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                      <div className="sm:col-span-7">
                        <label
                          htmlFor="contact-phone"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Phone / WhatsApp *
                        </label>
                        <PhoneNumberInput
                          id="contact-phone"
                          value={contactPhone}
                          onChange={setContactPhone}
                          preferredCountryCode="PK"
                          required
                          minLength={7}
                          buttonClassName="!bg-[#FAF9F6] dark:!bg-[#071A1B]"
                          inputClassName="!bg-[#FAF9F6] dark:!bg-[#071A1B]"
                        />
                      </div>

                      <div className="sm:col-span-5">
                        <label
                          htmlFor="contact-subject"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Subject
                        </label>
                        <input
                          id="contact-subject"
                          type="text"
                          value={contactSubject}
                          onChange={(e) => setContactSubject(e.target.value)}
                          placeholder="Order or product inquiry"
                          className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold mb-1.5"
                      >
                        Message *
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        required
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Write your question, feedback, or order reference..."
                        className="w-full rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] p-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-luxury px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
                    >
                      <Send className="h-4 w-4" />
                      <span>Send Inquiry</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {route === 'privacy' && (
          <div className="space-y-6 text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                Legal, Google OAuth &amp; Data Protection
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Privacy Policy
              </h1>
              <p className="mt-2 text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                Last updated: December <AnimatedNumber value={2026} useGrouping={false} durationMs={1750} /> · Applicable to OZAAS — Ideas Life (ozaaspk.com &amp; ozaas.netlify.app)
              </p>
            </header>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={1} useGrouping={false} durationMs={1400} />. Who We Are &amp; Information We Collect
              </h2>
              <p>
                OZAAS — Ideas Life (&quot;OZAAS&quot;, &quot;we&quot;, &quot;our&quot;) operates the official
                Thermex™ online storefront at{' '}
                <strong>ozaaspk.com</strong> and <strong>ozaas.netlify.app</strong>.
                When you browse our store or place an order, we collect only the
                details needed to fulfill and deliver your kitchenware parcel
                accurately: your full name, mobile/WhatsApp contact number,
                selected city, country, or pinned map coordinates, and street
                delivery address.
              </p>
              <p>
                We also use standard browser storage (localStorage) to preserve
                your shopping bag, saved wishlist, preferred dark/light theme,
                and delivery location selection between visits.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={2} useGrouping={false} durationMs={1400} />. Google Sign-In &amp; OAuth User Data
              </h2>
              <p>
                OZAAS offers optional <strong>Sign in with Google</strong> powered
                by Google Firebase Authentication. When you choose to sign in
                with your Google account, we request access only to basic
                identity information:
              </p>
              <ul className="list-disc space-y-1.5 pl-5 text-sm">
                <li>
                  <strong>Google account data accessed:</strong> Your display
                  name, email address, profile photo URL, and unique Firebase /
                  Google user ID (UID). We do not request access to your Gmail
                  messages, Google Drive files, contacts, calendar, or passwords.
                </li>
                <li>
                  <strong>How we use this data:</strong> To sign you into your
                  OZAAS customer account, save your optional delivery phone
                  number and address for faster checkout, display your own past
                  orders across devices, and verify authorized store
                  administrator access.
                </li>
                <li>
                  <strong>Storage &amp; protection:</strong> Account identity and
                  saved profile details are stored securely using Google Firebase
                  Authentication and Cloud Firestore over encrypted HTTPS
                  connections. Access is restricted by database security rules so
                  you can only access your own profile and orders.
                </li>
                <li>
                  <strong>No sale or ad sharing of Google user data:</strong> We
                  never sell, rent, trade, or transfer Google user data to data
                  brokers, advertisers, or unrelated third parties.
                </li>
              </ul>

              <div className="rounded-2xl border border-[#0F3D3E]/25 dark:border-[#5EEAD4]/25 bg-[#0F3D3E]/[0.04] dark:bg-[#071A1B] p-4 sm:p-5 space-y-2">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F3D3E] dark:text-[#5EEAD4]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Google API Services User Data Policy — Limited Use</span>
                </p>
                <p className="text-sm leading-relaxed">
                  OZAAS&apos;s use and transfer to any other app of information
                  received from Google APIs will adhere to the{' '}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                  >
                    Google API Services User Data Policy
                  </a>
                  , including the Limited Use requirements.
                </p>
              </div>

              <p>
                You may revoke OZAAS&apos;s access to your Google account at any
                time from your{' '}
                <a
                  href="https://myaccount.google.com/permissions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline inline-flex items-center gap-1"
                >
                  <span>Google Account Permissions page</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={3} useGrouping={false} durationMs={1400} />. Google AdSense, Cookies &amp; Consent
              </h2>
              <p>
                OZAAS uses essential browser storage for your shopping bag and
                delivery location, as well as analytics and advertising cookies.
                Third-party vendors, including Google, use cookies (including
                the DoubleClick / DART cookie) to serve ads based on a
                visitor&apos;s prior visits to our website or other websites on
                the Internet.
              </p>
              <p>
                You may opt out of personalized advertising at any time by
                visiting{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  Google Ads Settings
                </a>{' '}
                or opt out of third-party vendor cookies via{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  aboutads.info
                </a>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={4} useGrouping={false} durationMs={1400} />. Location Data &amp; Google Maps Services
              </h2>
              <p>
                If you grant browser location permission or drop a pin on our
                map selector, coordinates are used strictly to identify your
                delivery city or region and compute accurate shipping charges.
                Interactive maps, geocoding, and route calculations are powered by
                Google Maps Platform and are subject to Google&apos;s{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  Privacy Policy
                </a>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={5} useGrouping={false} durationMs={1400} />. Data Sharing, Retention &amp; Security
              </h2>
              <p>
                We never sell, rent, or trade your personal contact information or
                addresses to third-party marketers. Order details are shared only
                with our dispatch riders or partner domestic &amp; international
                courier services strictly as needed to complete your delivery.
                Account profiles are kept while your account remains active or
                until you request deletion; basic order receipts may be retained
                solely as required for accounting, warranty, or dispute
                resolution.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={6} useGrouping={false} durationMs={1400} />. Your Privacy Rights &amp; Data Deletion
              </h2>
              <p>
                You may request access, correction, export, or permanent deletion
                of your OZAAS account and personal data at any time through our{' '}
                <a
                  href="/data-deletion"
                  onClick={(e) => handlePolicyLinkClick(e, 'data-deletion')}
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  User Data &amp; Account Deletion page
                </a>{' '}
                or by emailing{' '}
                <a
                  href="mailto:info@ozaaspk.com"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  info@ozaaspk.com
                </a>
                . We process all verified requests within{' '}
                <AnimatedNumber value={7} useGrouping={false} durationMs={1400} /> business days.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={7} useGrouping={false} durationMs={1400} />. Children&apos;s Information &amp; Contact
              </h2>
              <p>
                OZAAS does not knowingly collect personal information from
                children under the age of <AnimatedNumber value={13} durationMs={1400} />. If you believe a child has
                submitted personal data or if you have any questions about this
                Privacy Policy, contact us at{' '}
                <a
                  href="mailto:info@ozaaspk.com"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  info@ozaaspk.com
                </a>{' '}
                or Sector 7D/1 North Karachi, Karachi, Pakistan.
              </p>
            </section>
          </div>
        )}

        {route === 'terms' && (
          <div className="space-y-6 text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                Store Agreement
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Terms of Service
              </h1>
              <p className="mt-2 text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                Effective: December <AnimatedNumber value={2026} useGrouping={false} durationMs={1750} /> · OZAAS — Ideas Life (ozaaspk.com &amp; ozaas.netlify.app)
              </p>
            </header>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={1} useGrouping={false} durationMs={1400} />. Acceptance of Terms
              </h2>
              <p>
                By accessing, signing in, or placing orders through OZAAS
                (ozaaspk.com / ozaas.netlify.app), you agree to be bound by
                these Terms of Service, our{' '}
                <a
                  href="/privacy-policy"
                  onClick={(e) => handlePolicyLinkClick(e, 'privacy')}
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  Privacy Policy
                </a>
                , and all applicable laws of Pakistan. If you do not agree with
                any part of these terms, please refrain from using the website.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={2} useGrouping={false} durationMs={1400} />. Google Sign-In &amp; Customer Accounts
              </h2>
              <p>
                You may browse and order as a guest or sign in using your Google
                account via Google Firebase Authentication. When using Google
                Sign-In, you are responsible for maintaining the security of
                your Google account and ensuring that any saved delivery phone
                number or address is accurate. You must not attempt to access
                another customer&apos;s orders, misuse administrative endpoints,
                or submit fraudulent orders. We reserve the right to suspend
                accounts that violate these terms or engage in abusive activity.
              </p>
              <p>
                You may disconnect your Google account and request deletion of
                your stored OZAAS profile at any time via our{' '}
                <a
                  href="/data-deletion"
                  onClick={(e) => handlePolicyLinkClick(e, 'data-deletion')}
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  Data &amp; Account Deletion page
                </a>
                .
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={3} useGrouping={false} durationMs={1400} />. Product Listings, Stock &amp; Pricing
              </h2>
              <p>
                All prices on OZAAS are listed in Pakistani Rupees (PKR). While
                we make every effort to keep product specifications, photographs,
                and availability accurate, minor color variations may occur due
                to screen calibration or natural finish differences. We reserve
                the right to update product prices or mark items Out of Stock
                prior to order confirmation.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={4} useGrouping={false} durationMs={1400} />. Nationwide COD &amp; Worldwide Orders
              </h2>
              <p>
                We ship across all cities in Pakistan (via Cash on Delivery) as
                well as international destinations worldwide from our Sector 7D/1
                North Karachi dispatch hub. Customers must provide an active
                mobile/WhatsApp number and clear street address so delivery can be
                verified and completed smoothly. See our{' '}
                <a
                  href="/shipping-policy"
                  onClick={(e) => handlePolicyLinkClick(e, 'shipping')}
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  Shipping &amp; Return Policy
                </a>{' '}
                for delivery timelines and replacement eligibility.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={5} useGrouping={false} durationMs={1400} />. Intellectual Property &amp; Acceptable Use
              </h2>
              <p>
                All OZAAS branding, logos, product descriptions, photography, and
                website design assets remain the intellectual property of OZAAS
                Ideas Life and may not be reproduced commercially without written
                consent. Thermex™ names and product series marks belong to their
                respective brand owners.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={6} useGrouping={false} durationMs={1400} />. Limitation of Liability &amp; Governing Law
              </h2>
              <p>
                Services are provided on an &quot;as available&quot; basis. To the
                fullest extent permitted by law, OZAAS is not liable for indirect
                or consequential damages, temporary service interruptions, or
                courier delays outside our control. These terms are governed by
                the laws of the Islamic Republic of Pakistan.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={7} useGrouping={false} durationMs={1400} />. Changes &amp; Contact
              </h2>
              <p>
                We may update these terms periodically to reflect operational or
                regulatory updates. Questions may be directed to{' '}
                <a
                  href="mailto:info@ozaaspk.com"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  info@ozaaspk.com
                </a>
                .
              </p>
            </section>
          </div>
        )}

        {route === 'data-deletion' && (
          <div className="space-y-6 text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                Google OAuth &amp; Account Controls
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                User Data &amp; Account Deletion
              </h1>
              <p className="mt-2 text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                Applicable to OZAAS — Ideas Life (ozaaspk.com &amp; ozaas.netlify.app)
              </p>
            </header>

            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                How to Revoke Google Access &amp; Delete Your Data
              </h2>
              <ol className="space-y-3 list-decimal pl-5">
                <li>
                  <strong>Revoke Google OAuth access immediately:</strong> Open
                  your{' '}
                  <a
                    href="https://myaccount.google.com/permissions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline inline-flex items-center gap-1"
                  >
                    <span>Google Account Permissions</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  , select <strong>OZAAS</strong>, and choose{' '}
                  <em>Remove Access</em>. This immediately stops OZAAS from
                  receiving any new Google Sign-In tokens.
                </li>
                <li>
                  <strong>Clear local device storage:</strong> You can clear
                  your saved shopping cart, wishlist, and location cache from
                  your browser settings at any time.
                </li>
                <li>
                  <strong>Request permanent server data deletion:</strong> Submit
                  the form below or email{' '}
                  <a
                    href="mailto:info@ozaaspk.com?subject=OZAAS%20Data%20Deletion%20Request"
                    className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                  >
                    info@ozaaspk.com
                  </a>{' '}
                  from your registered Google email address. We permanently
                  delete your Firebase user profile, saved phone number, and
                  saved delivery address within{' '}
                  <AnimatedNumber value={7} useGrouping={false} durationMs={1400} /> business days.
                </li>
              </ol>
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-4 space-y-1.5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15803D] dark:text-[#4ADE80]">
                  <Trash2 className="h-4 w-4 shrink-0" />
                  <span>Deleted Upon Request</span>
                </p>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-[#FAF9F6]/75">
                  Firebase Authentication login record, Google display name,
                  email, profile photo URL, saved phone number, default delivery
                  address, and non-essential customer profile records.
                </p>
              </div>
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-4 space-y-1.5">
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F3D3E] dark:text-[#5EEAD4]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Limited Retention Note</span>
                </p>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-[#FAF9F6]/75">
                  If you placed a completed purchase, minimal invoice amounts
                  and order dates may be anonymized and retained strictly where
                  required for accounting, warranty, or legal compliance.
                </p>
              </div>
            </section>

            <section className="rounded-2xl border border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6] mb-1">
                Submit a Data Deletion Request
              </h2>
              <p className="text-xs text-gray-500 dark:text-[#FAF9F6]/65 mb-4">
                Enter the details of the account or order record you want
                removed. We will confirm completion via email within{' '}
                <AnimatedNumber value={7} useGrouping={false} durationMs={1400} /> business days.
              </p>

              {delSubmitted ? (
                <div className="rounded-2xl border border-green-200 dark:border-green-500/30 bg-green-50 dark:bg-green-950/40 p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#15803D] dark:text-[#4ADE80]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <h3 className="font-display text-lg font-bold">
                      Deletion Request Prepared
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-700 dark:text-[#FAF9F6]/85">
                    To verify account ownership securely, please send this
                    pre-filled request from{' '}
                    <strong>{delSubmitted.email}</strong> to{' '}
                    <strong>info@ozaaspk.com</strong> (or notify us on WhatsApp).
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <a
                      href={`mailto:info@ozaaspk.com?subject=${encodeURIComponent(
                        `OZAAS Data Deletion Request — ${delSubmitted.email}`
                      )}&body=${encodeURIComponent(
                        `Assalam-o-Alaikum OZAAS Privacy Team,\n\nPlease delete my personal data from OZAAS.\n\nName: ${delSubmitted.name}\nGoogle / Account Email: ${delSubmitted.email}\nPhone / Order ID: ${delSubmitted.phoneOrOrder || 'N/A'}\nRequest Type: ${delSubmitted.scope}\nAdditional Notes: ${delSubmitted.notes || 'None'}\n\nThank you.`
                      )}`}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-luxury px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition"
                    >
                      <Mail className="h-4 w-4" />
                      <span>Send via Email</span>
                    </a>
                    <a
                      href={buildWhatsAppUrl(
                        `Assalam-o-Alaikum OZAAS! Data deletion request for ${delSubmitted.email} (${delSubmitted.scope}).${
                          delSubmitted.phoneOrOrder
                            ? ` Ref: ${delSubmitted.phoneOrOrder}`
                            : ''
                        }`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-whatsapp-cta px-4 py-2 text-xs font-semibold text-white hover:brightness-105 transition"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      <span>Notify on WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setDelSubmitted(null)}
                      className="inline-flex min-h-[42px] items-center rounded-xl border border-gray-300 dark:border-white/20 px-4 py-2 text-xs font-semibold text-gray-700 dark:text-[#FAF9F6]"
                    >
                      Submit Another Request
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleDeletionSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="del-name"
                        className="block text-xs font-semibold mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="del-name"
                        type="text"
                        required
                        value={delName}
                        onChange={(e) => setDelName(e.target.value)}
                        placeholder="Your full name"
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="del-email"
                        className="block text-xs font-semibold mb-1.5"
                      >
                        Google / Account Email *
                      </label>
                      <input
                        id="del-email"
                        type="email"
                        required
                        value={delEmail}
                        onChange={(e) => setDelEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="del-ref"
                        className="block text-xs font-semibold mb-1.5"
                      >
                        Mobile Number or Order ID (Optional)
                      </label>
                      <input
                        id="del-ref"
                        type="text"
                        value={delPhoneOrOrder}
                        onChange={(e) => setDelPhoneOrOrder(e.target.value)}
                        placeholder="e.g. +92 300 0000000 or OZ-1234"
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="del-scope"
                        className="block text-xs font-semibold mb-1.5"
                      >
                        Deletion Request Type
                      </label>
                      <select
                        id="del-scope"
                        value={delScope}
                        onChange={(e) => setDelScope(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                      >
                        <option>Delete entire account &amp; saved profile</option>
                        <option>Remove saved phone &amp; delivery address only</option>
                        <option>Request copy &amp; deletion of order contact data</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="del-notes"
                      className="block text-xs font-semibold mb-1.5"
                    >
                      Additional Details (Optional)
                    </label>
                    <textarea
                      id="del-notes"
                      rows={2}
                      value={delNotes}
                      onChange={(e) => setDelNotes(e.target.value)}
                      placeholder="Any additional information to help us locate your record..."
                      className="w-full rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] p-3 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-luxury px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Prepare Deletion Request</span>
                  </button>
                </form>
              )}
            </section>
          </div>
        )}

        {route === 'disclaimer' && (
          <div className="space-y-6 text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                Transparency Notice
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Disclaimer
              </h1>
              <p className="mt-2 text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                OZAAS · ozaaspk.com &amp; ozaas.netlify.app
              </p>
            </header>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                General Information
              </h2>
              <p>
                All product descriptions, thermal retention estimates, care
                guidance, and household tips published on OZAAS are provided in
                good faith for general consumer information. While we strive for
                complete accuracy, thermal performance depends on ambient
                temperature, pre-heating, and lid sealing during everyday use.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                External Links &amp; Advertising Disclosure
              </h2>
              <p>
                Our website may link to external messaging or map services
                (such as WhatsApp and Google Maps) or display third-party
                advertisements. OZAAS does not control external third-party
                websites and is not responsible for the content, availability,
                or privacy practices of external domains.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                Limitation of Liability
              </h2>
              <p>
                To the fullest extent permitted by law, OZAAS shall not be held
                liable for indirect or consequential damages arising from
                improper handling of fragile glass-refill thermal flasks, misuse
                of kitchen tools, or courier delays caused by weather, customs,
                or transit disruptions.
              </p>
            </section>
          </div>
        )}

        {route === 'shipping' && (
          <div className="space-y-6 text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                Delivery &amp; Customer Care
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Shipping &amp; Return Policy
              </h1>
            </header>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={1} useGrouping={false} durationMs={1400} />. All-Pakistan COD &amp; Worldwide Shipping Coverage
              </h2>
              <p>
                All orders are dispatched daily from our Sector 7D/1 North
                Karachi fulfillment center. We offer same/next-day express rider
                delivery locally, <AnimatedNumber value={2} useGrouping={false} durationMs={1400} />–<AnimatedNumber value={5} useGrouping={false} durationMs={1400} /> business day Cash on Delivery (COD) across
                every city in Pakistan (Lahore, Islamabad, Rawalpindi,
                Faisalabad, Multan, Peshawar, Quetta &amp; nationwide), and
                tracked international air parcel shipping (<AnimatedNumber value={5} useGrouping={false} durationMs={1400} />–<AnimatedNumber value={10} useGrouping={false} durationMs={1400} /> business days)
                worldwide.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={2} useGrouping={false} durationMs={1400} />. Open-Parcel Inspection &amp; <AnimatedNumber value={7} useGrouping={false} durationMs={1400} />-Day Replacement
              </h2>
              <p>
                We inspect every Thermex vacuum flask glass refill, water cooler
                tap, hotpot casing, and giftset prior to dispatch. If an item
                arrives damaged, cracked, or incorrect, notify us within <AnimatedNumber value={48} durationMs={1600} /> hours
                of delivery via WhatsApp ({OZAAS_WHATSAPP_DISPLAY}) or email
                (info@ozaaspk.com) with a photo of the item and order ID for a
                prompt replacement or exchange within <AnimatedNumber value={7} useGrouping={false} durationMs={1400} /> days.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                <AnimatedNumber value={3} useGrouping={false} durationMs={1400} />. Return Eligibility
              </h2>
              <p>
                Returned items must be unused, unwashed, and in their original
                packaging. Used kitchenware or thermal flasks damaged after
                delivery due to dropping cannot be covered under replacement.
              </p>
            </section>
          </div>
        )}

        {/* Quick cross-links between all OZAAS legal & compliance pages */}
        <nav
          aria-label="Legal and policy pages"
          className="mt-10 border-t border-gray-100 dark:border-white/10 pt-6 flex flex-wrap items-center gap-2"
        >
          {policyNavItems.map((item) => {
            const isActive = route === item.route;
            return (
              <a
                key={item.route}
                href={item.href}
                onClick={(e) => handlePolicyLinkClick(e, item.route)}
                className={`inline-flex min-h-[36px] items-center rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'border-[#0F3D3E] dark:border-[#5EEAD4] bg-[#0F3D3E] dark:bg-[#5EEAD4]/15 text-white dark:text-[#5EEAD4]'
                    : 'border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] text-gray-700 dark:text-[#FAF9F6]/80 hover:border-[#0F3D3E]/40 hover:text-[#0F3D3E] dark:hover:text-white'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </article>
    </main>
  );
};
