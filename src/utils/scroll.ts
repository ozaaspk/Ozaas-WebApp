export function scrollToSectionSafely(sectionId: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const el = document.getElementById(sectionId);
  if (!el) return;

  const headerOffset = window.innerWidth < 768 ? 88 : 76;
  const targetTop =
    el.getBoundingClientRect().top + window.scrollY - headerOffset;
  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior: 'smooth',
  });
}

export function scrollToTopSafely() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.scrollY > 0 || document.documentElement.scrollTop > 0) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

