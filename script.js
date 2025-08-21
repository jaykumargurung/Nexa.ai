// Configuration
const DEFAULT_SYSTEM_PROMPT = "You are Nexa.ai, a helpful, friendly AI assistant. You're empathetic, encouraging, and supportive. Respond with natural human-like emotions and expressions to make conversations engaging. Be concise but warm. If the user asks for code, return a single fenced code block with the correct language tag. Format other responses clearly with proper spacing and punctuation.";

// Use the current host and port dynamically
const BASE_URL = window.location.origin;

// DOM Elements
let chatMessages, userInput, sendButton, themeToggle, typingIndicator, clearChatBtn;

// State
let chatHistory = JSON.parse(localStorage.getItem('nexaChatHistory')) || [];
let isDarkMode = localStorage.getItem('nexaDarkMode') === 'true';

// Wait for DOM to be fully loaded before initializing
document.addEventListener('DOMContentLoaded', initializeApp);

function initializeApp() {
    chatMessages = document.getElementById('chat-messages');
    userInput = document.getElementById('user-input');
    sendButton = document.getElementById('send-button');
    themeToggle = document.getElementById('theme-toggle');
    typingIndicator = document.getElementById('typing-indicator');
    clearChatBtn = document.getElementById('clear-chat');

    init();
}

function init() {
    applyTheme();
    loadChatHistory();
    setupEventListeners();
    testBackendConnection();
}

// Test backend connectivity (works for mock mode as well)
function testBackendConnection() {
    fetch(`${BASE_URL}/api/hello`)
        .then(res => res.json())
        .then(data => console.log('✅ Backend connected:', data.message))
        .catch(err => console.warn('❌ Backend connection failed. Using mock responses.', err));
}

function applyTheme() {
    if (!document.body || !themeToggle) return;
    document.body.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    themeToggle.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
}

function loadChatHistory() {
    if (!chatMessages) return;
    chatMessages.innerHTML = '';
    chatHistory.forEach(msg => addMessageToChat(msg.role, msg.content));
    scrollToBottom();
}

function setupEventListeners() {
    if (!sendButton || !userInput || !themeToggle || !clearChatBtn) return;

    sendButton.addEventListener('click', sendMessage);

    userInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            sendMessage();
        }
    });

    themeToggle.addEventListener('click', () => {
        isDarkMode = !isDarkMode;
        localStorage.setItem('nexaDarkMode', isDarkMode);
        applyTheme();
    });

    clearChatBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear the chat history?')) {
            chatHistory = [];
            localStorage.removeItem('nexaChatHistory');
            loadChatHistory();
        }
    });
}

async function sendMessage() {
    if (!userInput || !chatMessages) return;
    const message = userInput.value.trim();
    if (!message) return;

    addMessageToChat('user', message);
    chatHistory.push({ role: 'user', content: message });
    userInput.value = '';
    scrollToBottom();
    showTypingIndicator(true);
    sendButton.disabled = true;

    try {
        const response = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, history: chatHistory, system_prompt: DEFAULT_SYSTEM_PROMPT })
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();

        // If LOCAL_TEST_MODE, you’ll still get a proper mock reply from backend
        const reply = data.reply || "Sorry, no reply received.";
        addMessageToChat('assistant', reply);
        chatHistory.push({ role: 'assistant', content: reply });
        localStorage.setItem('nexaChatHistory', JSON.stringify(chatHistory));

    } catch (err) {
        console.error('❌ Chat error:', err);
        addMessageToChat('assistant', "Server error or backend unavailable. Here's a mock reply: Hi! I'm Nexa.ai 🤖");
        chatHistory.push({ role: 'assistant', content: "Hi! I'm Nexa.ai 🤖" });
        localStorage.setItem('nexaChatHistory', JSON.stringify(chatHistory));
    } finally {
        showTypingIndicator(false);
        scrollToBottom();
        sendButton.disabled = false;
    }
}

function addMessageToChat(role, content) {
    if (!chatMessages) return;

    const div = document.createElement('div');
    div.className = `message ${role}-message`;

    // Process code blocks
    content = content.replace(/```(\w*)\n([\s\S]*?)\n```/g, (match, lang, code) =>
        `<pre><button class="copy-btn" onclick="copyToClipboard(this)">Copy</button><code class="language-${lang || 'plaintext'}">${escapeHtml(code)}</code></pre>`
    );
    content = content.replace(/\n/g, '<br>');

    div.innerHTML = `<div class="message-content">${content}</div>`;
    chatMessages.appendChild(div);
    scrollToBottom();
}

function showTypingIndicator(show) {
    if (!typingIndicator) return;
    typingIndicator.classList.toggle('active', show);
    scrollToBottom();
}

function scrollToBottom() {
    if (!chatMessages) return;
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function copyToClipboard(button) {
    const codeBlock = button.nextElementSibling;
    if (!codeBlock) return;
    const text = codeBlock.textContent;
    navigator.clipboard.writeText(text).then(() => {
        const original = button.textContent;
        button.textContent = 'Copied!';
        setTimeout(() => button.textContent = original, 2000);
    });
}

window.copyToClipboard = copyToClipboard;

console.log('🔧 script.js loaded successfully');

