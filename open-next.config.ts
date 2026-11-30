// OpenNext adapter for Cloudflare Workers.
// No R2 incremental cache: every page in this app is either fully static or
// rendered per request, so the extra bucket would only add setup friction.
import { defineCloudflareConfig } from "@opennextjs/cloudflare/config";

export default defineCloudflareConfig({});
