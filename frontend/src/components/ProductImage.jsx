import { useState } from 'react'

import {
  Utensils,
  Cake,
  CakeSlice,
  Cookie,
  Package,
} from 'lucide-react'

const categoryIcons = {
  Dimsum: Utensils,
  'Pangsit Ayam': Utensils,
  Mochi: Cookie,
  'Mochi Mix Varian': Cookie,
  'Mochi Birthday': Cake,
  'Daifuku Mochi': Cookie,
  'Dubai Chewy Mochi': Cookie,
  'Soft Cookies': Cookie,
  Tiramisu: CakeSlice,
}

const IMAGE_VARIANTS = {
  detail: {
    sizeClass: 'size-14',
    iconSize: 23,
  },
  mobile: {
    sizeClass: 'size-16',
    iconSize: 21,
  },
  table: {
    sizeClass: 'size-12',
    iconSize: 20,
  },
}

export default function ProductImage({
  product,
  variant = 'table',
  alt = '',
}) {
  const ProductIcon = Object.hasOwn(
    categoryIcons,
    product.category,
  )
    ? categoryIcons[product.category]
    : Package

  const imageVariant = Object.hasOwn(
    IMAGE_VARIANTS,
    variant,
  )
    ? IMAGE_VARIANTS[variant]
    : IMAGE_VARIANTS.table

  const [failedImage, setFailedImage] = useState(null)

  const hasImage = Boolean(
    product.image &&
    failedImage !== product.image
  )

  const frameClass = `${imageVariant.sizeClass} shrink-0 rounded-lg`

  if (hasImage) {
    return (
      <img
        key={product.image}
        src={product.image}
        alt={alt}
        loading="lazy"
        onError={() => setFailedImage(product.image)}
        className={`${frameClass} object-cover`}
      />
    )
  }

  return (
    <span
      role="img"
      aria-label={`Foto tidak tersedia: ${product.name}`}
      title="Foto tidak tersedia"
      className={`${frameClass} flex items-center justify-center bg-primary-soft text-primary`}
    >
      <ProductIcon
        size={imageVariant.iconSize}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </span>
  )
}
