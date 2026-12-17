import { type PropsWithChildren } from "react";
import { DestinationFrames } from "@/components/DestinationFrames";

export function HomepageHeroShell({ children }: PropsWithChildren) {
  return <DestinationFrames mode="hero">{children}</DestinationFrames>;
}
