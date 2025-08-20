import { getHTML } from './getHtml.js';
import { getEmbedScript } from './getEmbedScript.js';
export default {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      
      // Handle CORS for all requests
      const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      };
  
  // Simple non-streaming chat application - no mock stream function needed
  
      if (request.method === 'OPTIONS') {
        return new Response(null, { headers: corsHeaders });
      }
  
      // Serve the chat interface
      if (request.method === 'GET' && url.pathname === '/') {
        return new Response(getHTML(), {
          headers: {
            'Content-Type': 'text/html',
            ...corsHeaders
          }
        });
      }
  
      // Serve the embed script
      if (request.method === 'GET' && url.pathname === '/embed.js') {
        return new Response(getEmbedScript(), {
          headers: {
            'Content-Type': 'application/javascript',
            ...corsHeaders
          }
        });
      }
  
      // Handle chat API endpoint
      if (request.method === 'POST' && url.pathname === '/api/chat') {
        try {
          const { message } = await request.json();
          
          if (!message) {
            return new Response(JSON.stringify({ error: 'Message is required' }), {
              status: 400,
              headers: { 'Content-Type': 'application/json', ...corsHeaders }
            });
          }
  
          // Check if environment variables are set
          if (!env.CLOUDFLARE_ACCOUNT_ID || !env.RAG_MODEL_ID || !env.CLOUDFLARE_API_TOKEN) {
            console.error('Missing environment variables:', {
              hasAccountId: !!env.CLOUDFLARE_ACCOUNT_ID,
              hasRagModelId: !!env.RAG_MODEL_ID,
              hasApiToken: !!env.CLOUDFLARE_API_TOKEN
            });
            
            // Return a mock response for development
            return new Response(JSON.stringify({ 
              response: `I received your message: "${message}". This is a mock response because the RAG API is not configured. Please set up your Cloudflare environment variables (CLOUDFLARE_ACCOUNT_ID, RAG_MODEL_ID, CLOUDFLARE_API_TOKEN) to connect to the real RAG endpoint.`
            }), {
              headers: { 'Content-Type': 'application/json', ...corsHeaders }
            });
          }
  
          const ragUrl = `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/autorag/rags/${env.RAG_MODEL_ID}/ai-search`;
          console.log('Making RAG API call to:', ragUrl);
  
          // Call Cloudflare RAG endpoint (non-streaming)
          const ragResponse = await fetch(ragUrl, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${env.CLOUDFLARE_API_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              query: message,
              stream: false
            })
          });
  
          console.log('RAG API response status:', ragResponse.status);
  
          if (!ragResponse.ok) {
            const errorText = await ragResponse.text();
            console.error('RAG API error details:', errorText);
            
            // Return a mock response for development when API fails
            return new Response(JSON.stringify({ 
              response: `I received your message: "${message}". This is a mock response because the RAG API is not configured or failed. Please set up your Cloudflare environment variables.`
            }), {
              headers: { 'Content-Type': 'application/json', ...corsHeaders }
            });
          }
  
          // Parse the JSON response
          const ragData = await ragResponse.json();
          console.log('RAG API response:', ragData);
  
          // Extract the response message
          let responseMessage = 'Sorry, I received an empty response.';
          
          if (ragData && ragData.result && ragData.result.response) {
            responseMessage = ragData.result.response;
          } else if (ragData && ragData.response) {
            responseMessage = ragData.response;
          } else if (ragData && typeof ragData === 'string') {
            responseMessage = ragData;
          }
  
          return new Response(JSON.stringify({ 
            response: responseMessage 
          }), {
            headers: { 'Content-Type': 'application/json', ...corsHeaders }
          });
  
        } catch (error) {
          console.error('Chat API error:', error);
          
          // Return a mock response for development when everything fails
          return new Response(JSON.stringify({ 
            response: 'Sorry, I encountered an error processing your request. Please try again.'
          }), {
            headers: { 'Content-Type': 'application/json', ...corsHeaders }
          });
        }
      }
  
      return new Response('Not Found', { status: 404, headers: corsHeaders });
    }
  };
  
  
  
  