import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

/** True while the page is being scrolled down; the floating tab bar shrinks to give the content room. */
export function useCompactOnScroll(): boolean {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.min(Math.max(window.scrollY, 0), max); // ignore iOS rubber-banding
      if (y < 48) { setCompact(false); last = y; return; }
      if (Math.abs(y - last) < 8) return;
      setCompact(y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return compact;
}

/** Measures the selected child so one highlight can slide between options of any width. */
export function useSlidingThumb<T extends HTMLElement>(value: unknown) {
  const ref = useRef<T>(null);
  const [style, setStyle] = useState<CSSProperties>({ opacity: 0 });
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => {
      const on = box.querySelector<HTMLElement>('[data-on="true"]');
      setStyle(on ? { width: on.offsetWidth, transform: `translateX(${on.offsetLeft}px)` } : { opacity: 0 });
    };
    measure();
    // switching language mirrors the row without resizing it
    const mo = new MutationObserver(measure);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    if (typeof ResizeObserver === 'undefined') return () => mo.disconnect();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    for (const c of box.children) ro.observe(c);
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [value]);
  return { ref, style };
}
