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
  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    route: AppRoute,
    sectionId?: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate(route, sectionId);
  };

  return (
    <footer className="border-t border-gray-200/90 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#082425] dark:bg-gradient-to-br dark:from-[#0F3D3E] dark:via-[#145051] dark:to-[#082425] text-[#112425] dark:text-[#FAF9F6] pb-8 md:pb-10 transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4 space-y-4">
            <BrandLogo variant="full" />
            <p className="max-w-sm text-sm leading-relaxed text-gray-600 dark:text-[#FAF9F6]/80">
              Official OZAAS Thermex™ store offering insulated vacuum flasks,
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

          <div className="grid grid-cols-2 gap-6 md:contents">
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
                Quick Links
              </h3>
              <ul className="space-y-2 text-[13px] sm:text-sm text-gray-700 dark:text-[#FAF9F6]/85">
                <li>
                  <a
                    href="/#catalog"
                    onClick={(e) => handleLinkClick(e, 'store', 'catalog')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    All Thermex Products
                  </a>
                </li>
                <li>
                  <a
                    href="/#collections"
                    onClick={(e) => handleLinkClick(e, 'store', 'collections')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Thermex Departments
                  </a>
                </li>
                <li>
                  <a
                    href="/track-order"
                    onClick={(e) => handleLinkClick(e, 'track')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Track Your Order
                  </a>
                </li>
                <li>
                  <a
                    href="/shipping-policy"
                    onClick={(e) => handleLinkClick(e, 'shipping')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Shipping &amp; Returns
                  </a>
                </li>
                <li>
                  <a
                    href="/data-deletion"
                    onClick={(e) => handleLinkClick(e, 'data-deletion')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Data &amp; Account Deletion
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#E05A36] dark:text-[#F59E0B]">
                Legal &amp; Information
              </h3>
              <ul className="space-y-2 text-[13px] sm:text-sm text-gray-700 dark:text-[#FAF9F6]/85">
                <li>
                  <a
                    href="/about"
                    onClick={(e) => handleLinkClick(e, 'about')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    About Us
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    onClick={(e) => handleLinkClick(e, 'contact')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Contact &amp; Support
                  </a>
                </li>
                <li>
                  <a
                    href="/privacy-policy"
                    onClick={(e) => handleLinkClick(e, 'privacy')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    onClick={(e) => handleLinkClick(e, 'terms')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a
                    href="/disclaimer"
                    onClick={(e) => handleLinkClick(e, 'disclaimer')}
                    className="hover:text-[#0F3D3E] dark:hover:text-white transition"
                  >
                    Disclaimer
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center text-center gap-2.5 border-t border-gray-200 dark:border-white/15 pt-6 text-xs text-gray-500 dark:text-[#FAF9F6]/65 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:text-left">
          <div className="space-y-1 sm:space-y-1">
            <p className="text-[10px] min-[370px]:text-[11px] sm:text-xs leading-relaxed whitespace-nowrap sm:whitespace-normal">
              © <AnimatedNumber value={new Date().getFullYear()} useGrouping={false} durationMs={1800} />{' '}
              OZAAS · ozaaspk.com · Ideas Life.
              <br className="sm:hidden" />
              <span className="hidden sm:inline"> </span>
              All rights reserved.
              <span className="sm:hidden"> Pakistan &amp; Worldwide Delivery</span>
            </p>
            <p className="text-[10px] min-[370px]:text-[11px] text-gray-500/90 dark:text-[#FAF9F6]/55 whitespace-nowrap sm:whitespace-normal">
              <span className="hidden sm:inline">Pakistan &amp; Worldwide Delivery · </span>
              All-Pakistan COD ·{' '}
              <AnimatedNumber value={100} suffix="%" durationMs={1650} /> Original Products
            </p>
          </div>
          <nav
            aria-label="Footer legal links"
            className="flex flex-nowrap sm:flex-wrap items-center justify-center sm:justify-end gap-x-1.5 min-[380px]:gap-x-2 sm:gap-x-3 text-[9.5px] min-[370px]:text-[10.5px] sm:text-[11px] font-medium whitespace-nowrap pt-0.5 sm:pt-0"
          >
            <a
              href="/privacy-policy"
              onClick={(e) => handleLinkClick(e, 'privacy')}
              className="hover:text-[#0F3D3E] dark:hover:text-white hover:underline transition"
            >
              Privacy Policy
            </a>
            <span aria-hidden="true" className="text-gray-300 dark:text-white/25">
              ·
            </span>
            <a
              href="/terms"
              onClick={(e) => handleLinkClick(e, 'terms')}
              className="hover:text-[#0F3D3E] dark:hover:text-white hover:underline transition"
            >
              Terms of Service
            </a>
            <span aria-hidden="true" className="text-gray-300 dark:text-white/25">
              ·
            </span>
            <a
              href="/data-deletion"
              onClick={(e) => handleLinkClick(e, 'data-deletion')}
              className="hover:text-[#0F3D3E] dark:hover:text-white hover:underline transition"
            >
              Data Deletion
            </a>
            <span aria-hidden="true" className="text-gray-300 dark:text-white/25">
              ·
            </span>
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, 'contact')}
              className="hover:text-[#0F3D3E] dark:hover:text-white hover:underline transition"
            >
              Contact
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
};
