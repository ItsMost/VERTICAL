import { useEffect, useId, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';

export interface MenuItem { key: string; label: ReactNode; icon?: ReactNode; selected?: boolean; onSelect: () => void }
export interface MenuSection { title?: string; items: MenuItem[] }

/** Floating glass menu (iOS pull-down style). Sections with `selected` items act as radio groups. */
export default function Menu({ label, trigger, sections, triggerClassName = '', className = '' }: { label: string; trigger: ReactNode; sections: MenuSection[]; triggerClassName?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  const close = (refocus = true) => { setOpen(false); if (refocus) button.current?.focus(); };
  const items = () => [...(root.current?.querySelectorAll<HTMLButtonElement>('[data-menu-item]') ?? [])];

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    const list = [...(root.current?.querySelectorAll<HTMLButtonElement>('[data-menu-item]') ?? [])];
    (list.find(b => b.getAttribute('aria-checked') === 'true') ?? list[0])?.focus({ preventScroll: true });
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') { setOpen(false); return; }
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    const next = { ArrowDown: (i + 1) % list.length, ArrowUp: (i - 1 + list.length) % list.length, Home: 0, End: list.length - 1 }[e.key];
    if (next !== undefined) { e.preventDefault(); list[next]?.focus(); }
  };

  return (
    <div ref={root} className={`relative ${open ? 'z-40' : ''} ${className}`} onKeyDown={onKeyDown}>
      <button ref={button} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(o => !o)} className={triggerClassName}>
        {trigger}
      </button>
      {open && (
        <div id={id} role="menu" aria-label={label} className="glass glass-menu">
          {sections.map((s, si) => (
            <div key={si} role="group" aria-label={s.title} className="glass-menu-section">
              {s.title && <p className="px-3 pt-1.5 pb-1 text-xs font-medium text-muted">{s.title}</p>}
              {s.items.map(it => (
                <button
                  key={it.key}
                  type="button"
                  data-menu-item
                  tabIndex={-1}
                  role={it.selected === undefined ? 'menuitem' : 'menuitemradio'}
                  aria-checked={it.selected}
                  onClick={() => { close(); it.onSelect(); }}
                  className="glass-menu-item"
                >
                  {it.icon && <span className="text-muted">{it.icon}</span>}
                  <span className="flex-1 min-w-0 truncate">{it.label}</span>
                  {it.selected && <Check size={18} className="text-accent shrink-0" aria-hidden />}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
