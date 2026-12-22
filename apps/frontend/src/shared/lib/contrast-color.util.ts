/**
 * Resolve uma cor de texto (preto ou branco) legível sobre um fundo hex
 * arbitrário, usando a fórmula YIQ (aproximação perceptual de luminância).
 * Usado sempre que um ícone/texto precisa ser desenhado sobre uma cor de
 * fundo dinâmica (ex.: cor escolhida pelo usuário para uma conta, categoria,
 * cartão, etc.) — sem isso, um fundo claro (ex.: amarelo) deixa um ícone
 * branco ilegível.
 */
export function getContrastingTextColor(hexColor?: string | null): string | undefined {
  if (!hexColor) {
    return undefined;
  }

  const rgb = hexToRgb(hexColor);
  if (!rgb) {
    return undefined;
  }

  const yiq = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
  return yiq >= 150 ? '#111827' : '#f8fafc';
}

function hexToRgb(hexColor: string): { r: number; g: number; b: number } | null {
  const normalized = hexColor.trim().replace(/^#/, '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return null;
  }

  const int = parseInt(full, 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255,
  };
}
