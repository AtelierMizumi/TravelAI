import { type PropsWithChildren } from "react";
import { DestinationFrames } from "@/components/DestinationFrames.web";

export function HomepageHeroShell({ children }: PropsWithChildren) {
  return <DestinationFrames mode="hero">{children}</DestinationFrames>;
}
