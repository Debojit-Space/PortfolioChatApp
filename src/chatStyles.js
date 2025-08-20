export const chatStyles = `
  body {
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: #2b2b2b;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #e0e0e0;
  }

  .chat-container {
    background: #2b2b2b;
    border-radius: 20px;
    box-shadow: 3px 3px 6px #1f1f1f, -3px -3px 6px #383838;
    width: 100%;
    max-width: 800px;
    height: 600px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .chat-header {
    padding: 20px;
    text-align: center;
    font-weight: 600;
    font-size: 20px;
    color: #f0f0f0;
    box-shadow: inset 2px 2px 4px #1f1f1f, inset -2px -2px 4px #383838;
  }

  .chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .message {
    max-width: 80%;
    padding: 12px 16px;
    border-radius: 18px;
    font-size: 15px;
  }

  .message.user {
    align-self: flex-end;
    background: #2b2b2b;
    color: #f5f5f5;
    box-shadow: 3px 3px 6px #1f1f1f, -3px -3px 6px #383838;
  }

  .message.bot {
    align-self: flex-start;
    background: #2b2b2b;
    color: #ddd;
    box-shadow: inset 2px 2px 4px #1f1f1f, inset -2px -2px 4px #383838;
  }

  .message.bot.typing {
    font-style: italic;
    opacity: 0.7;
  }

  .chat-input-container {
    padding: 15px;
    box-shadow: inset 2px 2px 4px #1f1f1f, inset -2px -2px 4px #383838;
  }

  .chat-input-form {
    display: flex;
    gap: 10px;
  }

  .chat-input {
    flex: 1;
    padding: 12px 16px;
    border: none;
    border-radius: 25px;
    background: #2b2b2b;
    box-shadow: inset 2px 2px 4px #1f1f1f, inset -2px -2px 4px #383838;
    outline: none;
    font-size: 15px;
    color: #eee;
  }

  .send-button {
    background: #667eea;
    color: #fff;
    border: none;
    padding: 12px 20px;
    border-radius: 25px;
    cursor: pointer;
    font-weight: 600;
    box-shadow: 3px 3px 6px #1f1f1f, -3px -3px 6px #383838;
    transition: transform 0.2s;
  }

  .send-button:hover:not(:disabled) {
    transform: translateY(-2px);
  }

  .send-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;
