// components/ui/Lift.tsx
// Movimento (framer-motion) partilhado por todo o projecto: aparece ao entrar
// no ecrã (whileInView, repete sempre que volta a entrar no ecrã) com stagger e elevação de 5px ao passar o cursor.
// Com rato, o conteúdo também se arrasta com retorno elástico (volta sempre à posição).
// Respeita prefers-reduced-motion.
// Lifts aninhados não se somam: só o mais exterior anima.

'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { motion, useDragControls, useReducedMotion } from 'framer-motion';

import { HoverFx } from './HoverFx';

const InsideLift = createContext(false);

export interface LiftProps {
  children: ReactNode;
  /** Posição na grelha — escalona a entrada. Omisso: usa a posição entre irmãos. */
  i?: number;
  className?: string;
  /** `false` desliga o arrastar do cartão (mantém a entrada e a elevação). */
  draggable?: boolean;
}

// Campos de edição e controlos que têm gesto próprio: nunca iniciam o arrasto.
const NO_DRAG =
  'input,select,textarea,[contenteditable],[role=slider],[data-no-drag]';

export function Lift({ children, i, className, draggable = true }: LiftProps) {
  const reduce = useReducedMotion();
  const hoverFx = useContext(HoverFx);
  const controls = useDragControls();
  const moved = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  const [auto, setAuto] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (i !== undefined || !el?.parentElement) return;
    const idx = Array.prototype.indexOf.call(el.parentElement.children, el);
    setAuto(Math.min(Math.max(idx, 0), 5));
  }, [i]);
  const nested = useContext(InsideLift);
  if (reduce || nested) return <div className={className}>{children}</div>;
  return (
    <InsideLift.Provider value>
      <motion.div
        ref={ref}
        className={className}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.4,
            delay: (i ?? auto) * 0.06,
            ease: 'easeOut',
          },
        }}
        viewport={{ amount: 0.15 }}
        whileHover={
          hoverFx
            ? { y: -5, transition: { duration: 0.2, delay: 0 } }
            : undefined
        }
      >
        <motion.div
          className="h-full"
          drag={draggable}
          dragControls={controls}
          dragListener={false}
          dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
          dragElastic={0.22}
          dragMomentum={false}
          dragTransition={{ bounceStiffness: 320, bounceDamping: 16 }}
          whileDrag={{ scale: 1.015, zIndex: 20, cursor: 'grabbing' }}
          onPointerDown={(e) => {
            moved.current = false;
            if (!draggable) return;
            // Só com rato (no toque o gesto é scroll) e fora de campos de edição.
            if (e.pointerType !== 'mouse' || e.button !== 0) return;
            if ((e.target as Element).closest(NO_DRAG)) return;
            controls.start(e, { snapToCursor: false });
          }}
          onDragStart={() => {
            moved.current = true;
          }}
          // Largar depois de arrastar não deve disparar o clique do cartão.
          onClickCapture={(e) => {
            if (!moved.current) return;
            moved.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {children}
        </motion.div>
      </motion.div>
    </InsideLift.Provider>
  );
}
