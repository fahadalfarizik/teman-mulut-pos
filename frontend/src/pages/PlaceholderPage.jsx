
import { Construction } from 'lucide-react'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'

export default function PlaceholderPage({
  title,
  description,
  onBack,
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-2xl items-center justify-center p-4">
      <Card className="w-full p-6 text-center md:p-10">
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-primary-soft">
          <Construction
            aria-hidden="true"
            className="size-8 text-primary"
          />
        </div>

        <Badge variant="warning">
          Dalam pengembangan
        </Badge>

        <h2 className="mt-4 text-heading-lg font-bold text-text-primary">
          {title}
        </h2>

        <p className="mx-auto mt-3 max-w-md text-label leading-relaxed text-text-secondary">
          {description}
        </p>

        <p className="mx-auto mt-2 max-w-md text-caption text-text-secondary">
          Halaman ini belum terhubung dengan fitur atau
          data produksi.
        </p>

        <Button
          className="mt-6"
          onClick={onBack}
        >
          Kembali ke Kasir POS
        </Button>
      </Card>
    </div>
  )
}
