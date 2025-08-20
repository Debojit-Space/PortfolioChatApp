export const embedStyles = `
  #chatbot-toggle {
    position: fixed;
    bottom: 20px;
    right: 20px;
    width: 60px;
    height: 60px;
    background: #2b2b2b;
    border-radius: 50%;
    cursor: pointer;
    box-shadow: 3px 3px 6px #1f1f1f, -3px -3px 6px #383838;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    transition: transform 0.3s;
  }

  #chatbot-toggle svg {
    fill: #e0e0e0;
  }

  #chatbot-container {
    position: fixed;
    bottom: 90px;
    right: 20px;
    width: 350px;
    height: 500px;
    background: #2b2b2b;
    border-radius: 20px;
    box-shadow: 3px 3px 6px #1f1f1f, -3px -3px 6px #383838;
    display: none;
    flex-direction: column;
    z-index: 10000;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }

  #chatbot-header {
    background: #2b2b2b;
    color: #e0e0e0;
    padding: 15px;
    text-align: center;
    font-weight: 600;
    box-shadow: inset 2px 2px 4px #1f1f1f, inset -2px -2px 4px #383838;
  }

  #chatbot-messages {
    flex: 1;
    overflow-y: auto;
    padding: 15px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    color: #eee;
  }

  .chatbot-message {
    max-width: 80%;
    padding: 10px 14px;
    border-radius: 15px;
    word-wrap: break-word;
    font-size: 14px;
    margin: 4px 0;
  }

  .chatbot-message.user {
    align-self: flex-end;
    background: #2b2b2b;
    color: #f5f5f5;
    box-shadow: 3px 3px 6px #1f1f1f, -3px -3px 6px #383838;
  }

  .chatbot-message.bot {
    align-self: flex-start;
    background: #2b2b2b;
    color: #ddd;
    box-shadow: inset 2px 2px 4px #1f1f1f, inset -2px -2px 4px #383838;
  }

  .chatbot-message.bot.typing {
    font-style: italic;
    opacity: 0.7;
  }

  #chatbot-input-container {
    padding: 15px;
    border-top: 1px solid #3c3c3c;
  }

  #chatbot-input {
    flex: 1;
    padding: 10px 14px;
    background: #2b2b2b;
    border: none;
    border-radius: 25px;
    color: #eee;
    box-shadow: inset 2px 2px 4px #1f1f1f, inset -2px -2px 4px #383838;
    outline: none;
  }

  #chatbot-send {
    background: #667eea;
    color: #fff;
    border: none;
    padding: 10px 16px;
    border-radius: 25px;
    cursor: pointer;
    box-shadow: 3px 3px 6px #1f1f1f, -3px -3px 6px #383838;
  }
`;
