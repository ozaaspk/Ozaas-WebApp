import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Tier 1 Google Maps Platform quota & auth failure listeners
if (typeof window !== 'undefined') {
  (window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  };
  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(' ');
    if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
  };

  // Delegated instant tactile press class so fast mobile taps and clicks always show crisp depression feedback
  const PRESS_SELECTOR =
    'button:not(:disabled):not(.no-tactile), [role="button"]:not([aria-disabled="true"]):not(.no-tactile), summary, a.ozaas-tactile, a.rounded-xl, a.rounded-full, a.rounded-lg';

  const triggerTactilePress = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return;
    const el = target.closest(PRESS_SELECTOR) as HTMLElement | null;
    if (!el) return;
    el.classList.remove('ozaas-pressed');
    void el.offsetWidth;
    el.classList.add('ozaas-pressed');
    window.setTimeout(() => {
      el.classList.remove('ozaas-pressed');
    }, 150);
  };

  document.addEventListener('pointerdown', (e) => triggerTactilePress(e.target), {
    passive: true,
    capture: true,
  });
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        triggerTactilePress(e.target);
      }
    },
    { passive: true, capture: true }
  );
}

createRoot(document.getElementById('root')!).render(<App />);
