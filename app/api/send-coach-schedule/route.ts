// College coach email: athlete game schedules are in the Coach Hub (Dallas),
// with a personal hub sign-in link — see lib/coachCampaigns.ts.
import { CAMPAIGNS, coachCampaignHandlers } from "@/lib/coachCampaigns";

export const runtime = "nodejs";
export const maxDuration = 60;

export const { GET, POST } = coachCampaignHandlers(CAMPAIGNS.schedule);
