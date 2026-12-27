import { getAppUrl } from "@/lib/app-url";

// The address used in shared location links. SHARE_URL is for local runs: it
// names the hosted site, which reads the same database, so that a link made on
// this computer also opens for people on other networks.
export async function getShareUrl(request) {
  return process.env.SHARE_URL || (await getAppUrl(request)) || "";
}
