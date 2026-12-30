import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  LIFECYCLE_LABELS,
  type ProductLifecycle,
} from '@/pages/products/product-data'

interface ProductStepperCardProps {
  currentStep: 1 | 2
  productId?: string
  lifecycle: ProductLifecycle
}

const STEPS = [
  { step: 1, title: 'Product Details' },
  { step: 2, title: 'Packages' },
] as const

export function ProductStepperCard({
  currentStep,
  productId,
  lifecycle,
}: ProductStepperCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
        <ol className="flex flex-wrap items-center gap-4" aria-label="Product creation steps">
          {STEPS.map((item, index) => {
            const isCurrent = item.step === currentStep
            const isReachable = Boolean(productId)
            const content = (
              <>
                <span
                  className={cn(
                    'grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold',
                    isCurrent
                      ? 'bg-primary text-primary-foreground'
                      : isReachable
                        ? 'border border-primary/40 bg-background text-primary'
                        : 'border bg-muted text-muted-foreground',
                  )}
                >
                  {item.step}
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">Step {item.step}</p>
                  <p
                    className={cn(
                      'text-sm',
                      isCurrent ? 'font-medium' : 'text-muted-foreground',
                    )}
                  >
                    {item.title}
                  </p>
                </div>
              </>
            )
            return (
              <li key={item.step} className="flex items-center gap-4">
                {!isCurrent && productId ? (
                  <Link
                    to={
                      item.step === 1
                        ? `/products/${productId}/edit`
                        : `/products/${productId}/packages`
                    }
                    className="flex items-center gap-2.5 rounded-md hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {content}
                  </Link>
                ) : (
                  <div
                    className="flex items-center gap-2.5"
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    {content}
                  </div>
                )}
                {index < STEPS.length - 1 ? (
                  <span className="hidden h-px w-10 bg-border sm:block" aria-hidden="true" />
                ) : null}
              </li>
            )
          })}
        </ol>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Lifecycle</span>
          <Badge variant={lifecycle === 'published' ? 'default' : 'secondary'}>
            {LIFECYCLE_LABELS[lifecycle]}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}
