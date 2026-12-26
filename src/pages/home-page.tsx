import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function HomePage() {
  return (
    <div className="mx-auto w-full max-w-4xl">
      <Card className="max-w-lg">
        <CardHeader>
          <Badge variant="secondary" className="w-fit">
            Workspace
          </Badge>
          <CardTitle className="text-2xl sm:text-3xl">Curiomiles Internal</CardTitle>
          <CardDescription>
            The base is ready. Choose a section in the sidebar to get started.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge>Foundation</Badge>
          <Badge variant="outline">Responsive</Badge>
          <Badge variant="outline">Light &amp; dark</Badge>
        </CardContent>
      </Card>
    </div>
  )
}
