export const chatScript = `
  class ChatApp {
    constructor() {
      this.chatMessages = document.getElementById('chatMessages');
      this.chatInput = document.getElementById('chatInput');
      this.chatForm = document.getElementById('chatForm');
      this.sendButton = document.getElementById('sendButton');
      this.init();
    }

    init() {
      this.chatForm.addEventListener('submit', (e) => this.handleSubmit(e));
      this.addMessage('bot', 'Hello! How can I help you today?');
    }

    async handleSubmit(e) {
      e.preventDefault();
      const message = this.chatInput.value.trim();
      if (!message) return;
      this.addMessage('user', message);
      this.chatInput.value = '';
      this.setLoading(true);
      try {
        await this.sendMessage(message);
      } catch {
        this.addMessage('bot', 'Sorry, I encountered an error.');
      } finally {
        this.setLoading(false);
      }
    }

    async sendMessage(message) {
      const typingMessage = this.addMessage('bot', 'Thinking...', true);
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message })
        });
        const data = await response.json();
        typingMessage.remove();
        this.addMessage('bot', data.response || 'No response.');
      } catch {
        typingMessage.remove();
        throw new Error();
      }
    }

    addMessage(sender, text, isTyping = false) {
      const div = document.createElement('div');
      div.className = \`message \${sender}\${isTyping ? ' typing' : ''}\`;
      div.textContent = text;
      this.chatMessages.appendChild(div);
      this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
      return div;
    }

    setLoading(loading) {
      this.sendButton.disabled = loading;
      this.chatInput.disabled = loading;
      this.sendButton.textContent = loading ? '...' : 'Send';
    }
  }
  new ChatApp();
`;
