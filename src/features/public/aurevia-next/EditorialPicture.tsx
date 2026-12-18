import { useState, type CSSProperties } from 'react';

interface EditorialPictureProps {
  src: string;
  alt: string;
  className?: string;
  pictureClassName?: string;
  style?: CSSProperties;
  loading?: 'eager' | 'lazy';
  priority?: boolean;
  width?: number;
  height?: number;
}

export function toOptimizedWebp(src: string): string | null {
  if (!src.startsWith('/images/')) return null;
  if (!/\.(jpe?g|png)$/i.test(src)) return null;
  if (src.startsWith('/images/og/')) return null;
  return src.replace(/\.(jpe?g|png)$/i, '.webp');
}

/**
 * Imagen progresiva con soporte automático WebP (-85% peso transferido)
 * y respaldo intacto al recurso original JPG/PNG de Aurevia.
 */
export function EditorialPicture({
  src,
  alt,
  className = '',
  pictureClassName = 'block h-full w-full',
  style,
  loading = 'lazy',
  priority = false,
  width,
  height,
}: EditorialPictureProps) {
  const [failedSource, setFailedSource] = useState<string>();
  const webp = toOptimizedWebp(src);
  const useWebp = webp && failedSource !== src;
  const priorityAttr = priority ? ({ fetchpriority: 'high' } as Record<string, string>) : {};

  return (
    <picture className={pictureClassName}>
      {useWebp && <source srcSet={webp} type="image/webp" />}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : loading}
        decoding="async"
        onError={useWebp ? () => setFailedSource(src) : undefined}
        {...priorityAttr}
        style={style}
        className={className}
      />
    </picture>
  );
}
