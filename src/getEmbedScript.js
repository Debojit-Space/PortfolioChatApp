import { embedStyles } from "./embedStyles.js";
import { embedScriptCore } from "./embedScriptCore.js";

export function getEmbedScript() {
  return `(function() {
    if (window.ChatbotEmbedded) return;
    window.ChatbotEmbedded = true;

    const style = document.createElement('style');
    style.textContent = \`${embedStyles}\`;
    document.head.appendChild(style);

    ${embedScriptCore}
  })();`;
}
