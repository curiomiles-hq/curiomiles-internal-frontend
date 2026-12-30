import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  LIFECYCLE_LABELS,
  type ProductLifecycle,
} from '@/pages/products/product-data'

interface ProductStepperCardProps {
  currentStep: 1 | 2 | 3 | 4 | 5
  productId?: string
  lifecycle: ProductLifecycle
  onNavigate?: (step: 1 | 2 | 3 | 4 | 5) => void
}

const STEPS = [
  { step: 1, title: 'Product Details' },
  { step: 2, title: 'Packages' },
  { step: 3, title: 'Itinerary' },
  { step: 4, title: 'Inclusion / Exclusion / FAQ' },
  { step: 5, title: 'Media' },
] as const

export function ProductStepperCard({
  currentStep,
  productId,
  lifecycle,
  onNavigate,
}: ProductStepperCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
        <ol className="flex flex-wrap items-center gap-4" aria-label="Product creation steps">
          {STEPS.map((item, index) => {
            const isCurrent = item.step === currentStep
            const isReachable = Boolean(productId) || Boolean(onNavigate)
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
                {!isCurrent && (productId || onNavigate) ? (
                  <Link
                    to={
                      productId
                        ? item.step === 1
                          ? `/products/${productId}/edit`
                          : item.step === 2
                            ? `/products/${productId}/packages`
                            : item.step === 3
                              ? `/products/${productId}/itinerary`
                              : item.step === 4
                                ? `/products/${productId}/inclusion-exclusion-faq`
                                : `/products/${productId}/media`
                        : '#'
                    }
                    className="flex items-center gap-2.5 rounded-md hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={(event) => {
                      if (!onNavigate) return
                      event.preventDefault()
                      onNavigate(item.step)
                    }}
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
