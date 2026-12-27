import { useState, type ImgHTMLAttributes } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
  fallbackBg?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackBg = '#E6E4DD',
  ...props
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel || 'Image unavailable'}
        style={{ backgroundColor: fallbackBg }}
        className={`flex flex-col items-center justify-center gap-2 p-4 text-center text-[#111111]/60 ${className}`}
      >
        <ImageOff className="h-6 w-6 opacity-50" aria-hidden="true" />
        <span className="max-w-[16rem] text-xs font-medium">
          {fallbackLabel || alt || 'Preview unavailable'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      {...props}
    />
  );
}
