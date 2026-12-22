import type { ImgHTMLAttributes } from 'react';

const SHAPE = {
  wholesaler: { widths: [720, 1120, 1680], ratio: 0.75 },
  clinic: { widths: [720, 1120, 1680], ratio: 0.75 },
  distributor: { widths: [720, 1120, 1680], ratio: 0.75 },
  mark: { widths: [640, 1200], ratio: 1 },
  banner: { widths: [1000, 1600, 2400], ratio: 0.5 },
} as const;

/** One of the studio renders, in AVIF with a WebP fallback, at the size the screen needs. */
export function Render({ name, sizes, alt, className, ...props }: { name: keyof typeof SHAPE; sizes: string } & ImgHTMLAttributes<HTMLImageElement>) {
  const { widths, ratio } = SHAPE[name];
  const set = (type: string) => widths.map((width) => `/renders/${name}-${width}.${type} ${width}w`).join(', ');
  const largest = widths[widths.length - 1]!;
  return (
    <picture className="contents">
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <img
        src={`/renders/${name}-${widths[1]}.webp`}
        srcSet={set('webp')}
        sizes={sizes}
        width={largest}
        height={largest * ratio}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={className}
        {...props}
      />
    </picture>
  );
}
