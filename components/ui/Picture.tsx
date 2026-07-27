import { fallbackSrc, image, srcSet, type ImageName } from "@/lib/images";

/**
 * AVIF → WebP → original JPEG, with intrinsic width/height so nothing shifts
 * while the file arrives, and a 16px blurred placeholder painted underneath so
 * the box is never an empty rectangle.
 */
export default function Picture({
  name,
  alt,
  className = "",
  sizes = "100vw",
  priority = false,
  placeholder = true,
}: {
  name: ImageName;
  alt: string;
  /** applied to the <img>; the <picture> element itself is display: contents */
  className?: string;
  sizes?: string;
  /** true for anything above the fold — skips lazy loading, raises priority */
  priority?: boolean;
  /** off for images with transparency, where a blurred backdrop would smear */
  placeholder?: boolean;
}) {
  const meta = image(name);

  return (
    <picture className="contents">
      <source type="image/avif" srcSet={srcSet(name, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(name, "webp")} sizes={sizes} />
      <img
        src={fallbackSrc(name)}
        alt={alt}
        width={meta.width}
        height={meta.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={className}
        style={
          placeholder
            ? {
                backgroundImage: `url("${meta.blur}")`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      />
    </picture>
  );
}
