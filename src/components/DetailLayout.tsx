import type { ComponentProps, ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** A detail page: the header on top, the record on the left, the status and actions on the right. */
export function DetailLayout({
  header,
  aside,
  children,
}: {
  header: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      {header}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
        {aside && <aside className="flex flex-col gap-6 lg:sticky lg:top-20">{aside}</aside>}
      </div>
    </div>
  );
}

export function Section({
  title,
  description,
  children,
  ...props
}: Omit<ComponentProps<"div">, "title"> & { title: ReactNode; description?: ReactNode }) {
  return (
    <Card {...props}>
      <CardHeader className="border-b">
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export interface DetailItem {
  label: string;
  value: ReactNode;
  testId?: string;
  wide?: boolean;
}

export function DetailList({ items }: { items: readonly DetailItem[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map((i) => (
        <div key={i.label} className={i.wide ? "min-w-0 sm:col-span-2" : "min-w-0"}>
          <dt className="text-xs font-medium text-muted-foreground">{i.label}</dt>
          <dd className="mt-1 text-sm break-words" data-testid={i.testId}>
            {i.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
