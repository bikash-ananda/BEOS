import { image, type ImageKey } from "../images";

export default function Photo({
  name,
  className,
  sizes = "100vw",
  priority = false,
}: {
  name: ImageKey;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const photo = image(name);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={photo.file}
      srcSet={`${photo.small} 800w, ${photo.file} ${photo.width}w`}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt=""
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      style={{ backgroundColor: photo.color }}
    />
  );
}