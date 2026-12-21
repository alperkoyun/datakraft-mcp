# DataKraft MCP Server

[![datakraft-mcp MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/alperkoyun/datakraft-mcp/badges/score.svg)](https://glama.ai/mcp/servers/alperkoyun/datakraft-mcp)

Official Model Context Protocol (MCP) server for [DataKraft's Apify Actors](https://apify.com/datakraft) — fast, pay-only-for-results web data tools for Claude, Cursor, Windsurf, and AI agents.

[![datakraft-mcp MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/alperkoyun/datakraft-mcp/badges/card.svg)](https://glama.ai/mcp/servers/alperkoyun/datakraft-mcp)

## Included Tools

1. **`find_youtube_channel_emails`** — Powered by [datakraft/youtube-email-finder](https://apify.com/datakraft/youtube-email-finder) (`$5 / 1,000` verified emails). Finds MX-verified creator business emails, channel stats, websites, and social links.
2. **`enrich_website_contacts`** — Powered by [datakraft/website-contact-enricher](https://apify.com/datakraft/website-contact-enricher) (`$2 / 1,000` sites). Extracts MX-verified emails, phone numbers, social links, and site metadata.
3. **`scrape_company_ats_jobs`** — Powered by [datakraft/ats-career-jobs-scraper](https://apify.com/datakraft/ats-career-jobs-scraper) (`$2 / 1,000` jobs). Pulls live job openings from Greenhouse, Lever, Ashby, and SmartRecruiters career boards.

## Quick Setup (Claude Desktop / Cursor)

Get your Apify API token from [Apify Console → Integrations](https://console.apify.com/account/integrations), then add to your MCP config:

```json
{
  "mcpServers": {
    "datakraft": {
      "command": "npx",
      "args": ["-y", "github:alperkoyun/datakraft-mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```
