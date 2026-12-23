import React from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';
import { BrandLogo } from './BrandLogo';
import { WhatsAppIcon } from './WhatsAppIcon';
import { OZAAS_WHATSAPP_DISPLAY } from '../data/initialCatalog';
import { AppRoute } from '../types/store';
import { buildWhatsAppUrl } from '../utils/formatters';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="border-t border-gray-200/90 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#082425] dark:bg-gradient-to-br dark:from-[#0F3D3E] dark:via-[#145051] dark:to-[#082425] text-[#112425] dark:text-[#FAF9F6] pb-8 md:pb-10 transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4 space-y-4">
            <BrandLogo variant="full" />
            <p className="max-w-sm text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80">
              Official OZAAS Thermex™ storefront offering insulated vacuum flasks,
              water coolers, casserole hotpots, and matching wedding &amp; family
              giftsets — shipping across Pakistan &amp; worldwide.
            </p>
            <a
              href={buildWhatsAppUrl(
                'Assalam-o-Alaikum OZAAS! I have a question about Thermex products.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-whatsapp-cta px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
              Store &amp; Dispatch Hub
            </h3>
            <ul className="space-y-2.5 text-sm text-gray-700 dark:text-[#FAF9F6]/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#0F3D3E] dark:text-[#F59E0B]" />
                <span>Sector 7D/1 North Karachi, Pakistan</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#0F3D3E] dark:text-[#F59E0B]" />
                <a
                  href="tel:+923376188887"
                  className="font-mono-num hover:text-[#0F3D3E] dark:hover:text-white hover:underline"
                >
                  {OZAAS_WHATSAPP_DISPLAY}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#0F3D3E] dark:text-[#F59E0B]" />
                <a
                  href="mailto:info@ozaaspk.com"
                  className="hover:text-[#0F3D3E] dark:hover:text-white hover:underline"
                >
                  info@ozaaspk.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[#0F3D3E] dark:text-[#F59E0B]" />
                <span>
                  Timings: <AnimatedNumber value={9} useGrouping={false} durationMs={1500} />:00 AM –{' '}
                  <AnimatedNumber value={5} useGrouping={false} durationMs={1500} />:00 PM
                </span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm text-gray-700 dark:text-[#FAF9F6]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('store', 'catalog')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  All Thermex Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('store', 'collections')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  Thermex Departments
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  Track Your Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('shipping')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  Shipping &amp; Returns
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
              Information &amp; Policies
            </h3>
            <ul className="space-y-2 text-sm text-gray-700 dark:text-[#FAF9F6]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('disclaimer')}
                  className="hover:text-[#0F3D3E] dark:hover:text-white transition text-left"
                >
                  Disclaimer
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-gray-200 dark:border-white/15 pt-6 text-xs text-gray-500 dark:text-[#FAF9F6]/65 sm:flex-row sm:items-center">
          <p>
            © <AnimatedNumber value={new Date().getFullYear()} useGrouping={false} durationMs={1800} />{' '}
            OZAAS (ozaaspk.com) · Ideas Life. All rights reserved.
          </p>
          <p>
            Pakistan &amp; Worldwide Delivery · All-Pakistan COD ·{' '}
            <AnimatedNumber value={100} suffix="%" durationMs={1650} /> Original Products
          </p>
        </div>
      </div>
    </footer>
  );
};
