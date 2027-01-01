# UK Fish Compatibility MCP server

Gives an AI assistant checked care data for 22 common UK freshwater fish and shrimp, in litres, °C, pH and °dGH.

It runs on your computer, works offline, reads nothing and sends nothing. There are no dependencies and no API key.

## Tools

| Tool | What it answers |
|---|---|
| `find_species` | What does a betta need? Which tetras are covered? |
| `check_tank_mates` | Can neon tetras live with guppies? Why not? |
| `match_tap_water` | My water report says 290 mg/L. Which fish suit it? |

## Set up

Needs Node.js 20 or later. Copy this repository, then add the server to your MCP client's settings with the full path on your computer:

```bash
git clone https://github.com/RezaRazm/uk-freshwater-fish-compatibility-data.git
```

```json
{
  "mcpServers": {
    "uk-fish-compatibility": {
      "command": "node",
      "args": ["/full/path/to/uk-freshwater-fish-compatibility-data/mcp/src/server.js"]
    }
  }
}
```

There is no npm package yet.

Works with the 2026-07-28 protocol and with older clients back to 2024-11-05.

## Where the answers come from

The [UK freshwater fish dataset](https://github.com/RezaRazm/uk-freshwater-fish-compatibility-data) (MIT) and the Drinking Water Inspectorate hardness bands. A pair is compared on temperature, pH, hardness, adult size and temperament, with extra cautions for Bettas and for shrimp kept with cichlids.

Results are a planning guide. Test your water, and check the whole stocking plan with the free [stocking calculator](https://tropicalfishco.co.uk/tools/stocking-calculator) before you buy.

Made by [Tropical Fish Co](https://tropicalfishco.co.uk/), an online-only UK freshwater fish shop. Species results include links to its care guides and shop pages. Questions: hello@tropicalfishco.co.uk. MIT licence.
