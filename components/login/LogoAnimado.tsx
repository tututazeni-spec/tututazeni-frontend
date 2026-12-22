import type { ReactNode } from 'react';
import styles from './LogoAnimado.module.css';

interface LogoAnimadoProps {
  /** O logótipo que já existe na página (<Image />, <img /> ou SVG). */
  children: ReactNode;
  /** Opcional: sempre que este número aumenta, a sequência completa é repetida. */
  gatilho?: number;
}

export default function LogoAnimado({ children, gatilho = 0 }: LogoAnimadoProps) {
  return (
    <div className={styles.janela}>
      <div
        key={gatilho}
        className={`${styles.camada} ${gatilho === 0 ? '' : styles.troca}`}
      >
        {children}
      </div>
    </div>
  );
}
