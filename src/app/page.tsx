import { TypographyH1, TypographyP } from "@/components/typography";
import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <TypographyH1>
            Project ready!
          </TypographyH1>
          <TypographyP>
            You may now add components and start building.
          </TypographyP>
          <TypographyP>
            We&apos;ve already added the button component for you.
          </TypographyP>
          <Button className="mt-2">Button</Button>
        </div>
        <div className="font-mono text-xs text-muted-foreground">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    </div>
  );
}
