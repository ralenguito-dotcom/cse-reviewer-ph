import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, type ReactNode } from 'react';
import { ease, rise } from '../motion';

/** Title whose words slide up out of a mask (from app-template) */
export function RevealTitle({ text, className = '' }: { text: string; className?: string }) {
  return (
    <h1 className={`summo-title ${className}`} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span className="summo-mask" key={i} aria-hidden>
          <motion.span
            style={{ display: 'inline-block' }}
            initial={{ y: '105%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.55, ease, delay: 0.04 + i * 0.055 }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/** Number that counts smoothly to its target value (from app-template) */
export function Counter({
  value,
  format = (n) => Math.round(n).toLocaleString(),
}: {
  value: number;
  format?: (n: number) => string;
}) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, format);
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.85, ease });
    return c.stop;
  }, [value, mv]);
  return <motion.span>{text}</motion.span>;
}

/** Summo Tile Card */
export function Tile({
  label,
  icon,
  children,
  foot,
  tone = '',
  className = '',
}: {
  label: string;
  icon?: ReactNode;
  children: ReactNode;
  foot?: ReactNode;
  tone?: '' | 't-green' | 't-blue' | 't-amber' | 't-rose';
  className?: string;
}) {
  return (
    <motion.div variants={rise} className={`summo-card summo-tile ${tone} ${className}`}>
      <div className="summo-tile-label">
        {icon}
        <span>{label}</span>
      </div>
      <div className="summo-tile-value">{children}</div>
      {foot && <div className="summo-tile-foot">{foot}</div>}
    </motion.div>
  );
}
