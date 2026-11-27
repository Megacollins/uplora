import { Hourglass } from "lucide-react";
import { EmptyState } from "./ui/EmptyState";

/** Honest state for before the escrow contract is live: no sample data pretending to be real. */
export function NotDeployed() {
  return (
    <EmptyState
      icon={Hourglass}
      title="Campaigns go live soon"
      body="The Uplora escrow contract isn't connected yet, so there are no campaigns to show. Nothing here is simulated."
    />
  );
}
