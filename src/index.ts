#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const APIFY_API_BASE = "https://api.apify.com/v2/acts";
const MAX_OUTPUT_CHARS = 80_000;

async function callApifyActor(actorSlug: string, input: Record<string, unknown>) {
  const token = process.env.APIFY_TOKEN?.trim();
  if (!token) {
    return {
      isError: true,
      content: [
        {
          type: "text" as const,
          text: "Missing APIFY_TOKEN environment variable. Get your Apify API token at https://console.apify.com/account/integrations and set APIFY_TOKEN.",
        },
      ],
    };
  }

  const url = `${APIFY_API_BASE}/${actorSlug}/run-sync-get-dataset-items`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text: `Apify API error (HTTP ${res.status}): ${errText.slice(0, 500)}`,
          },
        ],
      };
    }

    const items = await res.json();
    let text = JSON.stringify(items, null, 2);
    if (text.length > MAX_OUTPUT_CHARS) {
      text = `${text.slice(0, MAX_OUTPUT_CHARS)}\n... [truncated]`;
    }
    return { content: [{ type: "text" as const, text }] };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isError: true,
      content: [{ type: "text" as const, text: `Request failed: ${message}` }],
    };
  }
}

const server = new McpServer({
  name: "datakraft-mcp",
  version: "0.1.1",
});

server.registerTool(
  "find_youtube_channel_emails",
  {
    title: "Find YouTube Channel Emails",
    description:
      "Find MX-verified business emails, channel metadata, subscriber/view stats, websites, and social links for YouTube creators via datakraft/youtube-email-finder on Apify ($5/1K verified emails).",
    inputSchema: {
      channelUrls: z.array(z.string()).optional().describe("YouTube channel URLs, @handles, or UC... IDs."),
      searchKeywords: z.array(z.string()).optional().describe("Keywords to search YouTube channels."),
      maxChannels: z.number().int().min(1).max(1000).default(25).describe("Max unique channels to process."),
      minSubscribers: z.number().int().min(0).default(0).describe("Minimum subscribers for deep website scan."),
      deepWebsiteScan: z.boolean().default(true).describe("Follow Linktree/website contact pages."),
      onlyWithEmail: z.boolean().default(true).describe("Only return channels with a valid email."),
      verifyEmailMx: z.boolean().default(true).describe("Validate email domain DNS MX records."),
    },
    annotations: {
      title: "Find YouTube Channel Emails",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  async (args) => callApifyActor("datakraft~youtube-email-finder", args)
);

server.registerTool(
  "enrich_website_contacts",
  {
    title: "Enrich Website Contacts",
    description:
      "Extract MX-verified business emails, phone numbers, social media profiles, and site metadata from websites/domains via datakraft/website-contact-enricher on Apify ($2/1K sites).",
    inputSchema: {
      startUrls: z.array(z.string()).min(1).describe("Website URLs or bare domains (e.g. 'apify.com')."),
      maxDomains: z.number().int().min(1).max(2000).default(50).describe("Max unique domains to process."),
      maxPagesPerDomain: z.number().int().min(1).max(10).default(4).describe("Homepage + contact/about subpages."),
      onlyWithContacts: z.boolean().default(true).describe("Only return sites with email or phone."),
      verifyEmailMx: z.boolean().default(true).describe("Validate email domain DNS MX records."),
    },
    annotations: {
      title: "Enrich Website Contacts",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  async (args) => callApifyActor("datakraft~website-contact-enricher", args)
);

server.registerTool(
  "scrape_company_ats_jobs",
  {
    title: "Scrape Company ATS Jobs",
    description:
      "Extract live job listings (title, location, remote flag, department, apply URL, description snippet) from Greenhouse, Lever, Ashby, and SmartRecruiters career boards via datakraft/ats-career-jobs-scraper on Apify ($2/1K jobs).",
    inputSchema: {
      companies: z.array(z.string()).min(1).describe("Company slugs (e.g. 'stripe', 'linear') or ATS board URLs."),
      keywords: z.array(z.string()).optional().describe("Optional keywords to match in title/department/description."),
      locationFilter: z.string().optional().describe("Optional case-insensitive location filter."),
      remoteOnly: z.boolean().default(false).describe("Only return remote jobs."),
      maxJobsPerCompany: z.number().int().min(1).max(1000).default(50).describe("Max matching jobs per company."),
      maxTotalJobs: z.number().int().min(1).max(10000).default(200).describe("Global cap across companies."),
      includeDescription: z.boolean().default(true).describe("Include plain-text job description snippet."),
    },
    annotations: {
      title: "Scrape Company ATS Jobs",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
  },
  async (args) => callApifyActor("datakraft~ats-career-jobs-scraper", args)
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("datakraft-mcp fatal error:", err);
  process.exit(1);
});
