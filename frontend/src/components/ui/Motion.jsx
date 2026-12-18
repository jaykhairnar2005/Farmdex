import React, { useEffect, useRef, useState } from 'react';

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
}

/**
 * BlurText — React Bits inspired staggered word reveal.
 * Renders plain accessible text immediately when prefers-reduced-motion is active.
 */
export function BlurText({
  text = '',
  as: Tag = 'span',
  delay = 45,
  className = '',
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef(null);
  const [visible, setVisible] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  const words = String(text).split(' ');

  if (reduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag ref={ref} className={['inline-block', className].filter(Boolean).join(' ')} aria-label={text}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          aria-hidden="true"
          style={{
            display: 'inline-block',
            transitionProperty: 'opacity, transform, filter',
            transitionDuration: '420ms',
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            transitionDelay: `${Math.min(idx * delay, 360)}ms`,
            opacity: visible ? 1 : 0,
            filter: visible ? 'blur(0px)' : 'blur(6px)',
            transform: visible ? 'translateY(0px)' : 'translateY(6px)',
            willChange: 'opacity, transform, filter',
          }}
        >
          {word}
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </Tag>
  );
}

/**
 * AnimatedContent — React Bits inspired scroll-triggered entrance reveal.
 */
export function AnimatedContent({
  children,
  distance = 16,
  direction = 'vertical',
  delay = 0,
  threshold = 0.08,
  className = '',
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef(null);
  const [visible, setVisible] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, threshold]);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  const translateAxis =
    direction === 'horizontal'
      ? `translateX(${visible ? 0 : distance}px)`
      : `translateY(${visible ? 0 : distance}px)`;

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: translateAxis,
        transitionProperty: 'opacity, transform',
        transitionDuration: '460ms',
        transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Magnet — React Bits inspired subtle pointer magnet for primary CTAs.
 * Automatically disabled on touch devices and when prefers-reduced-motion is active.
 */
export function Magnet({
  children,
  padding = 28,
  magnetStrength = 4.5,
  disabled = false,
  className = '',
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const canHover =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const isDisabled = disabled || reduced || !canHover;

  useEffect(() => {
    if (isDisabled) {
      setPos({ x: 0, y: 0 });
      setActive(false);
      return;
    }

    const handleMove = (e) => {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.abs(cx - e.clientX);
      const dy = Math.abs(cy - e.clientY);

      if (dx < rect.width / 2 + padding && dy < rect.height / 2 + padding) {
        setActive(true);
        setPos({
          x: (e.clientX - cx) / magnetStrength,
          y: (e.clientY - cy) / magnetStrength,
        });
      } else {
        setActive(false);
        setPos({ x: 0, y: 0 });
      }
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [isDisabled, padding, magnetStrength]);

  if (isDisabled) {
    return <div className={['inline-flex', className].filter(Boolean).join(' ')}>{children}</div>;
  }

  return (
    <div ref={ref} className={['inline-flex', className].filter(Boolean).join(' ')}>
      <div
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          transition: active
            ? 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
        className="w-full"
      >
        {children}
      </div>
    </div>
  );
}
