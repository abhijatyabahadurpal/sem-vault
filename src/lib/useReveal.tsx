import { useEffect, useRef, useState } from 'react';

/**
 * Reveal an element when it scrolls into view.
 * Returns a ref to attach and a boolean for whether it's visible.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(options?: IntersectionObserverInit) {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px', ...options },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [options]);

  return { ref, visible } as const;
}

/**
 * Reveal wrapper component — applies the `.reveal` + `.is-visible` classes.
 */
export function Reveal({
  children,
  className = '',
  as: Tag = 'div',
  stagger = false,
}: {
  children: React.ReactNode;
  className?: string;
  as?: React.ElementType;
  stagger?: boolean;
}) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  const base = stagger ? 'stagger' : 'reveal';
  return (
    <Tag ref={ref} className={`${base} ${visible ? 'is-visible' : ''} ${className}`}>
      {children}
    </Tag>
  );
}
