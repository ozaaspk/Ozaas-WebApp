export function scrollToSectionSafely(sectionId: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const el = document.getElementById(sectionId);
  if (!el) return;

  const scrollContainer =
    document.querySelector<HTMLElement>('[data-ozaas-scroll]');
  if (scrollContainer && window.innerWidth < 768) {
    const containerRect = scrollContainer.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const targetTop =
      scrollContainer.scrollTop + (elRect.top - containerRect.top) - 8;
    scrollContainer.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth',
    });
    return;
  }

  const headerOffset = 76;
  const targetTop =
    el.getBoundingClientRect().top + window.scrollY - headerOffset;
  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior: 'smooth',
  });
}

export function scrollToTopSafely() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const scrollContainer =
    document.querySelector<HTMLElement>('[data-ozaas-scroll]');
  if (scrollContainer && window.innerWidth < 768) {
    scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
