import { ModeToggle } from '@/components/mode-toggle'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export default function App() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
              C
            </span>
            <div className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-semibold">Curiomiles</span>
              <span className="truncate text-[11px] tracking-wider text-muted-foreground uppercase">
                Internal tools
              </span>
            </div>
          </div>
          <ModeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-16">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <Badge variant="secondary" className="w-fit">
              Workspace
            </Badge>
            <CardTitle className="text-2xl sm:text-3xl">Curiomiles Internal</CardTitle>
            <CardDescription>
              The base is ready. Features and routes will be added here.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Badge>Foundation</Badge>
            <Badge variant="outline">Responsive</Badge>
            <Badge variant="outline">Light &amp; dark</Badge>
          </CardContent>
        </Card>
      </main>

      <footer className="border-t px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-center text-xs text-muted-foreground">
        Curiomiles internal workspace
      </footer>
    </div>
  )
}
