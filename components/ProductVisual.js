import { packshotSVG } from "@/lib/packshot";

/* Visuel produit : photo (Cloudinary ou téléversée), sinon packshot dessiné */
export default function ProductVisual({ product, className = "" }) {
  if (product?.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={product.image} alt={product.name} loading="lazy" className={`h-full w-full object-contain ${className}`} />;
  }
  return (
    <span
      className={`block h-full w-full [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: packshotSVG(product) }}
    />
  );
}
