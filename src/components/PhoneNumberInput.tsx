import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface DialCountry {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
}

const FALLBACK_COUNTRIES: DialCountry[] = [
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰', dialCode: '+92' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', dialCode: '+971' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', dialCode: '+966' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', dialCode: '+44' },
  { code: 'US', name: 'United States', flag: '🇺🇸', dialCode: '+1' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', dialCode: '+1' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦', dialCode: '+974' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼', dialCode: '+965' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲', dialCode: '+968' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭', dialCode: '+973' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', dialCode: '+61' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', dialCode: '+49' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷', dialCode: '+90' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾', dialCode: '+60' },
];

let cachedCountries: DialCountry[] | null = null;
let inflightCountriesPromise: Promise<DialCountry[]> | null = null;

function normalizeDialCode(raw?: string): string {
  if (!raw) return '';
  const firstSegment = raw.split(/and|,/i)[0] || '';
  const digits = firstSegment.replace(/[^\d]/g, '');
  return digits ? `+${digits}` : '';
}

function isoToFlagEmoji(isoCode: string): string {
  const clean = isoCode.trim().toUpperCase();
  if (clean.length !== 2) return '🌐';
  return String.fromCodePoint(
    ...clean.split('').map((ch) => 127397 + ch.charCodeAt(0))
  );
}

async function fetchAllDialCountries(): Promise<DialCountry[]> {
  if (cachedCountries) return cachedCountries;
  if (inflightCountriesPromise) return inflightCountriesPromise;

  inflightCountriesPromise = (async () => {
    try {
      const resp = await fetch('/api/locations/countries');
      if (!resp.ok) throw new Error('Failed to load countries');
      const data = (await resp.json()) as {
        countries?: Array<{
          code: string;
          name: string;
          flag?: string;
          phonecode?: string;
        }>;
      };
      const rawList = Array.isArray(data.countries) ? data.countries : [];
      const mapped = rawList
        .map((c): DialCountry | null => {
          const code = (c.code || '').trim().toUpperCase();
          const dialCode = normalizeDialCode(c.phonecode);
          if (!code || !dialCode) return null;
          return {
            code,
            name: c.name,
            flag: c.flag || isoToFlagEmoji(code),
            dialCode,
          };
        })
        .filter((item): item is DialCountry => Boolean(item));

      if (mapped.length > 0) {
        cachedCountries = mapped;
        return mapped;
      }
    } catch {
      // Keep fallback countries if offline
    }
    return FALLBACK_COUNTRIES;
  })();

  try {
    return await inflightCountriesPromise;
  } finally {
    inflightCountriesPromise = null;
  }
}

