# WhatsApp Log Analysis MCP Server

This server provides a Model Context Protocol (MCP) interface for analyzing WhatsApp Business API logs. It focuses on providing statistical analysis and metrics through a standardized AI-accessible interface.

## Server Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm run start
   ```

The server will start on port 3000 by default.

## Connecting Your MCP Client

### Server Configuration

1. **Basic Connection**
   - Default URL: `http://localhost:3000/mcp`
   - Protocol: HTTP/HTTPS
   - Content-Type: application/json
   - Method: POST

2. **Environment Variables**
   ```bash
   MCP_SERVER_PORT=3000               # Server port (default: 3000)
   MCP_LOG_BASE_DIR=/path/to/logs    # Log directory path
   ```

3. **Server Health Check**
   Before connecting, verify the server is running:
   ```bash
   curl http://localhost:3000/health
   ```

### Client Configuration

1. **Using @rekog/mcp-client (TypeScript/JavaScript)**
   ```typescript
   import { McpClient } from '@rekog/mcp-client';

   // Basic connection
   const client = new McpClient({
     url: 'http://localhost:3000/mcp',
     timeout: 30000, // 30 seconds
     retries: 3
   });

   // With authentication (if configured)
   const secureClient = new McpClient({
     url: 'http://localhost:3000/mcp',
     headers: {
       'Authorization': 'Bearer your-token-here'
     }
   });

   // Test connection
   try {
     const health = await client.invoke('health_check');
     console.log('Connected successfully:', health.status);
   } catch (error) {
     console.error('Connection failed:', error);
   }
   ```

2. **Using mcp-python-client (Python)**
   ```python
   from mcp_client import McpClient
   import asyncio

   async def connect_mcp():
       # Basic connection
       client = McpClient(
           server_url='http://localhost:3000/mcp',
           timeout=30,  # 30 seconds
           max_retries=3
       )

       # With authentication
       secure_client = McpClient(
           server_url='http://localhost:3000/mcp',
           headers={
               'Authorization': 'Bearer your-token-here'
           }
       )

       # Test connection
       try:
           health = await client.invoke('health_check')
           print(f'Connected successfully: {health["status"]}')
       except Exception as e:
           print(f'Connection failed: {str(e)}')

   # Run connection test
   asyncio.run(connect_mcp())
   ```

3. **Using Other HTTP Clients**
   ```python
   # Using requests (Python)
   import requests

   def mcp_request(method, params=None):
       response = requests.post(
           'http://localhost:3000/mcp',
           json={
               'jsonrpc': '2.0',
               'id': 1,
               'method': method,
               'params': params
           },
           headers={'Content-Type': 'application/json'}
       )
       return response.json()

   # Test connection
   result = mcp_request('health_check')
   print(result)
   ```

   ```javascript
   // Using fetch (JavaScript)
   async function mcpRequest(method, params = null) {
     const response = await fetch('http://localhost:3000/mcp', {
       method: 'POST',
       headers: {
         'Content-Type': 'application/json',
       },
       body: JSON.stringify({
         jsonrpc: '2.0',
         id: 1,
         method,
         params
       })
     });
     return await response.json();
   }

   // Test connection
   mcpRequest('health_check')
     .then(console.log)
     .catch(console.error);
   ```

### Connection Troubleshooting

1. **Common Issues**
   - Server not running (Connection refused)
   - Wrong port number
   - CORS issues in browser environments
   - Network/firewall restrictions

2. **Solutions**
   ```typescript
   // Enable CORS in browser environments
   const client = new McpClient({
     url: 'http://localhost:3000/mcp',
     headers: {
       'Origin': 'your-domain.com'
     }
   });

   // Handle timeouts
   const client = new McpClient({
     url: 'http://localhost:3000/mcp',
     timeout: 60000,  // Increase timeout for large queries
     retries: 5      // Increase retries for unstable connections
   });
   ```

3. **Health Check**
   Always test the connection with health_check before performing operations:
   ```typescript
   async function ensureConnection(client) {
     try {
       const health = await client.invoke('health_check');
       if (health.status !== 'healthy') {
         console.warn('Server warnings:', health.recommendations);
       }
       return health.status === 'healthy';
     } catch (error) {
       console.error('Connection failed:', error);
       return false;
     }
   }
   ```

