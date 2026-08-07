import Image from "next/image";

import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-block size-8 shrink-0 overflow-hidden rounded-lg bg-black",
        className,
      )}
    >
      <Image
        src="/fechou-logo-transparent.png"
        alt=""
        fill
        priority={priority}
        sizes="40px"
        className="scale-[1.72] object-cover"
      />
    </span>
  );
}