const CountryFlag: React.FC<{
  code: string;
  flag: string;
  eager?: boolean;
}> = ({ code, flag, eager = false }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const lower = code.trim().toLowerCase();

  if (imgFailed || lower.length !== 2) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-3.5 w-5 shrink-0 items-center justify-center text-sm leading-none"
      >
        {flag || '🌐'}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${lower}.png`}
      alt={`${code} flag`}
      width={20}
      height={14}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover border border-black/15 dark:border-white/20"
    />
  );
};

function parseInitialPhone(
  rawValue: string,
  countries: DialCountry[],
  preferredCountryCode = 'PK'
): { country: DialCountry; digits: string } {
  const defaultCountry =
    countries.find((c) => c.code === preferredCountryCode.toUpperCase()) ||
    countries[0] ||
    FALLBACK_COUNTRIES[0];

  const trimmed = (rawValue || '').trim();
  if (!trimmed) {
    return { country: defaultCountry, digits: '' };
  }

  if (trimmed.startsWith('+')) {
    const cleanPlus = '+' + trimmed.slice(1).replace(/[^\d]/g, '');
    // Longest matching dialCode wins (+971 before +9, +1684 before +1)
    const sorted = [...countries].sort(
      (a, b) => b.dialCode.length - a.dialCode.length
    );
    for (const candidate of sorted) {
      if (cleanPlus.startsWith(candidate.dialCode)) {
        const rest = cleanPlus.slice(candidate.dialCode.length);
        // Prefer PK when matching +92, US/CA prefer preferredCountryCode on +1
        if (candidate.dialCode === '+1' && preferredCountryCode === 'CA') {
          const ca = countries.find((c) => c.code === 'CA');
          if (ca) return { country: ca, digits: rest };
        }
        return { country: candidate, digits: rest };
      }
    }
    return { country: defaultCountry, digits: cleanPlus.replace(/\D/g, '') };
  }

  return { country: defaultCountry, digits: trimmed.replace(/\D/g, '') };
}

interface PhoneNumberInputProps {
  id: string;
  value: string;
  onChange: (fullValue: string) => void;
  preferredCountryCode?: string;
  required?: boolean;
  minLength?: number;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  buttonClassName?: string;
  ariaLabel?: string;
}

export const PhoneNumberInput: React.FC<PhoneNumberInputProps> = ({
  id,
  value,
  onChange,
  preferredCountryCode = 'PK',
  required = false,
  minLength,
  placeholder,
  className = '',
  inputClassName = '',
  buttonClassName = '',
  ariaLabel = 'Mobile / WhatsApp Number',
}) => {
  const [countries, setCountries] = useState<DialCountry[]>(
    () => cachedCountries || FALLBACK_COUNTRIES
  );
  const [selectedCode, setSelectedCode] = useState<string>(() =>
    parseInitialPhone(value, cachedCountries || FALLBACK_COUNTRIES, preferredCountryCode).country.code
  );
  const [localDigits, setLocalDigits] = useState<string>(() =>
    parseInitialPhone(value, cachedCountries || FALLBACK_COUNTRIES, preferredCountryCode).digits
  );
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isMobileView, setIsMobileView] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  });

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [dropdownStyle, setDropdownStyle] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ top: 0, left: 0, width: 300, maxHeight: 280 });

  // Load full 250-country directory once
  useEffect(() => {
    let active = true;
    void fetchAllDialCountries().then((list) => {
      if (!active) return;
      setCountries(list);
      if (value.trim().startsWith('+')) {
        const parsed = parseInitialPhone(value, list, preferredCountryCode);
        setSelectedCode(parsed.country.code);
        setLocalDigits(parsed.digits);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Track mobile viewport / coarse pointer so ONLY mobile opens numeric numpad
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const update = () => setIsMobileView(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Sync external value changes (e.g. profile auto-fill or form reset)
  useEffect(() => {
    const selectedCountry =
      countries.find((c) => c.code === selectedCode) || countries[0];
    const currentCombined = localDigits
      ? `${selectedCountry.dialCode} ${localDigits}`
      : '';
    if (value === currentCombined) return;

    if (!value.trim()) {
      setLocalDigits('');
      return;
    }

    const parsed = parseInitialPhone(value, countries, preferredCountryCode);
    setSelectedCode(parsed.country.code);
    setLocalDigits(parsed.digits);
  }, [value, countries, preferredCountryCode]);

  // Sync country when user updates location before typing a phone number
  useEffect(() => {
    if (value.trim() || localDigits) return;
    const matched = countries.find(
      (c) => c.code === preferredCountryCode.toUpperCase()
    );
    if (matched) {
      setSelectedCode(matched.code);
    }
  }, [preferredCountryCode, countries, value, localDigits]);

  const activeCountry = useMemo(
    () =>
      countries.find((c) => c.code === selectedCode) ||
      countries[0] ||
      FALLBACK_COUNTRIES[0],
    [countries, selectedCode]
  );

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return countries;
    const normalizedDialQuery = q.replace(/[^\d+]/g, '');
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.toLowerCase().includes(q) ||
        (normalizedDialQuery && c.dialCode.includes(normalizedDialQuery))
    );
  }, [countries, query]);

  const computeDropdownPosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn || typeof window === 'undefined') return;
    const rect = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(330, vw - 24);
    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < 230 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(
      300,
      Math.max(180, openUpward ? spaceAbove - 8 : spaceBelow - 8)
    );
    const top = openUpward
      ? Math.max(12, rect.top - maxHeight - 6)
      : rect.bottom + 6;
    const left = Math.max(12, Math.min(rect.left, vw - width - 12));

    setDropdownStyle({ top, left, width, maxHeight });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    computeDropdownPosition();
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    }, 30);

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (
        dropdownRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    const handleReposition = () => computeDropdownPosition();

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleEsc);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleEsc);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, computeDropdownPosition]);

  const handleSelectCountry = (country: DialCountry) => {
    setSelectedCode(country.code);
    setIsOpen(false);
    setQuery('');
    if (localDigits) {
      onChange(`${country.dialCode} ${localDigits}`);
    }
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 15);
    setLocalDigits(digitsOnly);
    onChange(digitsOnly ? `${activeCountry.dialCode} ${digitsOnly}` : '');
  };

  const defaultPlaceholder =
    activeCountry.code === 'PK' ? '300 9208081' : 'Phone number';

  return (
    <div className={`relative flex items-stretch gap-2 ${className}`}>
      {/* Small Country Code Field with Flag */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`Select country code (current: ${activeCountry.name} ${activeCountry.dialCode})`}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={`min-h-[44px] shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-2.5 sm:px-3 text-xs sm:text-sm font-semibold text-[#112425] dark:text-[#FAF9F6] transition hover:border-[#0F3D3E]/45 focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none ${buttonClassName}`}
      >
        <CountryFlag
          code={activeCountry.code}
          flag={activeCountry.flag}
          eager
        />
        <span className="font-mono-num whitespace-nowrap">
          {activeCountry.dialCode}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 opacity-60 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Phone Number Input (Pure Mobile Numpad ONLY on Mobile View) */}
      <input
        id={id}
        type={isMobileView ? 'tel' : 'text'}
        inputMode={isMobileView ? 'numeric' : undefined}
        pattern={isMobileView ? '[0-9]*' : undefined}
        autoComplete="tel-national"
        required={required}
        minLength={minLength}
        maxLength={15}
        aria-label={ariaLabel}
        value={localDigits}
        onChange={handleNumberChange}
        placeholder={placeholder || defaultPlaceholder}
        className={`font-mono-num min-h-[44px] min-w-0 flex-1 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3.5 text-sm text-[#112425] dark:text-[#FAF9F6] focus:border-[#0F3D3E] dark:focus:border-[#F59E0B] focus:outline-none ${inputClassName}`}
      />

      {/* Portal Searchable All-Countries Dropdown */}
      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dropdownRef}
            role="listbox"
            aria-label="Choose country calling code"
            style={{
              position: 'fixed',
              top: dropdownStyle.top,
              left: dropdownStyle.left,
              width: dropdownStyle.width,
              maxHeight: dropdownStyle.maxHeight,
              zIndex: 90,
            }}
            className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-gray-100 dark:border-white/10 px-3 py-2 bg-[#FAF9F6] dark:bg-[#071A1B]">
              <Search className="h-3.5 w-3.5 shrink-0 text-gray-400 dark:text-[#FAF9F6]/50" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country or +code..."
                aria-label="Search countries by name or code"
                className="min-w-0 flex-1 bg-transparent text-xs text-[#112425] dark:text-[#FAF9F6] placeholder:text-gray-400 dark:placeholder:text-[#FAF9F6]/45 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear country search"
                  className="rounded-md p-0.5 text-gray-400 hover:text-gray-700 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-1">
              {filteredCountries.length === 0 ? (
                <p className="px-3 py-4 text-center text-xs text-gray-500 dark:text-[#FAF9F6]/60">
                  No matching countries found
                </p>
              ) : (
                filteredCountries.map((country) => {
                  const selected = country.code === activeCountry.code;
                  return (
                    <button
                      key={`${country.code}-${country.dialCode}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => handleSelectCountry(country)}
                      className={`flex w-full items-center justify-between gap-2.5 px-3 py-2 text-left text-xs transition-colors ${
                        selected
                          ? 'bg-[#0F3D3E]/10 dark:bg-[#5EEAD4]/15 font-semibold text-[#0F3D3E] dark:text-[#5EEAD4]'
                          : 'text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-100/80 dark:hover:bg-white/10'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <CountryFlag code={country.code} flag={country.flag} />
                        <span className="truncate">{country.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono-num text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                        <span>{country.dialCode}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[#0F3D3E] dark:text-[#5EEAD4]" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
