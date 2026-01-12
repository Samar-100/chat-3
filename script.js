// --- CONFIGURATION ---
const N8N_WEBHOOK_URL = "https://n8n-new.rupeestack.com/webhook/chat-new";
const AUTH_HEADER = "my-super-secret-password-123";

let currentSessionId = "";

// Generate a random ID for memory
function generateSessionId() {
    currentSessionId = "sess_" + Math.random().toString(36).substring(2, 12);
    console.log("New Session ID:", currentSessionId);
}

// Clear UI and generate new ID
function resetChat() {
    if (confirm("Clear chat and start a new session?")) {
        document.getElementById("chatBox").innerHTML = "";
        generateSessionId();
        addMessage("Chat has been reset. How can I help you?", 'bot');
    }
}

async function sendMessage() {
    const inputField = document.getElementById("userInput");
    const chatBox = document.getElementById("chatBox");
    const text = inputField.value.trim();

    if (!text) return;

    // 1. Add User Message to UI
    addMessage(text, 'user');
    inputField.value = "";
    inputField.focus();

    // 2. Show Loading Bubble
    const loadingId = "load-" + Date.now();
    const loadingDiv = document.createElement("div");
    loadingDiv.className = "message bot";
    loadingDiv.id = loadingId;
    loadingDiv.innerHTML = '<div class="message-content">Typing...</div>';
    chatBox.appendChild(loadingDiv);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        // 3. Send to n8n
        const response = await fetch(N8N_WEBHOOK_URL, {
            method: "POST",
            headers: { 
                "Content-Type": "application/json",
                "chat-auth": AUTH_HEADER 
            },
            // We send both 'chatInput' (your current) and 'input' (n8n standard) to be safe
            body: JSON.stringify({ 
                chatInput: text,
                input: text, 
                sessionId: currentSessionId 
            }) 
        });

        const data = await response.json();
        
        // Remove Loading Bubble
        document.getElementById(loadingId)?.remove();

        // 4. Robust Response Handling
        let botResponse = "";
        
        // Standardize: if n8n returns an array, take the first item
        const result = Array.isArray(data) ? data[0] : data;

        if (result && result.output) {
            botResponse = result.output;
        } else if (result && result.text) {
            botResponse = result.text;
        } else if (typeof result === 'string') {
            botResponse = result;
        } else {
            botResponse = "I received the data, but the response format was unexpected.";
            console.log("Check the browser console (F12) to see exactly what n8n sent:", data);
        }

        addMessage(botResponse, 'bot');

    } catch (error) {
        console.error("Error:", error);
        document.getElementById(loadingId)?.remove();
        addMessage("Error: Could not connect to the server.", 'bot');
    }
}

function addMessage(text, sender) {
    const chatBox = document.getElementById("chatBox");
    const msgDiv = document.createElement("div");
    msgDiv.className = `message ${sender}`;
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Create content container to handle newlines
    const contentDiv = document.createElement("div");
    contentDiv.className = "message-content";
    contentDiv.textContent = text; // Securely set text content

    const timeSpan = document.createElement("span");
    timeSpan.className = "time";
    timeSpan.textContent = time;

    msgDiv.appendChild(contentDiv);
    msgDiv.appendChild(timeSpan);
    
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function handleEnter(event) {
    if (event.key === "Enter") sendMessage();
}

// Initialize session on page load
window.onload = () => {
    generateSessionId();
    addMessage("Hello! I'm your assistant. How can I help you today?", 'bot');
};
