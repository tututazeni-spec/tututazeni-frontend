// components/ui/HoverFx.ts
// Desliga os efeitos de cursor feitos em JavaScript (framer-motion, SVG) num
// módulo. Os do Tailwind desligam-se pelo atributo `data-no-hover` (globals.css).

import { createContext } from 'react';

export const HoverFx = createContext(true);
