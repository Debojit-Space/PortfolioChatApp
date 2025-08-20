# Portfolio Chat App with Cloudflare RAG Integration
A chat app powered by llm to know everything about my website.

A simple, responsive chat application that can be deployed as a standalone webpage or embedded into other websites. It integrates with Cloudflare's AutoRAG service to provide intelligent responses.

## Features

- 🚀 **Standalone Chat Interface**: Beautiful, responsive web interface
- 🔧 **Embeddable Widget**: Easy to integrate into any website
- 📱 **Mobile Responsive**: Works perfectly on all device sizes  
- ⚡ **Real-time Streaming**: Streams responses from Cloudflare RAG API
- 🎨 **Modern Design**: Clean, professional UI with smooth animations
- 🌐 **CORS Enabled**: Can be embedded cross-origin

## Project Structure

```
portfolio-chat-app/
├── src/
│   └── index.js          # Main Worker script
├── wrangler.toml         # Cloudflare Worker configuration
├── package.json          # Node.js dependencies and scripts
└── README.md            # This file
```

## Setup Instructions

### 1. Prerequisites

- [Node.js](https://nodejs.org/) installed
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) installed
- Cloudflare account with RAG service access
- Cloudflare API token with appropriate permissions

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Set up your secrets using Wrangler (these won't be stored in your code):

```bash
# Your Cloudflare account ID
wrangler secret put CLOUDFLARE_ACCOUNT_ID

# Your RAG model ID
wrangler secret put RAG_MODEL_ID  

# Your Cloudflare API token
wrangler secret put CLOUDFLARE_API_TOKEN
```

### 4. Local Development

Run the development server:

```bash
npm run dev
```

The chat interface will be available at `http://localhost:8787`

### 5. Deploy to Cloudflare

Deploy to staging:
```bash
npm run deploy
```

Deploy to production:
```bash
npm run deploy:production
```

## Usage

### Standalone Chat Interface

Once deployed, users can access the chat interface directly at your Worker URL:
```
https://your-worker-name.your-subdomain.workers.dev
```

### Embedding in Websites

To embed the chat widget in any website, add this script tag:

```html
<script src="https://your-worker-name.your-subdomain.workers.dev/embed.js"></script>
```

The widget will appear as a floating chat button in the bottom-right corner.

## API Endpoints

- `GET /` - Serves the standalone chat interface
- `GET /embed.js` - Serves the embeddable widget script
- `POST /api/chat` - Chat API endpoint that proxies to Cloudflare RAG

### Chat API Request Format

```json
{
  "message": "Your message here"
}
```

### Chat API Response Format

The API streams responses in Server-Sent Events format:
```
data: {"content": "Response chunk here"}
data: {"content": " continues here"}
```

## Configuration

### Environment Variables

Set these as Wrangler secrets:

- `CLOUDFLARE_ACCOUNT_ID`: Your Cloudflare account ID
- `RAG_MODEL_ID`: The ID of your RAG model
- `CLOUDFLARE_API_TOKEN`: API token with RAG permissions

### Custom Domains

To use a custom domain, uncomment and modify the routes section in `wrangler.toml`:

```toml
[[env.production.routes]]
pattern = "chat.yourdomain.com/*"
```

### Styling Customization

The chat interface styles are embedded in the HTML. You can modify the CSS in the `getHTML()` function in `src/index.js` to match your branding.

## Troubleshooting

### Common Issues

1. **401 Unauthorized**: Check your API token permissions
2. **404 Not Found**: Verify your account ID and RAG model ID
3. **CORS Issues**: The app includes CORS headers, but ensure your domain is allowed

### Debugging

View logs in real-time:
```bash
npm run tail
```

### Testing the RAG Endpoint

You can test your RAG endpoint directly using curl:

```bash
curl -X POST "https://api.cloudflare.com/client/v4/accounts/{account-id}/autorag/rags/{rag-model-id}/ai-search" \
  -H "Authorization: Bearer {api-token}" \
  -H "Content-Type: application/json" \
  -d '{"query": "test message", "stream": true}'
```

## Security Considerations

- API tokens are stored as Wrangler secrets (not in code)
- CORS is enabled for embedding but can be restricted if needed
- No user authentication is implemented (add if required)
- Rate limiting should be considered for production use

## Customization Ideas

- Add user authentication
- Implement rate limiting
- Add chat history storage using KV
- Add file upload support
- Implement typing indicators
- Add message reactions
- Theme customization options

## Support

For issues related to:
- **Cloudflare Workers**: Check [Cloudflare Workers docs](https://developers.cloudflare.com/workers/)
- **RAG API**: Check [Cloudflare AI docs](https://developers.cloudflare.com/ai/)
- **Deployment**: Check [Wrangler docs](https://developers.cloudflare.com/workers/wrangler/)

## License

MIT License - feel free to use and modify as needed.