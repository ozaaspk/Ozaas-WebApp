import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { OZAAS_WHATSAPP_DISPLAY } from '../data/initialCatalog';
import { AppRoute } from '../types/store';
import { buildWhatsAppUrl } from '../utils/formatters';

interface PolicyPagesViewProps {
  route: Exclude<AppRoute, 'store' | 'admin'>;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

const COUNTRY_CODES = [
  { id: 'PK', dial: '+92', label: '+92 (PK)' },
  { id: 'AE', dial: '+971', label: '+971 (UAE)' },
  { id: 'SA', dial: '+966', label: '+966 (KSA)' },
  { id: 'GB', dial: '+44', label: '+44 (UK)' },
  { id: 'US', dial: '+1', label: '+1 (US)' },
  { id: 'CA', dial: '+1', label: '+1 (CA)' },
  { id: 'QA', dial: '+974', label: '+974 (QA)' },
  { id: 'KW', dial: '+965', label: '+965 (KW)' },
  { id: 'OM', dial: '+968', label: '+968 (OM)' },
  { id: 'BH', dial: '+973', label: '+973 (BH)' },
  { id: 'AU', dial: '+61', label: '+61 (AU)' },
  { id: 'MY', dial: '+60', label: '+60 (MY)' },
  { id: 'TR', dial: '+90', label: '+90 (TR)' },
  { id: 'DE', dial: '+49', label: '+49 (DE)' },
];

export const PolicyPagesView: React.FC<PolicyPagesViewProps> = ({
  route,
  onNavigate,
}) => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactCountryId, setContactCountryId] = useState('PK');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !contactName.trim() ||
      !contactEmail.trim() ||
      !contactPhone.trim() ||
      !contactMessage.trim()
    ) {
      return;
    }
    setContactSent(true);
    setContactName('');
    setContactEmail('');
    setContactCountryId('PK');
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
                About OZAAS Kitchenware
              </h1>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80 max-w-3xl">
                Headquartered in Karachi, Pakistan, OZAAS (ozaaspk.com)
                specializes in dependable, everyday kitchenware crafted for
                modern homes — combining insulated thermal performance, seasoned
                hardwood utility, and heirloom-grade stainless steel cutlery
                delivered across Pakistan and worldwide.
              </p>
            </header>

            <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-gray-200/80 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] p-5">
                <ShieldCheck className="h-5 w-5 text-[#0F3D3E] dark:text-[#5EEAD4]" />
                <h2 className="mt-3 font-display text-lg font-bold">
                  100% Original Products
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/75">
                  Every vacuum thermos flask, wooden cooking spoon, and cutlery
                  set is physically inspected at our North Karachi dispatch
                  facility before packing to verify finish, weight, and seal
                  integrity.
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
                Our Signature Collections
              </h2>
              <p>
                <strong>Vacuum Thermal Flasks:</strong> Double-walled insulated
                1.0L thermal jugs engineered with borosilicate glass refills to
                keep chai, kahwa, and hot beverages piping hot for up to 24 hours.
              </p>
              <p>
                <strong>Natural Wooden Kitchenware:</strong> Smoothly sanded,
                splinter-free shisham and seasoned hardwood spatulas, palta,
                daal ghota, and belna rolling pins designed to protect non-stick,
                granite, and ceramic cookware surfaces.
              </p>
              <p>
                <strong>Stainless Steel Cutlery &amp; Tools:</strong> Heavy-gauge
                18/10 mirror-finish table spoons, forks, rice spoons, teaspoons,
                tawa pans, and gift-ready ceramic mugs.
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
                          Monday – Saturday, 9:00 AM – 5:00 PM PKT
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
                    <MessageCircle className="h-4 w-4" />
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
                      responds to all inquiries within 1 business day.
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
                        <div className="flex items-stretch gap-2">
                          <select
                            id="contact-country-code"
                            aria-label="Country calling code"
                            value={contactCountryId}
                            onChange={(e) => setContactCountryId(e.target.value)}
                            className="font-mono-num min-h-[44px] w-[108px] shrink-0 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-2.5 text-xs font-medium focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                          >
                            {COUNTRY_CODES.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                          <input
                            id="contact-phone"
                            type="tel"
                            inputMode="numeric"
                            pattern="[0-9\s\-]*"
                            autoComplete="tel-national"
                            required
                            minLength={7}
                            value={contactPhone}
                            onChange={(e) =>
                              setContactPhone(
                                e.target.value.replace(/[^\d\s-]/g, '')
                              )
                            }
                            placeholder="300-920 8081"
                            className="font-mono-num min-h-[44px] min-w-0 flex-1 rounded-xl border border-gray-200 dark:border-white/15 bg-[#FAF9F6] dark:bg-[#071A1B] px-3.5 text-sm focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none"
                          />
                        </div>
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
                Legal &amp; Data Protection
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Privacy Policy
              </h1>
              <p className="mt-2 text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                Last updated: December 2026 · Applicable to ozaaspk.com (OZAAS)
              </p>
            </header>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                1. Information We Collect
              </h2>
              <p>
                When you browse OZAAS or place an order, we collect only the
                details needed to fulfill and deliver your kitchenware parcel
                accurately: your full name, mobile/WhatsApp contact number,
                selected city, country, or pinned map coordinates, and street
                delivery address. We also use standard browser storage
                (localStorage) to preserve your shopping bag, preferred
                dark/light theme, and delivery location selection between
                visits.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                2. Google AdSense, Cookies &amp; Third-Party Advertising
              </h2>
              <p>
                OZAAS may display advertisements served by Google AdSense and
                certified third-party ad vendors. Third-party vendors, including
                Google, use cookies to serve ads based on a visitor&apos;s prior
                visits to our website or other websites on the Internet.
              </p>
              <p>
                Google&apos;s use of advertising cookies enables it and its
                partners to serve relevant advertisements to users based on their
                visit to this site and/or other sites on the Internet. You may
                opt out of personalized advertising at any time by visiting{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0F3D3E] dark:text-[#5EEAD4] underline"
                >
                  Google Ads Settings
                </a>{' '}
                or opt out of a third-party vendor&apos;s use of cookies for
                personalized advertising via{' '}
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
                3. Location Data &amp; Google Maps Services
              </h2>
              <p>
                If you grant browser location permission or drop a pin on our
                map selector, coordinates are used strictly to identify your
                delivery city or region and compute accurate shipping charges.
                Interactive maps, geocoding, and route calculations are powered by
                Google Maps Platform and are subject to Google&apos;s Privacy
                Policy.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                4. Data Sharing &amp; Security
              </h2>
              <p>
                We never sell, rent, or trade your personal contact information or
                addresses to third-party marketers. Order details are shared only
                with our dispatch riders or partner domestic &amp; international
                courier services as necessary to complete your delivery.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                5. Children&apos;s Information &amp; Contact
              </h2>
              <p>
                OZAAS does not knowingly collect personal information from
                children under the age of 13. If you have questions regarding your
                data, cookie preferences, or this Privacy Policy, please email us
                at{' '}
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

        {route === 'terms' && (
          <div className="space-y-6 text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-[#FAF9F6]/85">
            <header className="border-b border-gray-100 dark:border-white/10 pb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E05A36] dark:text-[#F59E0B]">
                Store Agreement
              </p>
              <h1 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#112425] dark:text-[#FAF9F6]">
                Terms &amp; Conditions
              </h1>
              <p className="mt-2 text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                Effective: December 2026 · OZAAS (ozaaspk.com)
              </p>
            </header>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                1. Acceptance of Terms
              </h2>
              <p>
                By accessing and placing orders through OZAAS (ozaaspk.com), you
                agree to be bound by these Terms &amp; Conditions and all
                applicable laws of Pakistan. If you do not agree with any part of
                these terms, please refrain from using the website.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                2. Product Listings, Stock &amp; Pricing
              </h2>
              <p>
                All prices on OZAAS are listed in Pakistani Rupees (PKR). While
                we make every effort to keep product specifications, photographs,
                and availability accurate, minor color variations may occur due
                to screen calibration or natural hardwood grain differences. We
                reserve the right to update product prices or mark items Out of
                Stock prior to order confirmation.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                3. Nationwide COD &amp; Worldwide Orders
              </h2>
              <p>
                We ship across all cities in Pakistan (via Cash on Delivery) as
                well as international destinations worldwide from our Sector 7D/1
                North Karachi dispatch hub. Customers must provide an active
                mobile/WhatsApp number and clear street address so delivery can be
                verified and completed smoothly.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                4. Intellectual Property
              </h2>
              <p>
                All OZAAS branding, logos, product descriptions, photography, and
                website design assets remain the intellectual property of OZAAS
                Ideas Life and may not be reproduced commercially without written
                consent.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                5. Changes &amp; Contact
              </h2>
              <p>
                We may update these terms periodically to reflect operational
                improvements. Questions may be directed to{' '}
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
                OZAAS · ozaaspk.com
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
                1. All-Pakistan COD &amp; Worldwide Shipping Coverage
              </h2>
              <p>
                All orders are dispatched daily from our Sector 7D/1 North
                Karachi fulfillment center. We offer same/next-day express rider
                delivery locally, 2–5 business day Cash on Delivery (COD) across
                every city in Pakistan (Lahore, Islamabad, Rawalpindi,
                Faisalabad, Multan, Peshawar, Quetta &amp; nationwide), and
                tracked international air parcel shipping (5–10 business days)
                worldwide.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                2. Open-Parcel Inspection &amp; 7-Day Replacement
              </h2>
              <p>
                We inspect every vacuum flask glass refill, wooden utensil, and
                cutlery box prior to dispatch. If an item arrives damaged,
                cracked, or incorrect, notify us within 48 hours of delivery via
                WhatsApp ({OZAAS_WHATSAPP_DISPLAY}) or email (info@ozaaspk.com)
                with a photo of the item and order ID for a prompt replacement or
                exchange within 7 days.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#112425] dark:text-[#FAF9F6]">
                3. Return Eligibility
              </h2>
              <p>
                Returned items must be unused, unwashed, and in their original
                packaging. Used kitchenware or thermal flasks damaged after
                delivery due to dropping cannot be covered under replacement.
              </p>
            </section>
          </div>
        )}
      </article>
    </main>
  );
};
