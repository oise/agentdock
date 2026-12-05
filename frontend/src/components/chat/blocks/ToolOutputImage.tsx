import { useState } from 'react';
import { localImageUrl, storedImageUrl } from '../../../utils/imageUrls';
import { ToolCallImage } from '../../../utils/toolCallImages';

interface Props {
  image: ToolCallImage;
  onImageClick?: (src: string) => void;
}

export function ToolOutputImage({ image, onImageClick }: Props) {
  const src = 'src' in image
    ? image.src
    : 'path' in image
      ? localImageUrl(image.path)
      : storedImageUrl(image.stored);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) return null;
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={`block max-h-[120px] max-w-full w-auto rounded-[6px] border border-border ${onImageClick ? 'cursor-zoom-in' : ''}`}
      onClick={onImageClick ? () => onImageClick(src) : undefined}
    />
  );
}
