export const embedScriptCore = `
  function createChatWidget() {
    const widget = document.createElement('div');
    widget.id = 'chatbot-widget';
    widget.innerHTML = \`
      <div id="chatbot-toggle">
        <svg width="24" height="24" viewBox="0 0 24 24">
          <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
        </svg>
      </div>
      <div id="chatbot-container">
        <div id="chatbot-header">Debojit's Assistant</div>
        <div id="chatbot-messages"></div>
        <div id="chatbot-input-container">
          <div style="display: flex; gap: 8px;">
            <input id="chatbot-input" type="text" placeholder="Type a message...">
            <button id="chatbot-send">Send</button>
          </div>
        </div>
      </div>
    \`;

    document.body.appendChild(widget);

    const toggle = document.getElementById('chatbot-toggle');
    const container = document.getElementById('chatbot-container');
    const messages = document.getElementById('chatbot-messages');
    const input = document.getElementById('chatbot-input');
    const sendBtn = document.getElementById('chatbot-send');

    let isOpen = false;
    toggle.addEventListener('click', () => {
      isOpen = !isOpen;
      container.style.display = isOpen ? 'flex' : 'none';
      toggle.style.transform = isOpen ? 'rotate(45deg)' : 'rotate(0deg)';
      if (isOpen && messages.children.length === 0) {
        addMessage('bot', 'Hello! How can I help you today?');
      }
    });

    function addMessage(sender, text, isTyping = false) {
      const messageDiv = document.createElement('div');
      messageDiv.className = \`chatbot-message \${sender}\${isTyping ? ' typing' : ''}\`;
      messageDiv.textContent = text;
      messages.appendChild(messageDiv);
      messages.scrollTop = messages.scrollHeight;
      return messageDiv;
    }

    async function sendMessage(message) {
      addMessage('user', message);
      input.value = '';
      sendBtn.disabled = true;
      const typingMessage = addMessage('bot', 'Thinking...', true);

      try {
        const response = await fetch('https://chat.debojitbanik.com/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message })
        });
        const data = await response.json();
        typingMessage.remove();
        addMessage('bot', data.response || 'Sorry, I received an empty response.');
      } catch {
        typingMessage.remove();
        addMessage('bot', 'Sorry, I encountered an error.');
      } finally {
        sendBtn.disabled = false;
      }
    }

    sendBtn.addEventListener('click', () => {
      const message = input.value.trim();
      if (message) sendMessage(message);
    });
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const message = input.value.trim();
        if (message) sendMessage(message);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createChatWidget);
  } else {
    createChatWidget();
  }
`;