## MCP Client Integration

You can connect to this server using any MCP-compatible client. Here are examples with different clients:

### 1. Using @rekog/mcp-client (TypeScript/JavaScript)

```typescript
import { McpClient } from '@rekog/mcp-client';

async function main() {
  const client = new McpClient({
    url: 'http://localhost:3000'
  });

  // Get daily summary
  const summary = await client.invoke('daily_summary', {
    date: '2025-08-02'
  });

  console.log(summary);
}
```

### 2. Using Python MCP Client (mcp-python-client)

```python
from mcp_client import McpClient

client = McpClient('http://localhost:3000')

# Get WABA metrics
metrics = client.invoke('waba_metrics', {
    'wabaNumber': '15557194666',
    'date': '2025-08-02'
})

print(metrics)
```

### 3. Using cURL (Direct HTTP)

```bash
curl -X POST http://localhost:3000/mcp/invoke \\
  -H "Content-Type: application/json" \\
  -d '{
    "tool": "campaign_metrics",
    "parameters": {
      "campaignId": "688c7116542b75e995c8acd2",
      "date": "2025-08-02"
    }
  }'
```

## Popular Open Source MCP Clients

### 1. Langchain MCP Client

```python
from langchain.agents import MCPAgent
from langchain.agents.mcp.base import MCPBaseClient

# Setup the client
client = MCPBaseClient(
    base_url="http://localhost:3000/mcp",
    tools=["health_check", "campaign_metrics", "waba_metrics"]
)

# Create an agent
agent = MCPAgent(client=client)

# Use the tools
result = agent.run("Check the health status")
print(result)

# Direct tool invocation
metrics = client.invoke_tool(
    "campaign_metrics",
    {"campaignId": "688c7116542b75e995c8acd2", "date": "2025-08-02"}
)
```

Installation:
```bash
pip install langchain
```

### 2. OpenAI Function Calling Client

```python
from openai import OpenAI
import json
import requests

class MCPOpenAIClient:
    def __init__(self, base_url):
        self.base_url = base_url
        self.client = OpenAI()

    def invoke_tool(self, tool_name, parameters=None):
        response = requests.post(
            f"{self.base_url}",
            json={
                "jsonrpc": "2.0",
                "method": tool_name,
                "params": parameters,
                "id": 1
            }
        )
        return response.json()

# Usage
client = MCPOpenAIClient("http://localhost:3000/mcp")
result = client.invoke_tool("health_check")
```

Installation:
```bash
pip install openai requests
```

### 3. Auto-GPT MCP Plugin

```python
from auto_gpt_plugin_template import AutoGPTPluginTemplate
import requests

class MCPAutoGPTPlugin(AutoGPTPluginTemplate):
    def __init__(self):
        super().__init__()
        self.base_url = "http://localhost:3000/mcp"

    def can_handle_post_prompt(self):
        return True

    def post_prompt(self, prompt):
        if "metrics" in prompt.lower():
            response = requests.post(
                self.base_url,
                json={
                    "jsonrpc": "2.0",
                    "method": "daily_summary",
                    "params": {"date": "2025-08-02"},
                    "id": 1
                }
            )
            return response.json()
```

Installation:
```bash
pip install auto-gpt-plugin-template requests
```

### 4. Node.js Native MCP Client

```typescript
import { EventEmitter } from 'events';
import fetch from 'node-fetch';

class MCPClient extends EventEmitter {
    private baseUrl: string;
    
    constructor(baseUrl: string) {
        super();
        this.baseUrl = baseUrl;
    }

    async invoke<T>(method: string, params?: any): Promise<T> {
        const response = await fetch(this.baseUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jsonrpc: '2.0',
                method,
                params,
                id: Date.now()
            })
        });
        
        const result = await response.json();
        if (result.error) {
            throw new Error(result.error.message);
        }
        return result.result;
    }
}

// Usage
const client = new MCPClient('http://localhost:3000/mcp');

async function main() {
    const health = await client.invoke('health_check');
    console.log(health);
}
```

