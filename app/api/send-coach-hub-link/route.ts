// College coach email: day-of College Coach Hub sign-in link (Dallas) —
// see lib/coachCampaigns.ts.
import { CAMPAIGNS, coachCampaignHandlers } from "@/lib/coachCampaigns";

export const runtime = "nodejs";
export const maxDuration = 60;

export const { GET, POST } = coachCampaignHandlers(CAMPAIGNS.hubDayOf);
