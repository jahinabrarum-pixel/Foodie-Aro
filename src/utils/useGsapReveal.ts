import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';

/**
 * Lightweight, reduced-motion-safe GSAP entrance animations.
 * Never leaves off-screen sections stuck at opacity: 0 during rapid wheel scrolling.
 */
export function useGsapReveal(containerRef: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const heroItems = el.querySelectorAll<HTMLElement>('[data-gsap="hero"]');
      if (heroItems.length > 0) {
        gsap.fromTo(
          heroItems,
          { opacity: 0.2, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
        );
      }
    }, el);

    const targets = Array.from(
      el.querySelectorAll<HTMLElement>('[data-gsap="section"], [data-gsap="stagger-grid"]'),
    );

    if (typeof IntersectionObserver === 'undefined' || targets.length === 0) {
      return () => ctx.revert();
    }

    const animated = new WeakSet<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || animated.has(entry.target)) return;
          animated.add(entry.target);
          observer.unobserve(entry.target);

          const node = entry.target as HTMLElement;
          if (node.dataset.gsap === 'stagger-grid') {
            const cards = node.querySelectorAll<HTMLElement>('[data-gsap="card"]');
            if (cards.length > 0) {
              gsap.fromTo(
                cards,
                { y: 14, opacity: 0.85 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.38,
                  stagger: 0.045,
                  ease: 'power2.out',
                  clearProps: 'transform,opacity',
                },
              );
            }
          } else {
            gsap.fromTo(
              node,
              { y: 12, opacity: 0.9 },
              {
                y: 0,
                opacity: 1,
                duration: 0.4,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
              },
            );
          }
        });
      },
      { threshold: 0.05, rootMargin: '120px 0px' },
    );

    targets.forEach((node) => observer.observe(node));

    return () => {
      observer.disconnect();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