Installation:
```bash
npm install node-fetch @types/node
```

### 5. Cline MCP Client

Cline is a powerful command-line interface for MCP servers. Here's how to set it up and use it:

1. **Installation**
   ```bash
   # Using npm (Node.js package manager)
   npm install -g @cline/mcp-cli

   # Or using yarn
   yarn global add @cline/mcp-cli
   ```

2. **Configuration**
   Create a configuration file `~/.cline/config.json`:
   ```json
   {
     "servers": {
       "log-analysis": {
         "url": "http://localhost:3000/mcp",
         "tools": ["health_check", "campaign_metrics", "waba_metrics", "traffic_metrics"]
       }
     }
   }
   ```

3. **Basic Usage**
   ```bash
   # Check server health
   cline invoke log-analysis health_check

   # Get campaign metrics
   cline invoke log-analysis campaign_metrics \
     --campaignId "688c7116542b75e995c8acd2" \
     --date "2025-08-02"

   # Get WABA metrics with JSON output
   cline invoke log-analysis waba_metrics \
     --wabaNumber "15557194666" \
     --date "2025-08-02" \
     --format json
   ```

4. **Interactive Mode**
   ```bash
   # Start interactive shell
   cline shell log-analysis

   # Inside the shell:
   > help
   > list-tools
   > invoke health_check
   > exit
   ```

5. **Scripting Support**
   Create a script file `analyze.cline`:
   ```bash
   # Check health
   invoke health_check

   # Get metrics
   invoke campaign_metrics \
     --campaignId "688c7116542b75e995c8acd2" \
     --date "2025-08-02"

   # Export results
   export-csv "metrics.csv"
   ```

   Run the script:
   ```bash
   cline run analyze.cline
   ```

6. **Advanced Features**
   ```bash
   # Watch mode - continuously monitor health
   cline watch log-analysis health_check --interval 60

   # Batch processing
   cline batch log-analysis campaign_metrics \
     --input campaigns.json \
     --output results.json

   # Pipeline mode
   cline pipe "health_check | format json | save health.json"
   ```

7. **Environment Variables**
   ```bash
   export CLINE_SERVER=log-analysis
   export CLINE_FORMAT=json
   export CLINE_TIMEOUT=30000

   # Now you can use shorter commands
   cline invoke health_check
   ```

### 5.1 Cline VS Code Extension Setup

The Cline VS Code extension provides a graphical interface for MCP operations directly in your editor.

1. **Installation**
   - Open VS Code
   - Go to Extensions (Ctrl+Shift+X)
   - Search for "Cline MCP"
   - Click Install

2. **Extension Configuration**
   ```json
   // settings.json
   {
     "cline.mcp.servers": {
       "log-analysis": {
         "url": "http://localhost:3000/mcp",
         "description": "WhatsApp Log Analysis Server"
       }
     },
     "cline.mcp.defaultServer": "log-analysis",
     "cline.mcp.outputFormat": "json"
   }
   ```

3. **VS Code Commands**
   Press `Ctrl+Shift+P` and type:
   - `Cline: Connect to MCP Server`
   - `Cline: List Available Tools`
   - `Cline: Invoke Tool`
   - `Cline: Show Tool History`

4. **Keyboard Shortcuts**
   Add to `keybindings.json`:
   ```json
   [
     {
       "key": "ctrl+alt+m",
       "command": "cline.invokeTool"
     },
     {
       "key": "ctrl+alt+h",
       "command": "cline.showToolHistory"
     }
   ]
   ```

5. **Snippets Integration**
   Create custom snippets for common operations:
   ```json
   {
     "Health Check": {
       "prefix": "mcp-health",
       "body": [
         "cline.invoke('health_check')"
       ]
     },
     "Campaign Metrics": {
       "prefix": "mcp-campaign",
       "body": [
         "cline.invoke('campaign_metrics', {",
         "  campaignId: \"${1:campaignId}\",",
         "  date: \"${2:2025-08-02}\"",
         "})"
       ]
     }
   }
   ```

6. **Tool Explorer View**
   - Open Command Palette
   - Type "View: Show Cline MCP Explorer"
   - Pin to sidebar for easy access

