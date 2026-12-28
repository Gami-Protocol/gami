/**
 * CardSwap — an automated, depth-stacked card carousel (GSAP-driven).
 *
 * Adapted from an external showcase component. The original styled `Card`
 * with shadcn/ui tokens (`bg-card`, `border-border`, `text-foreground`, …)
 * that don't exist in this project's Tailwind config — gami-web's palette
 * lives under `gami.*`/`primary` and its surfaces use the `neo-border` /
 * `shadow-brutal*` treatment (see tailwind.config.cjs, index.css). `Card`
 * below is restyled to match that instead of pulling in a second design
 * language.
 */
import React, {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  ReactElement,
  ReactNode,
  RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import gsap from 'gsap';

export interface CardSwapProps {
  width?: number | string;
  height?: number | string;
  cardDistance?: number;
  verticalDistance?: number;
  delay?: number;
  pauseOnHover?: boolean;
  onCardClick?: (idx: number) => void;
  skewAmount?: number;
  easing?: 'linear' | 'elastic';
  /** Accessible name for each card, used by the selector buttons. */
  labels: readonly string[];
  children: ReactNode;
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  customClass?: string;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(({ customClass, ...rest }, ref) => (
  <div
    ref={ref}
    {...rest}
    className={`neo-border absolute left-1/2 top-1/2 overflow-hidden bg-surface [backface-visibility:hidden] [transform-style:preserve-3d] [will-change:transform] ${customClass ?? ''} ${rest.className ?? ''}`.trim()}
  />
));

Card.displayName = 'Card';

type CardRef = RefObject<HTMLDivElement | null>;

interface Slot {
  x: number;
  y: number;
  z: number;
  zIndex: number;
}

const makeSlot = (i: number, distX: number, distY: number, total: number): Slot => ({
  x: i * distX,
  y: -i * distY,
  z: -i * distX * 1.5,
  zIndex: total - i,
});

const placeNow = (el: HTMLElement, slot: Slot, skew: number) =>
  gsap.set(el, {
    x: slot.x,
    y: slot.y,
    z: slot.z,
    xPercent: -50,
    yPercent: -50,
    skewY: skew,
    transformOrigin: 'center center',
    zIndex: slot.zIndex,
    force3D: true,
  });

export const CardSwap: React.FC<CardSwapProps> = ({
  width = 500,
  height = 400,
  cardDistance = 60,
  verticalDistance = 70,
  delay = 5000,
  pauseOnHover = false,
  onCardClick,
  skewAmount = 6,
  easing = 'elastic',
  labels,
  children,
}) => {
  const config =
    easing === 'elastic'
      ? {
          ease: 'elastic.out(0.6,0.9)',
          durDrop: 2,
          durMove: 2,
          durReturn: 2,
          promoteOverlap: 0.9,
          returnDelay: 0.05,
        }
      : {
          ease: 'power1.inOut',
          durDrop: 0.8,
          durMove: 0.8,
          durReturn: 0.8,
          promoteOverlap: 0.45,
          returnDelay: 0.2,
        };

  const childArr = useMemo(() => Children.toArray(children) as ReactElement<CardProps>[], [children]);
  const refs = useMemo<CardRef[]>(
    () => childArr.map(() => React.createRef<HTMLDivElement>()),
    [childArr.length],
  );
  const order = useRef<number[]>(Array.from({ length: childArr.length }, (_, i) => i));
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const intervalRef = useRef<number>(0);
  const container = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const selectRef = useRef<(idx: number) => void>(() => undefined);

  useEffect(() => {
    const total = refs.length;
    if (order.current.length !== total) {
      order.current = Array.from({ length: total }, (_, i) => i);
    }

    const placeAll = () => {
      order.current.forEach((idx, slot) => {
        const el = refs[idx].current;
        if (el) placeNow(el, makeSlot(slot, cardDistance, verticalDistance, total), skewAmount);
      });
      setActive(order.current[0] ?? 0);
    };
    placeAll();

    selectRef.current = (idx) => {
      tlRef.current?.kill();
      tlRef.current = null;
      const at = order.current.indexOf(idx);
      order.current = [...order.current.slice(at), ...order.current.slice(0, at)];
      placeAll();
    };

    const swap = () => {
      if (order.current.length < 2) return;
      const [front, ...rest] = order.current;
      const elFront = refs[front].current;
      if (!elFront) return;

      const tl = gsap.timeline();
      tlRef.current = tl;
      order.current = [...rest, front];
      setActive(rest[0]);

      tl.to(elFront, {
        y: '+=500',
        duration: config.durDrop,
        ease: config.ease,
      });

      tl.addLabel('promote', `-=${config.durDrop * config.promoteOverlap}`);
      rest.forEach((idx, i) => {
        const el = refs[idx].current;
        if (!el) return;
        const slot = makeSlot(i, cardDistance, verticalDistance, refs.length);
        tl.set(el, { zIndex: slot.zIndex }, 'promote');
        tl.to(
          el,
          {
            x: slot.x,
            y: slot.y,
            z: slot.z,
            duration: config.durMove,
            ease: config.ease,
          },
          `promote+=${i * 0.15}`,
        );
      });

      const backSlot = makeSlot(refs.length - 1, cardDistance, verticalDistance, refs.length);
      tl.addLabel('return', `promote+=${config.durMove * config.returnDelay}`);
      tl.call(
        () => {
          gsap.set(elFront, { zIndex: backSlot.zIndex });
        },
        undefined,
        'return',
      );

      tl.to(
        elFront,
        {
          x: backSlot.x,
          y: backSlot.y,
          z: backSlot.z,
          duration: config.durReturn,
          ease: config.ease,
        },
        'return',
      );

    };

    const node = container.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hovered = false;
    let focused = false;

    const sync = () => {
      clearInterval(intervalRef.current);
      if (reducedMotion) return;
      if (hovered || focused) {
        tlRef.current?.pause();
      } else {
        tlRef.current?.play();
        intervalRef.current = window.setInterval(swap, delay);
      }
    };
    const onEnter = () => {
      hovered = pauseOnHover;
      sync();
    };
    const onLeave = () => {
      hovered = false;
      sync();
    };
    const onFocusIn = () => {
      focused = true;
      sync();
    };
    const onFocusOut = (event: FocusEvent) => {
      focused = Boolean(node?.contains(event.relatedTarget as Node | null));
      sync();
    };

    node?.addEventListener('mouseenter', onEnter);
    node?.addEventListener('mouseleave', onLeave);
    node?.addEventListener('focusin', onFocusIn);
    node?.addEventListener('focusout', onFocusOut);
    sync();

    return () => {
      node?.removeEventListener('mouseenter', onEnter);
      node?.removeEventListener('mouseleave', onLeave);
      node?.removeEventListener('focusin', onFocusIn);
      node?.removeEventListener('focusout', onFocusOut);
      clearInterval(intervalRef.current);
      tlRef.current?.kill();
      tlRef.current = null;
    };
  }, [cardDistance, verticalDistance, delay, pauseOnHover, skewAmount, easing, refs]);

  const rendered = childArr.map((child, i) =>
    isValidElement<CardProps>(child)
      ? cloneElement(child, {
          key: i,
          ref: refs[i],
          inert: i !== active,
          style: { width, height, ...(child.props.style ?? {}) },
          onClick: (e: React.MouseEvent<HTMLDivElement>) => {
            child.props.onClick?.(e);
            onCardClick?.(i);
          },
        } as CardProps & React.RefAttributes<HTMLDivElement>)
      : child,
  );

  return (
    <div ref={container}>
      <div
        className="relative transform-gpu [perspective:1200px]"
        style={{ width, height }}
      >
        <div className="absolute inset-0 [transform-style:preserve-3d]">{rendered}</div>
      </div>
      <div className="relative z-10 mt-6 flex justify-center">
        {childArr.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Show ${labels[i]}`}
            aria-pressed={i === active}
            onClick={() => selectRef.current(i)}
            className="group flex h-11 w-11 items-center justify-center"
          >
            <span
              className={`h-3 w-3 border-2 border-white ${
                i === active ? 'bg-gami-accent' : 'bg-transparent group-hover:bg-white/40'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

export default CardSwap;
