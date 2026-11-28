import { createServerFn } from "@tanstack/react-start";

const DISCORD_INVITE_URL = "https://discord.com/api/v10/invites/GDPyeD7A3R?with_counts=true";
const CACHE_DURATION_MS = 60_000;

export type DiscordStats = {
  members: number;
  online: number;
  boosts: number | null;
};

let cachedStats: { stats: DiscordStats; expiresAt: number } | undefined;
let pendingRequest: Promise<DiscordStats> | undefined;

async function fetchDiscordStats(): Promise<DiscordStats> {
  const response = await fetch(DISCORD_INVITE_URL);
  if (!response.ok) {
    throw new Error(`Discord invite request failed with status ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (typeof payload !== "object" || payload === null) {
    throw new Error("Discord returned an invalid invite response");
  }

  const invite = payload as Record<string, unknown>;
  const members = invite.approximate_member_count;
  const online = invite.approximate_presence_count;

  if (
    typeof members !== "number" ||
    !Number.isFinite(members) ||
    typeof online !== "number" ||
    !Number.isFinite(online)
  ) {
    throw new Error("Discord invite response did not contain member counts");
  }

  const guild = invite.guild;
  const boosts =
    typeof guild === "object" &&
    guild !== null &&
    "premium_subscription_count" in guild &&
    typeof guild.premium_subscription_count === "number" &&
    Number.isFinite(guild.premium_subscription_count)
      ? guild.premium_subscription_count
      : null;

  return { members, online, boosts };
}

export const getDiscordStats = createServerFn({ method: "GET" }).handler(async () => {
  if (cachedStats && cachedStats.expiresAt > Date.now()) {
    return cachedStats.stats;
  }

  if (!pendingRequest) {
    pendingRequest = fetchDiscordStats();
  }

  try {
    const stats = await pendingRequest;
    cachedStats = { stats, expiresAt: Date.now() + CACHE_DURATION_MS };
    return stats;
  } finally {
    pendingRequest = undefined;
  }
});