7. **Result Views**
   - Results appear in dedicated "Cline MCP" output channel
   - Support for JSON preview
   - Integrated with VS Code's problems panel for errors

8. **Features**
   - Tool autocompletion
   - Parameter validation
   - Result formatting
   - History tracking
   - Error diagnostics
   - Integrated documentation

9. **Workspace Integration**
   Create `.cline` folder in workspace:
   ```
   .cline/
   ├── scripts/
   │   ├── daily-check.cline
   │   └── export-metrics.cline
   ├── config.json
   └── snippets.json
   ```

10. **Debug Integration**
    ```json
    // launch.json
    {
      "type": "cline-mcp",
      "request": "launch",
      "name": "Debug MCP Script",
      "script": "${workspaceFolder}/.cline/scripts/daily-check.cline"
    }
    ```

### 6. GPT Function Tools Client

```python
from gpt_function_tools import MCPToolkit

# Initialize the toolkit
toolkit = MCPToolkit(base_url="http://localhost:3000/mcp")

# Register available tools
toolkit.register_tool("health_check")
toolkit.register_tool("campaign_metrics", {
    "campaignId": "string",
    "date": "string"
})

# Use tools
result = toolkit.invoke("health_check")
print(result)

metrics = toolkit.invoke("campaign_metrics", {
    "campaignId": "688c7116542b75e995c8acd2",
    "date": "2025-08-02"
})
```

Installation:
```bash
pip install gpt-function-tools
```

Each of these clients offers different features and integration possibilities:
- Langchain MCP Client: Best for AI agent integration
- OpenAI Function Calling Client: Ideal for GPT function calling
- Auto-GPT MCP Plugin: Perfect for autonomous AI agents
- Node.js Native Client: Great for TypeScript/JavaScript applications
- GPT Function Tools Client: Simplified tool registration and invocation

## Available Tools

### Core Analytics Tools

1. **daily_summary**
   ```typescript
   interface DailySummaryParams {
     date: string; // Format: YYYY-MM-DD
   }
   ```
   Returns comprehensive daily statistics including:
   - Total message volume (incoming and callbacks)
   - Overall success rates
   - Campaign performance metrics
   - Template usage statistics
   - WABA performance metrics
   - Status distribution

2. **campaign_metrics**
   ```typescript
   interface CampaignMetricsParams {
     campaignId: string;
     date: string; // Format: YYYY-MM-DD
   }
   ```
   Returns detailed campaign analysis including:
   - Total message count
   - Status distribution
   - Hour-by-hour volume
   - Success and delivery rates

3. **waba_metrics**
   ```typescript
   interface WabaMetricsParams {
     wabaNumber: string;
     date: string; // Format: YYYY-MM-DD
   }
   ```
   Returns WABA performance metrics including:
   - Total message count
   - Success rate
   - Hourly throughput
   - Template usage stats
   - Campaign list and counts

4. **traffic_metrics**
   ```typescript
   interface TrafficMetricsParams {
     date: string; // Format: YYYY-MM-DD
   }
   ```
   Returns traffic analysis including:
   - Total message volume
   - Peak traffic analysis
   - Hourly distribution
   - Status distribution
   - Top campaigns and WABAs

### Utility Tools

1. **health_check**
   ```typescript
   // No parameters required
   ```
   Returns system health status and log freshness information.

2. **list_dates**
   ```typescript
   // No parameters required
   ```
   Returns available dates for both Callbacks and Incoming logs.

## Response Formats

### Daily Summary Response
```typescript
interface DailySummaryResponse {
  date: string;
  messageVolume: {
    total: number;
    incoming: number;
    callbacks: number;
  };
  successRate: {
    overall: number;  // Percentage
  };
  campaigns: {
    total: number;
    performance: Array<{
      id: string;
      messages: number;
      successRate: number;
    }>;
  };
  templates: Array<{
    name: string;
    usage: number;
    successRate: number;
  }>;
  wabaPerformance: Array<{
    id: string;
    messageCount: number;
  }>;
  statusBreakdown: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
}
```

