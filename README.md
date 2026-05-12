# itzroswell_api
FiveM API Resource for Communication to the Community Website Portal

## Overview
This resource acts as a central API controller for FiveM servers, providing secure HTTP-based communication with external community portals (such as Laravel websites). It supports multiple inventory systems and frameworks, allowing for flexible integration.

## Features
- **Multi-Framework Support**: Compatible with QBX, ESX, and vRP frameworks
- **Multi-Inventory Support**: Supports OX Inventory, QB Inventory, and ESX Inventory
- **HTTP API**: Provides RESTful endpoints for external applications
- **Secure Communication**: API key authentication and rate limiting
- **Real-time Sync**: Automatic synchronization of player data and inventory changes
- **Configurable**: Easily configure which systems to use

## Installation
1. Place the `itzroswell_api` folder in your `resources/` directory
2. Add `start itzroswell_api` to your `server.cfg`
3. Configure the resource in `shared/config.lua`

## Configuration
Edit `shared/config.lua` to configure:
- API settings (URL, API key, timeouts)
- Enable/disable supported frameworks
- Enable/disable supported inventory systems
- Rate limiting and logging options

## API Endpoints
The resource provides the following HTTP endpoints (all require Bearer token authentication):

### Players
- `GET /players` - Get all online players
- `GET /players/{id}` - Get specific player data
- `POST /players` - Create new player (framework-dependent)
- `PUT /players/{id}` - Update player data
- `DELETE /players/{id}` - Delete player

### Inventory
- `GET /inventory/{playerId}` - Get player inventory
- `POST /inventory/{playerId}` - Update player inventory

## Usage in Other Resources
```lua
-- Get player data
local playerData = exports['itzroswell_api']:GetPlayerData(source)

-- Send data to website
exports['itzroswell_api']:SendToWebsite('/players/update', playerData)
```

## Events
- `itzroswell_api:playerLoaded` - Triggered when a player loads
- `itzroswell_api:inventoryUpdate` - Triggered when inventory changes

## Laravel Integration
The Laravel website should:
1. Use the configured API URL and key
2. Make HTTP requests to the FiveM server endpoints
3. Handle websockets internally for real-time features
4. Implement proper error handling and retries

## Security Notes
- Always use HTTPS in production
- Rotate API keys regularly
- Implement proper rate limiting on the website side
- Validate all incoming data
- Use environment variables for sensitive configuration

## Development
To add support for new frameworks or inventories:
1. Add the system to `shared/config.lua`
2. Implement the bridge functions in the appropriate file
3. Update the routing in `server/http_handler.lua`

## License
See LICENSE file for details.
