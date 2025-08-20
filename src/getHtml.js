import { chatStyles } from "./chatStyles.js";
import { chatScript } from "./chatScript.js";

export function getHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Debojit's Chat Assistant</title>
  <style>${chatStyles}</style>
</head>
<body>
  <div class="chat-container">
    <div class="chat-header">Debojit's Chat Assistant</div>
    <div class="chat-messages" id="chatMessages"></div>
    <div class="chat-input-container">
      <form class="chat-input-form" id="chatForm">
        <input type="text" class="chat-input" id="chatInput" placeholder="Type your message..." autocomplete="off">
        <button type="submit" class="send-button" id="sendButton">Send</button>
      </form>
    </div>
  </div>
  <script>${chatScript}</script>
</body>
</html>`;
}