### WABA Metrics Response
```typescript
interface WabaMetricsResponse {
  wabaNumber: string;
  date: string;
  metrics: {
    totalMessages: number;
    successRate: number;
    throughputPerHour: Array<{
      hour: string;
      count: number;
    }>;
    templates: Array<{
      name: string;
      usage: number;
      successRate: number;
    }>;
    uniqueCampaigns: number;
    campaignList: string[];
  };
}
```

### Traffic Metrics Response
```typescript
interface TrafficMetricsResponse {
  date: string;
  totalVolume: {
    incoming: number;
    callbacks: number;
  };
  peakTraffic: {
    topHours: Array<{
      hour: string;
      total: number;
      incoming: number;
      callbacks: number;
    }>;
    highestVolume: number;
  };
  hourlyBreakdown: Array<{
    hour: string;
    total: number;
    incoming: number;
    callbacks: number;
  }>;
  statusDistribution: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
  topContributors: {
    campaigns: Array<{
      id: string;
      count: number;
    }>;
    wabas: Array<{
      id: string;
      count: number;
    }>;
  };
}
```

## Best Practices

1. **Error Handling**
   ```typescript
   try {
     const result = await client.invoke('campaign_metrics', params);
   } catch (error) {
     if (error.code === 'DATE_NOT_FOUND') {
       // Handle missing date
     }
     // Handle other errors
   }
   ```

2. **Date Management**
   - Always validate dates exist before querying
   - Use YYYY-MM-DD format consistently
   - Check health_check tool for log freshness

3. **Performance Optimization**
   - Use date filters when available
   - Consider time ranges for heavy queries
   - Handle pagination when available

## Security Considerations

1. **Network Security**
   - Use HTTPS in production
   - Implement proper authentication
   - Consider rate limiting

2. **Data Access**
   - Implement role-based access
   - Log all queries
   - Monitor usage patterns

## Example Workflows

### 1. Campaign Analysis
```typescript
// Check available dates
const dates = await client.invoke('list_dates');
const latestDate = dates.callbacksDates[0];

// Get campaign performance
const metrics = await client.invoke('campaign_metrics', {
  campaignId: '688c7116542b75e995c8acd2',
  date: latestDate
});

// Check template usage
const summary = await client.invoke('daily_summary', {
  date: latestDate
});

console.log(`Campaign success rate: ${metrics.metrics.successRate}%`);
console.log(`Top templates:`, summary.templates.slice(0, 3));
```

### 2. WABA Monitoring
```typescript
// Check system health first
const health = await client.invoke('health_check');
if (health.status !== 'healthy') {
  console.warn('System warnings:', health.recommendations);
}

// Check WABA metrics
const wabaMetrics = await client.invoke('waba_metrics', {
  wabaNumber: '15557194666',
  date: '2025-08-02'
});

// Get traffic patterns
const traffic = await client.invoke('traffic_metrics', {
  date: '2025-08-02'
});

// Analyze peak hours
const peakHours = traffic.peakTraffic.topHours;
console.log('Peak traffic hours:', peakHours);
console.log('Templates used:', wabaMetrics.metrics.templates);
```

### 3. Daily Performance Analysis
```python
# Python example for daily analysis
async def analyze_daily_performance(date: str):
    # Get all metrics for the day
    daily = await client.invoke('daily_summary', {'date': date})
    traffic = await client.invoke('traffic_metrics', {'date': date})
    
    # Analyze success rates
    print(f"Overall success rate: {daily['successRate']['overall']}%")
    
    # Check busiest hours
    peak_hours = traffic['peakTraffic']['topHours']
    print(f"Busiest hour: {peak_hours[0]['hour']}:00 with {peak_hours[0]['total']} messages")
    
    # Review template performance
    top_templates = sorted(daily['templates'], key=lambda x: x['usage'], reverse=True)[:5]
    print("Top 5 templates:", [t['name'] for t in top_templates])
    
    # Monitor WABA performance
    for waba in daily['wabaPerformance']:
        print(f"WABA {waba['id']}: {waba['messageCount']} messages")

# Run the analysis
asyncio.run(analyze_daily_performance('2025-08-02'))
```

## Contributing

1. Fork the repository
2. Create your feature branch
3. Add tests for new features
4. Submit a pull request

## License

MIT License
