# Connect Cursor → Swan / Sim Hours (MCP)

Official Connect instructions (trainee authoring endpoint).

## Endpoint

```text
https://swan.10academy.org/api/mcp/author
```

Project config: [`.cursor/mcp.json`](../../.cursor/mcp.json)

```json
{
  "mcpServers": {
    "swan": { "url": "https://swan.10academy.org/api/mcp/author" }
  }
}
```

## Steps

1. Open this page from the assignment’s **Connect for this assignment** link (or Connect in the app).
2. In Cursor: **Settings → MCP** → find **`swan`** → **Login** / **Needs login**.
3. On the consent page, under **Work on an assignment**, choose the Week 1 Interim assignment.
4. Allow scopes (defaults: `content.read`, `content.author`, `ask.use`). That connection shows your tools **plus** the assignment’s.
5. Use **Test connection** on Connect: expect ~9 tools with default scopes (up to 15 with all scopes).

## Limits

- Each MCP request capped at **64 KB** (`mcp.author.max_request_kb`) unless changed.
- If a bundle is larger: send a **single zip**, or split (**world first**, then each scenario).

## Practice-only (optional)

Solve scenarios without authoring:

```text
https://swan.10academy.org/api/mcp/solve
```

Add as a separate connector if you want practice-only tools.

## After login

Tell the agent to list Swan MCP tools and import `week1/interim/world/dist/` (world first, then each incident if over 64 KB).
