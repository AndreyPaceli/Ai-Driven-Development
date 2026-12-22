import type { ReactNode } from 'react';
import { getContrastingTextColor } from '@/shared/lib/contrast-color.util';
import { cn } from '@/shared/lib/class-name.util';

type IconColorBadgeProps = {
  icon: ReactNode;
  /** Cor de fundo em hex (opcional). Sem cor, usa um fundo neutro do tema. */
  color?: string | null;
  className?: string;
};

/**
 * Badge circular que exibe um ícone sobre uma cor de fundo dinâmica (ex.: cor
 * escolhida pelo usuário para uma conta, categoria, cartão, etc.), sempre
 * calculando uma cor de ícone legível (clara ou escura) a partir do fundo —
 * evita ícone branco ilegível sobre fundo claro. Reutilize este componente
 * sempre que precisar mostrar um ícone dentro de uma cor de background.
 */
export function IconColorBadge({ icon, color, className }: IconColorBadgeProps) {
  const textColor = getContrastingTextColor(color);

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-border/60',
        !color && 'bg-muted text-muted-foreground',
        className,
      )}
      style={color ? { backgroundColor: color, color: textColor } : undefined}
    >
      {icon}
    </span>
  );
}
