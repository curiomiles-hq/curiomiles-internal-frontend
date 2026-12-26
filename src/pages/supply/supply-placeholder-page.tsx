import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface SupplyPlaceholderPageProps {
  title: string
  description: string
}

export function SupplyPlaceholderPage({ title, description }: SupplyPlaceholderPageProps) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          Supply
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Coming soon</CardTitle>
          <CardDescription>{title} management will be built here.</CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary">Not implemented yet</Badge>
        </CardContent>
      </Card>
    </div>
  )
}
