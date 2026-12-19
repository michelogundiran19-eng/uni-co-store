/* UNI-CO AI assistant.
 * Sends questions to the same-origin server endpoint. API keys never enter the browser.
 */
(() => {
  const launch = document.getElementById('unicoAiLaunch');
  const panel = document.getElementById('unicoAiPanel');
  const close = document.getElementById('unicoAiClose');
  const form = document.getElementById('unicoAiForm');
  const input = document.getElementById('unicoAiInput');
  const messages = document.getElementById('unicoAiMessages');
  const send = form?.querySelector('button[type="submit"]');
  if (!launch || !panel || !form || !input || !messages) return;

  const history = [];
  let busy = false;
  const addMessage = (text, who = 'assistant') => {
    const node = document.createElement('div');
    node.className = 'unico-ai-message ' + who;
    node.textContent = text;
    messages.append(node);
    messages.scrollTop = messages.scrollHeight;
    return node;
  };
  const setBusy = value => {
    busy = value;
    input.disabled = value;
    if (send) send.disabled = value;
    if (send) send.textContent = value ? '…' : '➤';
  };
  const submit = async raw => {
    const text = String(raw || '').trim();
    if (!text || busy) return;
    addMessage(text, 'user');
    input.value = '';
    const pending = addMessage('UNI-CO AI is thinking…');
    setBusy(true);
    try {
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ message: text, history: history.slice(-8) })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 503 && data.code === 'AI_NOT_CONFIGURED') {
          throw new Error('UNI-CO AI is not connected to its AI provider yet. The website needs the private OPENAI_API_KEY setting before I can answer questions.');
        }
        throw new Error(data.error || 'I could not reach UNI-CO AI just now. Please try again.');
      }
      pending.textContent = data.reply || 'I could not create a reply. Please try again.';
      history.push({ role: 'user', content: text }, { role: 'assistant', content: pending.textContent });
      if (history.length > 12) history.splice(0, history.length - 12);
    } catch (error) {
      pending.textContent = error.message || 'Connection problem. Please try again.';
    } finally {
      setBusy(false);
      input.focus();
    }
  };

  launch.addEventListener('click', () => { panel.hidden = false; input.focus(); });
  close?.addEventListener('click', () => { panel.hidden = true; });
  form.addEventListener('submit', event => { event.preventDefault(); submit(input.value); });
  document.querySelectorAll('[data-ai-prompt]').forEach(button => {
    button.addEventListener('click', () => submit(button.dataset.aiPrompt || ''));
  });
})();
