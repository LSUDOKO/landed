import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache: every page that matters is client-rendered or a dynamic API route.
export default defineCloudflareConfig({});
