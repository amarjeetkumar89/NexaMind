// ==========================================
// MINI AI AGENT - FRONTEND
// Chat ID + History + Rename + Delete
// PDF + Image Attachments
// ==========================================


// ==========================================
// BACKEND
// ==========================================



const BACKEND_URL ="https://nexamind-xlzl.onrender.com";

// ==========================================
// STORAGE KEY
// ==========================================

const STORAGE_KEY =
    "mini_agent_chats";


// ==========================================
// DOM ELEMENTS
// ==========================================

const chatBox =
    document.getElementById("chatBox");

const messageInput =
    document.getElementById(
        "messageInput");
function autoResizeMessageInput() {
    messageInput.style.height = "auto";
    messageInput.style.height =
        Math.min(messageInput.scrollHeight, 160) + "px";
}  
messageInput.addEventListener(
    "input",
    autoResizeMessageInput
);   
   

const sendButton =
    document.getElementById(
        "sendButton"
    );

const newChatButton =
    document.getElementById(
        "newChatButton"
    );
    const mobileMenuButton =
    document.getElementById(
        "mobileMenuButton"
    );

const chatHistory =
    document.getElementById(
        "chatHistory"
    );

const attachmentButton =
    document.getElementById(
        "attachmentButton"
    );
    const voiceButton =
    document.getElementById(
        "voiceButton"
    );
    const voiceLanguage =
    document.getElementById("voiceLanguage");
    const voiceCallModal =
    document.getElementById("voiceCallModal");

const voiceCallMic =
    document.getElementById("voiceCallMic");

const voiceCallStatus =
    document.getElementById("voiceCallStatus");

const voiceCallTranscript =
    document.getElementById("voiceCallTranscript");

const voiceCallClose =
    document.getElementById("voiceCallClose");

const attachmentMenu =
    document.getElementById(
        "attachmentMenu"
    );

const pdfInput =
    document.getElementById(
        "pdfInput"
    );

const imageInput =
    document.getElementById(
        "imageInput"
    );

const uploadPdfOption =
    document.getElementById(
        "uploadPdfOption"
    );

const uploadImageOption =
    document.getElementById(
        "uploadImageOption"
    );

const attachmentStatus =
    document.getElementById(
        "attachmentStatus"
    );


// ==========================================
// CURRENT CHAT
// ==========================================

let currentChatId = null;


// ==========================================
// LOAD CHATS
// ==========================================

function loadChats() {

    try {

        const saved =
            localStorage.getItem(
                STORAGE_KEY
            );

        if (!saved) {
            return [];
        }

        return JSON.parse(saved);

    } catch (error) {

        console.error(
            "Could not load chats:",
            error
        );

        return [];
    }
}


// ==========================================
// SAVE CHATS
// ==========================================

function saveChats(chats) {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(chats)
    );
}


// ==========================================
// CREATE CHAT ID
// ==========================================

function createChatId() {

    if (
        window.crypto &&
        crypto.randomUUID
    ) {

        return crypto.randomUUID();

    }

    return (
        "chat-" +
        Date.now() +
        "-" +
        Math.random()
            .toString(36)
            .substring(2)
    );
}


// ==========================================
// CREATE NEW CHAT OBJECT
// ==========================================

function createNewChatObject() {

    return {

        id: createChatId(),

        title: "New Chat",

        messages: [],

        createdAt:
            new Date().toISOString()
    };
}


// ==========================================
// GET CURRENT CHAT
// ==========================================

function getCurrentChat() {

    const chats =
        loadChats();

    return chats.find(
        chat =>
            chat.id ===
            currentChatId
    );
}


// ==========================================
// UPDATE CURRENT CHAT
// ==========================================

function updateCurrentChat(
    callback
) {

    const chats =
        loadChats();

    const index =
        chats.findIndex(
            chat =>
                chat.id ===
                currentChatId
        );

    if (index === -1) {
        return;
    }

    callback(
        chats[index]
    );

    saveChats(chats);
}
// ==========================================
// UPDATE ANY CHAT BY ID
// ==========================================

function updateChatById(chatId, callback) {

    const chats = loadChats();

    const index = chats.findIndex(
        chat => chat.id === chatId
    );

    if (index === -1) {
        return;
    }

    callback(chats[index]);

    saveChats(chats);
}

// ==========================================
// CREATE FIRST CHAT
// ==========================================

function ensureChatExists() {

    let chats =
        loadChats();

    if (chats.length === 0) {

        const newChat =
            createNewChatObject();

        chats.push(
            newChat
        );

        saveChats(
            chats
        );
    }

    if (!currentChatId) {

        currentChatId =
            chats[0].id;
    }
}


// ==========================================
// RENDER CHAT HISTORY
// ==========================================
function renderChatHistory() {

    const chats =
        loadChats();

    chatHistory.innerHTML = "";


    if (chats.length === 0) {

        const empty =
            document.createElement(
                "div"
            );

        empty.textContent =
            "No chats yet.";

        empty.className =
            "empty-history";

        chatHistory.appendChild(
            empty
        );

        return;
    }


    chats.forEach(
        chat => {

            const item =
                document.createElement(
                    "div"
                );

            item.className =
                "history-item";


            if (
                chat.id ===
                currentChatId
            ) {

                item.classList.add(
                    "active"
                );
            }


            // ==================================
            // CHAT TITLE
            // ==================================

            const title =
                document.createElement(
                    "button"
                );

            title.className =
                "history-title";

            title.textContent =
                chat.title ||
                "New Chat";


            title.addEventListener(
                "click",
                () => {

                    switchChat(
                        chat.id
                    );

                }
            );


            // ==================================
            // THREE DOT BUTTON
            // ==================================

            const menuButton =
                document.createElement(
                    "button"
                );

            menuButton.className =
                "history-menu-button";

            menuButton.textContent =
                "⋮";

            menuButton.title =
                "Chat options";


            menuButton.addEventListener(
                "click",
                event => {

                    event.stopPropagation();

                    showChatOptions(
                        chat.id,
                        item
                    );

                }
            );


            item.appendChild(
                title
            );

            item.appendChild(
                menuButton
            );


            chatHistory.appendChild(
                item
            );

        }
    );
}
// ==========================================
// CHAT OPTIONS
// ==========================================

function showChatOptions(
    chatId,
    item
) {

    // Remove any existing menu
    document
        .querySelectorAll(
            ".chat-options-menu"
        )
        .forEach(
            menu =>
                menu.remove()
        );


    // Create menu
    const menu =
        document.createElement(
            "div"
        );

    menu.className =
        "chat-options-menu";


    // ==================================
    // RENAME
    // ==================================

    const renameButton =
        document.createElement(
            "button"
        );

    renameButton.textContent =
        "✏️ Rename";

    renameButton.addEventListener(
        "click",
        () => {

            renameChat(
                chatId
            );

            menu.remove();

        }
    );


    // ==================================
    // EXPORT
    // ==================================

    const exportButton =
        document.createElement(
            "button"
        );

    exportButton.textContent =
        "📥 Export";

    exportButton.addEventListener(
        "click",
        () => {

            exportChat(
                chatId
            );

            menu.remove();

        }
    );


    // ==================================
    // DELETE
    // ==================================

    const deleteButton =
        document.createElement(
            "button"
        );

    deleteButton.textContent =
        "🗑️ Delete";

    deleteButton.addEventListener(
        "click",
        () => {

            deleteChat(
                chatId
            );

            menu.remove();

        }
    );


    // ==================================
    // ADD BUTTONS TO MENU
    // ==================================

    menu.appendChild(
        renameButton
    );

    menu.appendChild(
        exportButton
    );

    menu.appendChild(
        deleteButton
    );


    // ==================================
    // ADD MENU TO CHAT ITEM
    // ==================================

    item.appendChild(
        menu
    );
}

// ==========================================
// RENAME CHAT
// ==========================================

function renameChat(chatId) {

    const chats = loadChats();

    const chat = chats.find(
        item => item.id === chatId
    );

    if (!chat) {
        return;
    }

    const newTitle = prompt(
        "Enter new chat name:",
        chat.title || "New Chat"
    );

    // User pressed Cancel
    if (newTitle === null) {
        return;
    }

    const trimmedTitle =
        newTitle.trim();

    // Empty name
    if (!trimmedTitle) {
        return;
    }

    // Keep title reasonably short
    chat.title =
        trimmedTitle.substring(0, 60);

    saveChats(chats);

    renderChatHistory();

    console.log(
        "CHAT RENAMED:",
        chatId,
        chat.title
    );
}

// ==========================================
// EXPORT CHAT
// ==========================================

function exportChat(chatId) {

    const chats = loadChats();

    const chat = chats.find(
        item => item.id === chatId
    );

    if (!chat) {
        console.error(
            "Chat not found:",
            chatId
        );
        return;
    }

    const messages =
        chat.messages || [];

    let exportText =
        `NexaMind Chat Export\n`;

    exportText +=
        `Chat: ${chat.title || "New Chat"}\n`;

    exportText +=
        `Date: ${new Date().toLocaleString()}\n`;

    exportText +=
        `========================================\n\n`;

    messages.forEach(
        message => {

            const role =
                message.role === "user"
                    ? "You"
                    : "NexaMind";

            exportText +=
                `${role}:\n`;

            exportText +=
                `${message.content || ""}\n\n`;

            exportText +=
                `----------------------------------------\n\n`;
        }
    );

    const blob =
        new Blob(
            [exportText],
            {
                type: "text/plain"
            }
        );

    const url =
        URL.createObjectURL(blob);

    const link =
        document.createElement("a");

    link.href = url;

    link.download =
        `${chat.title || "NexaMind-Chat"}.txt`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    console.log(
        "CHAT EXPORTED:",
        chatId
    );
}

// ==========================================
// DELETE CHAT
// ==========================================

async function deleteChat(
    chatId
) {

    console.log(
        "DELETE CHAT CLICKED:",
        chatId
    );

    const chats =
        loadChats();

    const chat =
        chats.find(
            item =>
                item.id === chatId
        );

    if (!chat) {
        return;
    }

    const confirmed =
        confirm(
            `Delete "${chat.title || "New Chat"}"?`
        );

    if (!confirmed) {
        return;
    }


    // ==================================
    // REMOVE FROM LOCAL STORAGE FIRST
    // ==================================

    const remainingChats =
        chats.filter(
            item =>
                item.id !== chatId
        );

    saveChats(
        remainingChats
    );


    // ==================================
    // IF CURRENT CHAT WAS DELETED
    // ==================================

    if (
        currentChatId === chatId
    ) {

        currentChatId = null;


        if (
            remainingChats.length > 0
        ) {

            currentChatId =
                remainingChats[0].id;

        } else {

            const newChat =
                createNewChatObject();

            remainingChats.push(
                newChat
            );

            saveChats(
                remainingChats
            );

            currentChatId =
                newChat.id;
        }


        loadCurrentChat();
    }


    // ==================================
    // REFRESH CHAT HISTORY
    // ==================================

    renderChatHistory();


    // ==================================
    // CLEAR BACKEND MEMORY
    // ==================================

    try {

        await fetch(
            `${BACKEND_URL}/chat/${chatId}`,
            {
                method: "DELETE"
            }
        );

    } catch (error) {

        console.error(
            "Could not clear backend chat data:",
            error
        );
    }


    console.log(
        "CHAT DELETED:",
        chatId
    );
}

// ==========================================
// NEW CHAT
// ==========================================

async function createNewChat() {

    // --------------------------------------
    // IMPORTANT:
    // We DO NOT reuse the old chat ID.
    // --------------------------------------

    const newChat =
        createNewChatObject();


    const chats =
        loadChats();


    chats.push(
    newChat
);


    saveChats(
        chats
    );


    currentChatId =
        newChat.id;


    // --------------------------------------
    // Clear UI
    // --------------------------------------

    chatBox.innerHTML = "";

    attachmentStatus.textContent =
        "";


    // --------------------------------------
    // Reset file inputs
    // --------------------------------------

    pdfInput.value = "";

    imageInput.value = "";


    // --------------------------------------
    // Close attachment menu
    // --------------------------------------

    attachmentMenu.hidden =
        true;


    // --------------------------------------
    // Render
    // --------------------------------------

    renderChatHistory();


    messageInput.focus();
    closeMobileSidebar();
     
}


// ==========================================
// SWITCH CHAT
// ==========================================

function switchChat(
    chatId
) {

    if (
        chatId ===
        currentChatId
    ) {
        return;
    }


    currentChatId =
        chatId;


    attachmentStatus.textContent =
        "";


    pdfInput.value = "";

    imageInput.value = "";


    attachmentMenu.hidden =
        true;


    loadCurrentChat();


    renderChatHistory();


    messageInput.focus();
    closeMobileSidebar();
}
// ==========================================
// MOBILE SIDEBAR
// ==========================================

function closeMobileSidebar() {

    document.body.classList.remove(
        "sidebar-open"
    );
}


if (mobileMenuButton) {

    mobileMenuButton.addEventListener(
        "click",
        () => {

            document.body.classList.toggle(
                "sidebar-open"
            );

        }
    );

}
// ==========================================
// ATTACH SUGGESTION BUTTON LISTENERS
// ==========================================

function attachSuggestionListeners() {

    document
        .querySelectorAll(".suggestion")
        .forEach(button => {

            // Prevent duplicate event listeners
            if (
                button.dataset.bound === "true"
            ) {
                return;
            }

            button.dataset.bound = "true";

            button.addEventListener(
                "click",
                () => {

                    messageInput.value =
                        button.dataset.prompt || "";

                    messageInput.focus();
                   

                }
            );

        });
}
// ==========================================
// SHOW WELCOME SCREEN IF CHAT IS EMPTY
// ==========================================

function showWelcomeScreenIfEmpty() {

    // Do not add another welcome screen
    // if something is already present.
    if (chatBox.children.length > 0) {
        return;
    }


    const welcomeScreen =
        document.createElement("div");


    welcomeScreen.id =
        "welcomeScreen";


    welcomeScreen.className =
        "welcome-screen";


    welcomeScreen.innerHTML = `

        <div class="welcome-icon">
            A
        </div>

        <div class="welcome-eyebrow">
            ✦ MULTIMODAL AI ASSISTANT
        </div>

        <h2>
            Meet NexaMind
        </h2>

        <p>
            Your intelligent personal assistant for
            conversations, documents, images, tools and voice.
        </p>

        <div class="suggestions">

            <button
                class="suggestion"
                data-prompt="Explain a concept to me"
            >
                <span class="suggestion-icon">
                    ✦
                </span>

                <span class="suggestion-content">

                    <strong class="suggestion-title">
                        Explain a concept
                    </strong>

                    <small class="suggestion-description">
                        Learn difficult topics in simple language
                    </small>

                </span>
            </button>


            <button
                class="suggestion"
                data-prompt="Help me with coding"
            >
                <span class="suggestion-icon">
                    &lt;/&gt;
                </span>

                <span class="suggestion-content">

                    <strong class="suggestion-title">
                        Help with coding
                    </strong>

                    <small class="suggestion-description">
                        Debug, explain or improve your code
                    </small>

                </span>
            </button>


            <button
                class="suggestion"
                data-prompt="Summarize my PDF"
            >
                <span class="suggestion-icon">
                    📄
                </span>

                <span class="suggestion-content">

                    <strong class="suggestion-title">
                        Analyze a PDF
                    </strong>

                    <small class="suggestion-description">
                        Ask questions from your documents
                    </small>

                </span>
            </button>


            <button
                class="suggestion"
                data-prompt="Explain this image"
            >
                <span class="suggestion-icon">
                    🖼️
                </span>

                <span class="suggestion-content">

                    <strong class="suggestion-title">
                        Understand an image
                    </strong>

                    <small class="suggestion-description">
                        Analyze screenshots, diagrams and images
                    </small>

                </span>
            </button>


            <button
                class="suggestion"
                data-prompt="Calculate 4567 × 89 + 1234"
            >
                <span class="suggestion-icon">
                    🧮
                </span>

                <span class="suggestion-content">

                    <strong class="suggestion-title">
                        Calculate
                    </strong>

                    <small class="suggestion-description">
                        Solve mathematical calculations instantly
                    </small>

                </span>
            </button>


            <button
                class="suggestion"
                data-prompt="What is the current weather in Lucknow?"
            >
                <span class="suggestion-icon">
                    🌤️
                </span>

                <span class="suggestion-content">

                    <strong class="suggestion-title">
                        Check the weather
                    </strong>

                    <small class="suggestion-description">
                        Get current weather information
                    </small>

                </span>
            </button>

        </div>


        <div class="welcome-features">

            <span>💬 Chat</span>
            <span>📚 RAG</span>
            <span>🖼️ Vision</span>
            <span>🎙️ Voice</span>
            <span>🧠 Memory</span>
            <span>🔧 Tools</span>

        </div>

    `;


    chatBox.appendChild(
        welcomeScreen
    );


    // Attach click events to the new cards
    attachSuggestionListeners();
}
// ==========================================
// LOAD CURRENT CHAT
// ==========================================

// ==========================================
// LOAD CURRENT CHAT
// ==========================================
// ==========================================
// LOAD CURRENT CHAT
// ==========================================
function loadCurrentChat() {

    const chat =
        getCurrentChat();

    chatBox.innerHTML = "";

    if (!chat) {
        showWelcomeScreenIfEmpty();
        return;
    }

    chat.messages.forEach(
        message => {

            addMessageToUI(
                message.role,
                message.content
            );

        }
    );

    showWelcomeScreenIfEmpty();
}
// ==========================================
// FORMAT NexaMind RESPONSE
// ==========================================

function formatMessage(text) {
    console.log("NexaMind RAW TEXT:", text);

    const cleanText = text.replace(/\\([*#._|`-])/g, "$1");

    const escaped = cleanText
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const lines = escaped.split(/\r?\n/);

    function isTableSeparator(line) {
        return /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/.test(line);
    }

    function splitTableRow(row) {
        row = row.trim();

        if (row.startsWith("|")) {
            row = row.substring(1);
        }

        if (row.endsWith("|")) {
            row = row.substring(0, row.length - 1);
        }

        return row.split("|").map(cell => cell.trim());
    }

    function renderTable(tableLines) {
        if (tableLines.length < 2) {
            return null;
        }

        if (!isTableSeparator(tableLines[1])) {
            return null;
        }

        const headers = splitTableRow(tableLines[0]);

        let tableHtml = "<table><thead><tr>";

        headers.forEach(header => {
            tableHtml += `<th>${inlineMarkdown(header)}</th>`;
        });

        tableHtml += "</tr></thead><tbody>";

        for (let i = 2; i < tableLines.length; i++) {
            const row = splitTableRow(tableLines[i]);

            tableHtml += "<tr>";

            headers.forEach((_, index) => {
                const cell = row[index] || "";
                tableHtml += `<td>${inlineMarkdown(cell)}</td>`;
            });

            tableHtml += "</tr>";
        }

        tableHtml += "</tbody></table>";

        return tableHtml;
    }

    let inCodeBlock = false;
    let html = "";
    let inUl = false;
    let inOl = false;

    function closeLists() {
        if (inUl) {
            html += "</ul>";
            inUl = false;
        }

        if (inOl) {
            html += "</ol>";
            inOl = false;
        }
    }

    function inlineMarkdown(line) {
        return line
            .replace(
                /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
                '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
            )

            .replace(/\*\*\*(.*?)\*\*\*/g, "<strong><em>$1</em></strong>")

            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")

            .replace(/\*(.*?)\*/g, "<em>$1</em>")

            .replace(/__(.*?)__/g, "<strong>$1</strong>")

            .replace(/_(.*?)_/g, "<em>$1</em>");
    }

    for (let i = 0; i < lines.length; i++) {

        const line = lines[i];

        // =========================
        // MARKDOWN TABLE
        // =========================

        if (
            i + 1 < lines.length &&
            isTableSeparator(lines[i + 1])
        ) {
            const tableLines = [line, lines[i + 1]];

            let j = i + 2;

            while (
                j < lines.length &&
                lines[j].trim() !== "" &&
                lines[j].includes("|")
            ) {
                tableLines.push(lines[j]);
                j++;
            }

            const tableHtml = renderTable(tableLines);

            if (tableHtml) {
                closeLists();

                html += tableHtml;

                i = j - 1;

                continue;
            }
        }

        // =========================
        // CODE BLOCK
        // =========================

        if (line.trim().startsWith("```")) {

            closeLists();

            if (!inCodeBlock) {
                inCodeBlock = true;
                html += "<pre><code>";
            } else {
                inCodeBlock = false;
                html += "</code></pre>";
            }

            continue;
        }

        if (inCodeBlock) {
            html += line + "\n";
            continue;
        }

        // =========================
        // EMPTY LINE
        // =========================

        if (line.trim() === "") {
            closeLists();
            html += "<br>";
            continue;
        }

        // =========================
        // HEADINGS
        // =========================

        if (/^### (.*)$/.test(line)) {
            closeLists();

            html += `<h3>${inlineMarkdown(
                line.replace(/^### /, "")
            )}</h3>`;

            continue;
        }

        if (/^## (.*)$/.test(line)) {
            closeLists();

            html += `<h2>${inlineMarkdown(
                line.replace(/^## /, "")
            )}</h2>`;

            continue;
        }

        if (/^# (.*)$/.test(line)) {
            closeLists();

            html += `<h1>${inlineMarkdown(
                line.replace(/^# /, "")
            )}</h1>`;

            continue;
        }

        // =========================
        // HORIZONTAL LINE
        // =========================

        if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) {
            closeLists();

            html += "<hr>";

            continue;
        }

        // =========================
        // NUMBERED LIST
        // =========================

        const numberedMatch = line.match(
            /^\s*\d+\.\s+(.*)$/
        );

        if (numberedMatch) {

            if (!inOl) {
                closeLists();

                html += "<ol>";

                inOl = true;
            }

            html += `<li>${inlineMarkdown(
                numberedMatch[1]
            )}</li>`;

            continue;
        }

        // =========================
        // BULLET LIST
        // =========================

        const bulletMatch = line.match(
            /^\s*[*-]\s+(.*)$/
        );

        if (bulletMatch) {

            if (!inUl) {
                closeLists();

                html += "<ul>";

                inUl = true;
            }

            html += `<li>${inlineMarkdown(
                bulletMatch[1]
            )}</li>`;

            continue;
        }

        // =========================
        // NORMAL TEXT
        // =========================

        closeLists();

        html += `<div>${inlineMarkdown(line)}</div>`;
    }

    closeLists();

    return html;
}
// ==========================================
// ADD MESSAGE TO UI
// ==========================================

function addMessageToUI(
    role,
    content,
    retryQuestion = null
) {

    const message =
        document.createElement(
            "div"
        );

    message.className =
        role === "user"
            ? "message user-message"
            : "message bot-message";


    // ==========================================
    // MESSAGE CONTENT
    // ==========================================

    if (role === "user") {

        message.innerHTML =
            content;

    }


    if (role === "assistant") {

        message.innerHTML =
            formatMessage(content);


        // ==========================================
        // ACTION BUTTONS
        // ==========================================

        const actions =
            document.createElement(
                "div"
            );

        actions.className =
            "message-actions";


        // ==========================================
        // COPY BUTTON
        // ==========================================

        const copyButton =
            document.createElement(
                "button"
            );

        copyButton.textContent =
            "📋";

        copyButton.title =
            "Copy response";

        copyButton.className =
            "copy-button";


        copyButton.addEventListener(
            "click",
            async () => {

                try {

                    await navigator.clipboard.writeText(
                        content
                    );

                    copyButton.textContent =
                        "✓";

                    copyButton.title =
                        "Copied!";

                    setTimeout(
                        () => {

                            copyButton.textContent =
                                "📋";

                            copyButton.title =
                                "Copy response";

                        },
                        1500
                    );

                } catch (error) {

                    console.error(
                        "Copy failed:",
                        error
                    );

                    copyButton.textContent =
                        "❌";

                }

            }
        );


        actions.appendChild(
            copyButton
        );


        // ==========================================
        // SPEAKER BUTTON
        // ==========================================

        const speakerButton =
    document.createElement(
        "button"
    );

speakerButton.textContent =
    "🔊";

speakerButton.title =
    "Listen to NexaMind";

speakerButton.className =
    "speaker-button";

speakerButton.addEventListener(
    "click",
    () => {

        // Same response ka button dobara click hua
        if (
            activeSpeakerButton === speakerButton &&
            window.speechSynthesis.speaking
        ) {
            stopNexaMindSpeech();
            return;
        }

        // Kisi doosre response ki speech chal rahi hai
        if (
            window.speechSynthesis.speaking
        ) {
            stopNexaMindSpeech();
        }

        // Is response ko speak karo
        speakNexaMind(
            content,
            speakerButton
        );
    }
);

actions.appendChild(
    speakerButton
);
        // ==========================================
        // RETRY BUTTON
        // ==========================================

        if (retryQuestion) {

            const retryButton =
                document.createElement(
                    "button"
                );

            retryButton.textContent =
                "🔄";

            retryButton.title =
                "Retry";

            retryButton.className =
                "retry-button";


            retryButton.addEventListener(
                "click",
                () => {

                    sendMessage(
                        true,
                        retryQuestion
                    );

                }
            );


            actions.appendChild(
                retryButton
            );

        }


        message.appendChild(
            actions
        );

    }


    // ==========================================
    // MESSAGE TIME
    // ==========================================

    const time =
        document.createElement(
            "span"
        );

    time.className =
        "message-time";

    time.textContent =
        new Date().toLocaleTimeString(
            [],
            {
                hour: "numeric",
                minute: "2-digit"
            }
        );


    message.appendChild(
        time
    );


    // ==========================================
    // ADD MESSAGE TO CHAT
    // ==========================================

    chatBox.appendChild(
        message
    );

    chatBox.scrollTop =
        chatBox.scrollHeight;
}
// ==========================================
// SHOW THINKING
// ==========================================

function showThinking() {

    removeThinking();

    const thinking =
        document.createElement("div");

    thinking.id =
        "thinkingMessage";

    thinking.className =
        "message bot-message";

    thinking.innerHTML = `
    <span class="thinking-text">NexaMind is thinking</span>
    <span class="thinking-dots">
        <span>.</span>
        <span>.</span>
        <span>.</span>
    </span>
`;

    chatBox.appendChild(
        thinking
    );

    chatBox.scrollTop =
        chatBox.scrollHeight;
}

// ==========================================
// REMOVE THINKING
// ==========================================

function removeThinking() {

    const thinking =
        document.getElementById(
            "thinkingMessage"
        );


    if (thinking) {

        thinking.remove();
    }
}
// ==========================================
// GENERATE AUTOMATIC CHAT TITLE
// ==========================================

function generateChatTitle(question) {

    let title = question
        .replace(/\s+/g, " ")
        .trim();

    // Remove unnecessary question marks / punctuation
    title = title.replace(/^[\s?!]+|[\s?!]+$/g, "");

    // Keep sidebar title short
    const maxLength = 42;

    if (title.length > maxLength) {
        title =
            title.substring(0, maxLength).trim() +
            "...";
    }

    return title || "New Chat";
}
// ==========================================
// SAVE MESSAGE
// ==========================================

function saveMessage(
    role,
    content
) {

    updateCurrentChat(
        chat => {

            chat.messages.push({

                role:
                    role,

                content:
                    content,

                timestamp:
                    new Date()
                        .toISOString()

            });

        }
    );

    renderChatHistory();
}

// ==========================================
// SEND MESSAGE
// ==========================================

async function sendMessage(
    isRetry = false,
    retryQuestion = null
) {
    console.log("SEND MESSAGE FUNCTION CALLED");
    // ==========================================
    // GET QUESTION
    // ==========================================

    const question =
    isRetry
        ? retryQuestion
        : messageInput.value.trim();



if (!question) {
    console.log("QUESTION EMPTY");
    return;
}

console.log("QUESTION READY:", question);

    // ==========================================
    // ENSURE CHAT EXISTS
    // ==========================================

    if (!currentChatId) {
        ensureChatExists();
    }

    // ==========================================
    // LOCK CHAT ID
    // ==========================================

    const requestChatId =
        currentChatId;

    console.log(
        "REQUEST STARTED IN CHAT:",
        requestChatId
    );

    // ==========================================
    // GET CURRENT CHAT
    // ==========================================

    let chats =
        loadChats();

    let requestChat =
        chats.find(
            chat =>
                chat.id ===
                requestChatId
        );

    // ==========================================
    // RETRY:
    // REMOVE PREVIOUS ERROR MESSAGE
    // ==========================================

    if (
        isRetry &&
        requestChat
    ) {
        requestChat.messages =
            requestChat.messages.filter(
                message =>
                    !(
                        message.role ===
                            "assistant" &&
                        message.content &&
                        (
                            message.content.includes(
                                "Sorry, something went wrong."
                            ) ||
                            message.content.includes(
                                "NexaMind is temporarily unavailable"
                            ) ||
                            message.content.includes(
                                "NexaMind's backend is temporarily unavailable"
                            ) ||
                            message.content.includes(
                                "I couldn't connect to NexaMind's backend"
                            )
                        )
                    )
            );

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(chats)
        );
    }

    // ==========================================
    // GET HISTORY AFTER RETRY CLEANUP
    // ==========================================

    chats =
        loadChats();

    requestChat =
        chats.find(
            chat =>
                chat.id ===
                requestChatId
        );

    const history =
        requestChat
            ? requestChat.messages
            : [];

    // ==========================================
    // NORMAL MESSAGE
    // SAVE USER MESSAGE
    // ==========================================

    if (!isRetry) {

        updateChatById(
            requestChatId,
            chat => {

                // ==========================================
                // AUTO CHAT TITLE
                // ==========================================

                if (
                    !chat.title ||
                    chat.title === "New Chat"
                ) {
                    chat.title =
                        generateChatTitle(
                            question
                        );
                }

                // ==========================================
                // SAVE USER MESSAGE
                // ==========================================

                chat.messages.push({
                    role: "user",
                    content: question,
                    timestamp:
                        new Date().toISOString()
                });
            }
        );

        // ==========================================
        // UPDATE SIDEBAR IMMEDIATELY
        // ==========================================

        renderChatHistory();

        // ==========================================
        // SHOW USER MESSAGE
        // ==========================================

        addMessageToUI(
            "user",
            question
        );

        // ==========================================
        // CLEAR INPUT
        // ==========================================

        messageInput.value = "";

    } else {

        // ==========================================
        // RETRY
        // REMOVE OLD THINKING
        // ==========================================

        removeThinking();
    }

    // ==========================================
    // SHOW THINKING
    // ==========================================

    showThinking();

    // ==========================================
    // SEND REQUEST
    // ==========================================

    try {

        const response =
            await fetch(
                `${BACKEND_URL}/chat/stream`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        chat_id:
                            requestChatId,

                        message:
                            question,

                        history:
                            history
                    })
                }
            );

        

        // ==========================================
        // HANDLE HTTP ERRORS
        // ==========================================

        // ==========================================
// HANDLE HTTP ERRORS
// ==========================================

if (!response.ok) {

    let errorMessage =
        "The message could not be sent.";

    try {
        const data =
            await response.json();

        errorMessage =
            data.detail ||
            errorMessage;

    } catch (error) {

        console.log(
            "Could not read error response."
        );
    }

    const error =
        new Error(
            errorMessage
        );

    error.status =
        response.status;

    throw error;
}

// ==========================================
// CHECK STREAMING RESPONSE
// ==========================================

if (!response.body) {

    throw new Error(
        "Streaming is not supported by the backend response."
    );
}

// ==========================================
// REMOVE THINKING
// ==========================================

if (
    currentChatId ===
    requestChatId
) {
    removeThinking();
}

// ==========================================
// CREATE LIVE AI MESSAGE
// ==========================================

const message =
    document.createElement("div");

message.className =
    "message bot-message";

chatBox.appendChild(
    message
);

chatBox.scrollTop =
    chatBox.scrollHeight;

// ==========================================
// READ STREAM
// ==========================================

const reader =
    response.body.getReader();

const decoder =
    new TextDecoder("utf-8");

let answer = "";

while (true) {

    const {
        value,
        done
    } = await reader.read();

    if (done) {
        break;
    }

    const chunk =
        decoder.decode(
            value,
            {
                stream: true
            }
        );

    answer += chunk;

    message.innerHTML =
        formatMessage(answer);

    chatBox.scrollTop =
        chatBox.scrollHeight;
}

// Flush decoder
answer +=
    decoder.decode();

// ==========================================
// EMPTY RESPONSE CHECK
// ==========================================

if (!answer.trim()) {

    answer =
        "I could not generate a response.";

    message.innerHTML =
        formatMessage(answer);
}

// ==========================================
// SAVE AI RESPONSE
// ==========================================

updateChatById(
    requestChatId,
    chat => {

        chat.messages.push({
            role: "assistant",
            content: answer,
            timestamp:
                new Date().toISOString()
        });
    }
);

// ==========================================
// REFRESH CHAT HISTORY
// ==========================================

renderChatHistory();

// ==========================================
// REPLACE LIVE MESSAGE
// ==========================================

// ==========================================
// FINALIZE LIVE AI MESSAGE
// ==========================================

if (
    currentChatId ===
    requestChatId
) {
    message.innerHTML =
        formatMessage(answer);

    if (voiceModeActive) {
        speakNexaMind(answer);
    }
}

}catch (error) {

        console.error(
            "Chat error:",
            error
        );

        // ==========================================
        // REMOVE THINKING
        // ==========================================

        if (
            currentChatId ===
            requestChatId
        ) {
            removeThinking();
        }

        // ==========================================
        // ERROR MESSAGE
        // ==========================================

        let errorMessage =
            "Sorry, something went wrong.";

        if (
            error.status ===
            429
        ) {

            errorMessage =
                "⚠️ NexaMind is temporarily unavailable because the free AI usage limit has been reached. Please try again later.";

        } else if (
            error.status === 500 ||
            error.status === 502 ||
            error.status === 503
        ) {

            errorMessage =
                "🔴 NexaMind's backend is temporarily unavailable. Please make sure the backend is running and try again.";

        } else if (
            error instanceof TypeError
        ) {

            errorMessage =
                "Sorry we can't respond right now. Please check your internet connection and try again.";
        } else if ( 
            error.message 
        ) { 
 
            errorMessage = 
                `⚠️ ${error.message}`; 
        } 
 
        // ========================================== 
        // SAVE ERROR 
        // ========================================== 
 
        updateChatById( 
            requestChatId, 
            chat => { 
 
                chat.messages.push({ 
                    role: "assistant", 
                    content: errorMessage, 
                    timestamp: 
                        new Date().toISOString() 
                }); 
            } 
        ); 
 
        // ========================================== 
        // REFRESH CHAT HISTORY 
        // ========================================== 
 
        renderChatHistory(); 
 
        // ========================================== 
        // SHOW ERROR + RETRY 
        // ========================================== 
 
        if ( 
            currentChatId === 
            requestChatId 
        ) { 
 
            addMessageToUI( 
                "assistant", 
                errorMessage, 
                question 
            ); 
        } 
    } 
} 
// ========================================== 
// UPLOAD FILE 
// ========================================== 
 
async function uploadAttachment(file) { 
 
    if (!file) { 
        return; 
    } 
 
    if (!currentChatId) { 
        ensureChatExists(); 
    } 
 
    // Lock the chat where the file was selected 
    const uploadChatId = currentChatId; 
 
    console.log( 
        "UPLOAD STARTED IN CHAT:", 
        uploadChatId 
    ); 
 
    attachmentStatus.textContent = 
        `Uploading ${file.name}...`; 
 
    try { 
 
        const formData = 
            new FormData(); 
 
        formData.append( 
            "chat_id", 
            uploadChatId 
        ); 
 
        formData.append( 
            "file", 
            file 
        ); 
 
        const response = 
            await fetch( 
                `${BACKEND_URL}/upload-attachment`, 
                { 
                    method: "POST", 
                    body: formData 
                } 
            ); 
        const data = await response.json();
         
        if (!response.ok) { 
            throw new Error( 
                data.detail || 
                "Upload failed." 
            ); 
        } 
 
        console.log( 
            "UPLOAD COMPLETED FOR CHAT:", 
            uploadChatId 
        ); 
 
        if ( 
            currentChatId === 
            uploadChatId 
        ) { 
            attachmentStatus.textContent = 
                `✅ ${data.filename} uploaded successfully`; 
        } 
 
        
 
    } catch (error) { 
 
        console.error( 
            "Upload error:", 
            error 
        ); 
 
        if ( 
            currentChatId === 
            uploadChatId 
        ) { 
            attachmentStatus.textContent = 
                `❌ ${error.message}`; 
        } 
    } 
} 
 
 
// ========================================== 
// SAVE ATTACHMENT EVENT 
// ========================================== 
 
function saveAttachmentMessage( 
    chatId, 
    filename, 
    contentType 
) { 
 
    updateChatById( 
        chatId, 
        chat => { 
 
            chat.messages.push({ 
 
                role: "system", 
 
                content: 
                    `📎 Uploaded: ${filename}`, 
 
                attachment: 
                    true, 
 
                contentType: 
                    contentType, 
 
                timestamp: 
                    new Date() 
                        .toISOString() 
            }); 
        } 
    ); 
 
    renderChatHistory(); 
 
    if ( 
        currentChatId === 
        chatId 
    ) { 
        loadCurrentChat(); 
    } 
} 
 
 
// ========================================== 
// PLUS BUTTON 
// ========================================== 
 
 
// ========================================== 
// PLUS BUTTON 
// ========================================== 
 
attachmentButton.addEventListener( 
    "click", 
    event => { 
 
        event.stopPropagation(); 
 
 
        attachmentMenu.hidden = 
            !attachmentMenu.hidden; 
 
    } 
); 
 
 
// ========================================== 
// CLOSE MENU OUTSIDE 
// ========================================== 
 
document.addEventListener( 
    "click", 
    event => { 
 
        if ( 
            !attachmentMenu.contains( 
                event.target 
            ) && 
            event.target !== 
                attachmentButton 
        ) { 
 
            attachmentMenu.hidden = 
                true; 
        } 
 
    } 
); 
 
 
// ========================================== 
// PDF OPTION 
// ========================================== 
 
uploadPdfOption.addEventListener( 
    "click", 
    event => { 
 
        event.stopPropagation(); 
 
        attachmentMenu.hidden = 
            true; 
 
        pdfInput.click(); 
 
    } 
); 
 
 
// ========================================== 
// IMAGE OPTION 
// ========================================== 
 
uploadImageOption.addEventListener( 
    "click", 
    event => { 
 
        event.stopPropagation(); 
 
        attachmentMenu.hidden = 
            true; 
 
        imageInput.click(); 
 
    } 
); 
 
 
// ========================================== 
// PDF SELECTED 
// ========================================== 
 
pdfInput.addEventListener( 
    "change", 
    async () => { 
 
        const file = 
            pdfInput.files[0]; 
 
 
        if (!file) { 
            return; 
        } 
 
 
        await uploadAttachment( 
            file 
        ); 
 
 
        pdfInput.value = 
            ""; 
 
    } 
); 
 
 
// ========================================== 
// IMAGE SELECTED 
// ========================================== 
 
imageInput.addEventListener( 
    "change", 
    async () => { 
 
        const file = 
            imageInput.files[0]; 
 
 
        if (!file) { 
            return; 
        } 
 
 
        await uploadAttachment( 
            file 
        ); 
 
 
        imageInput.value = 
            ""; 
 
    } 
); 
 
 
// ========================================== 
// SEND BUTTON 
// ========================================== 
 
sendButton.addEventListener(
    "click",
    () => {
        sendMessage();
    }
);
 
// ========================================== 
// ENTER KEY 
// ========================================== 
 
messageInput.addEventListener( 
    "keydown", 
    event => { 
 
        if (event.key !== "Enter") { 
            return; 
        } 
 
        // Shift + Enter = new line 
        if (event.shiftKey) { 
            return; 
        } 
 
        // Enter = send message 
        event.preventDefault(); 
 
        sendMessage(); 
    } 
); 
 
 
// ========================================== 
// NEW CHAT BUTTON 
// ========================================== 
 
newChatButton.addEventListener( 
    "click", 
    createNewChat 
); 
 
 
// ========================================== 
// INITIALIZE 
// ========================================== 
 
function initializeApp() { 
 
    ensureChatExists(); 
 
    renderChatHistory(); 
 
    loadCurrentChat(); 
 
    messageInput.focus(); 
} 
 
 
initializeApp(); 
// ========================================== 
// NexaMind - Dark / Light Theme 
// ========================================== 
 
const themeButton = 
    document.getElementById("themeButton"); 
 
const mobileThemeButton = 
    document.getElementById( 
        "mobileThemeButton" 
    ); 
 
const themeIcon = 
    document.getElementById("themeIcon"); 
 
const themeText = 
    document.getElementById("themeText"); 
 
const THEME_KEY = 
    "NexaMind_theme"; 
 
function applyTheme(theme) { 
 
    if (theme === "dark") { 
 
        document.body.classList.add( 
            "dark-theme" 
        ); 
 
        if (themeIcon) { 
            themeIcon.textContent = "🌙"; 
        } 
 
        if (themeText) { 
            themeText.textContent = 
                "Dark mode"; 
        } 
 
        if (mobileThemeButton) { 
            mobileThemeButton.textContent = 
                "🌙"; 
        } 
 
    } else { 
 
        document.body.classList.remove( 
            "dark-theme" 
        ); 
 
        if (themeIcon) { 
            themeIcon.textContent = "☀️"; 
        } 
 
        if (themeText) { 
            themeText.textContent = 
                "Light mode"; 
        } 
 
        if (mobileThemeButton) { 
            mobileThemeButton.textContent = 
                "☀️"; 
        } 
    } 
 
    localStorage.setItem( 
        THEME_KEY, 
        theme 
    ); 
} 
 
 
function toggleTheme() { 
 
    const isDark = 
        document.body.classList.contains( 
            "dark-theme" 
        ); 
 
    applyTheme( 
        isDark 
            ? "light" 
            : "dark" 
    ); 
} 
 
 
if (themeButton) { 
 
    themeButton.addEventListener( 
        "click", 
        toggleTheme 
    ); 
} 
 
 
if (mobileThemeButton) { 
 
    mobileThemeButton.addEventListener( 
        "click", 
        toggleTheme 
    ); 
} 
 
 
const savedTheme = 
    localStorage.getItem( 
        THEME_KEY 
    ); 
 
if (savedTheme) { 
 
    applyTheme( 
        savedTheme 
    ); 
 
} else { 
 
    applyTheme("light"); 
 
} 
// ========================================== 
// NexaMind - Live Voice Mode State 
// ========================================== 

let voiceModeActive = false;
let voiceModeProcessing = false;
let pendingVoiceText = "";

// ========================================== 
// NexaMind - Voice Input 
// ========================================== 

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let startLiveVoiceListening = null;

if (SpeechRecognition && voiceButton) {

    const recognition = new SpeechRecognition();

    recognition.lang = voiceLanguage.value;
    recognition.continuous = true;
    recognition.interimResults = true;

    startLiveVoiceListening = function () {
        if (!voiceModeActive) {
            return;
        }

        setTimeout(() => {
            if (!voiceModeActive) {
                return;
            }

            try {
                recognition.start();
                voiceButton.textContent = "🔴";
                voiceButton.title = "NexaMind is listening";
                voiceCallStatus.textContent = "Listening...";
                voiceCallMic.classList.remove("speaking");
                voiceCallMic.classList.add("listening");
                voiceCallTranscript.textContent = "Speak now...";
            } catch (error) {
                console.log("Recognition could not start:", error);
            }
        }, 1000);
    };

    voiceLanguage.addEventListener("change", () => {
        recognition.lang = voiceLanguage.value;
    });

    voiceButton.addEventListener("click", () => {
        voiceModeActive = true;
        voiceModeProcessing = false;
        voiceCallModal.hidden = false;
        startLiveVoiceListening();
    });

    recognition.addEventListener("result", event => {
        let transcript = "";

        for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript + " ";
        }

        transcript = transcript.trim();
        if (!transcript) {
            return;
        }

        messageInput.value = transcript;
        voiceCallTranscript.textContent = transcript;

        let hasFinalResult = false;
        for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
                hasFinalResult = true;
                break;
            }
        }

        if (voiceModeActive && hasFinalResult) {
            pendingVoiceText = transcript;
            voiceModeProcessing = true;
            voiceCallStatus.textContent = "Processing...";

            try {
                recognition.stop();
            } catch (error) {
                console.log("Recognition already stopping.");
            }
        }
    });

    recognition.addEventListener("end", () => {
        voiceButton.textContent = "🎤";
        voiceButton.title = "Voice input";

        if (!voiceModeActive) {
            return;
        }

        if (pendingVoiceText) {
            const text = pendingVoiceText;
            pendingVoiceText = "";
            messageInput.value = text;
            voiceCallStatus.textContent = "NexaMind is thinking...";
            sendMessage();
            return;
        }

        voiceModeProcessing = false;
        voiceCallStatus.textContent = "Listening...";
    });

    recognition.addEventListener("error", event => {
        console.error("Voice input error:", event.error);
        voiceButton.textContent = "🎤";
        voiceButton.title = "Voice input";

        if (event.error === "network" && voiceModeActive) {
            voiceCallStatus.textContent = "Reconnecting...";

            setTimeout(() => {
                if (voiceModeActive && !voiceModeProcessing) {
                    startLiveVoiceListening();
                }
            }, 1500);
        }
    });

    voiceCallClose.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        voiceModeActive = false;
        voiceModeProcessing = false;

        try {
            recognition.stop();
        } catch (error) {
            console.log("Recognition already stopped.");
        }

        stopNexaMindSpeech();

        voiceCallModal.hidden = true;
        voiceButton.textContent = "🎤";
        voiceButton.title = "Voice input";
        voiceCallStatus.textContent = "Ready to listen";
        voiceCallTranscript.textContent = "Speak something...";
    });

} else {
    console.warn("Speech recognition is not supported in this browser.");
}

// ========================================== 
// NexaMind - Voice Output (Text to Speech) 
// ========================================== 

let currentSpeech = null;
let activeSpeakerButton = null;

// ========================================== 
// NexaMind - Load Available Voices 
// ========================================== 

let availableVoices = [];

function loadVoices() {
    availableVoices = window.speechSynthesis.getVoices();
}

if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
}

// ========================================== 
// SPEAK NexaMind (Text to Speech) 
// ========================================== 

function speakNexaMind(text, speakerButton = null) {
    if (!("speechSynthesis" in window)) {
        console.warn("Text-to-Speech is not supported in this browser.");
        return;
    }

    window.speechSynthesis.cancel();

    if (activeSpeakerButton) {
        activeSpeakerButton.textContent = "🔊";
        activeSpeakerButton.classList.remove("speaking");
    }

    currentSpeech = null;
    activeSpeakerButton = speakerButton;

    const speech = new SpeechSynthesisUtterance(text);
    currentSpeech = speech;

    speech.lang = "en-IN";
    speech.rate = 1;
    speech.pitch = 1;
    speech.volume = 1;

    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(voice => /Swara|Aria|Jenny|Zira|Samantha|Female/i.test(voice.name));

    if (femaleVoice) {
        speech.voice = femaleVoice;
    } else {
        const indianVoice = voices.find(voice => voice.lang === "en-IN");
        if (indianVoice) {
            speech.voice = indianVoice;
        }
    }

    speech.onstart = () => {
        if (currentSpeech !== speech) {
            return;
        }

        if (speakerButton) {
            speakerButton.textContent = "⏹️";
            speakerButton.classList.add("speaking");
        }

        if (voiceModeActive) {
            voiceCallMic.classList.add("speaking");
        }
    };

    speech.onend = () => {
        if (currentSpeech !== speech) {
            return;
        }

        currentSpeech = null;

        if (speakerButton) {
            speakerButton.textContent = "🔊";
            speakerButton.classList.remove("speaking");
        }

        activeSpeakerButton = null;

        if (voiceModeActive) {
            voiceCallMic.classList.remove("speaking");
            voiceModeProcessing = false;
            voiceCallStatus.textContent = "Listening...";
            voiceCallTranscript.textContent = "Speak again...";

            setTimeout(() => {
                if (voiceModeActive) {
                    startLiveVoiceListening();
                }
            }, 1000);
        }
    };

    speech.onerror = () => {
        if (currentSpeech !== speech) {
            return;
        }

        currentSpeech = null;

        if (speakerButton) {
            speakerButton.textContent = "🔊";
            speakerButton.classList.remove("speaking");
        }

        activeSpeakerButton = null;
        voiceCallMic.classList.remove("speaking");
    };

    window.speechSynthesis.speak(speech);
}

// ========================================== 
// STOP NexaMind SPEECH 
// ========================================== 

function stopNexaMindSpeech() {
    if (!("speechSynthesis" in window)) {
        return;
    }

    window.speechSynthesis.cancel();
    currentSpeech = null;

    if (activeSpeakerButton) {
        activeSpeakerButton.textContent = "🔊";
        activeSpeakerButton.classList.remove("speaking");
    }

    activeSpeakerButton = null;
    voiceCallMic.classList.remove("speaking");
}
// =========================================================================
// CHATGPT-LIKE STARTUP & HISTORY CLICK BEHAVIOR
// =========================================================================
window.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    if (typeof createNewChat === "function") {
      createNewChat();
    }
    if (typeof renderChatHistory === "function") {
      renderChatHistory();
    }
  }, 100);
});

document.addEventListener("click", (e) => {
  const chatItem = e.target.closest("[data-chat-id], .chat-item, .history-item");
  if (!chatItem) return;

  const chatId = chatItem.dataset.chatId;
  if (chatId && typeof loadChat === "function") {
    loadChat(chatId);
  }
});
// =========================================================================
// CLEAN LANGUAGE BUTTON & STANDALONE TIME TEXT IN UI
// =========================================================================
function cleanComposerAndTimes() {
  // Composer / input bar ke andar "English" / language button hatana
  const composer =
    document.querySelector('[class*="input"]') ||
    document.querySelector('[class*="composer"]') ||
    document.body;

  if (composer) {
    composer.querySelectorAll("button, span, div, select").forEach((el) => {
      if (el.children.length > 0) return;
      const t = (el.textContent || "").trim();
      if (t === "English" || t === "Hindi" || /^language$/i.test(t)) {
        const parent = el.closest("button, [class*='lang'], [class*='dropdown']") || el;
        parent.style.display = "none";
      }
    });
  }

  // Standalone time (jaise "8:58 PM" ya "9:01 PM") hatana
  const timeRegex = /^\s*\d{1,2}:\d{2}\s*(AM|PM|am|pm)\s*$/;
  document.querySelectorAll("span, div, small, p").forEach((el) => {
    if (el.children.length > 0) return;
    const text = (el.textContent || "").trim();
    if (timeRegex.test(text)) {
      el.textContent = "";
      el.style.display = "none";
    }
  });
}

window.addEventListener("DOMContentLoaded", () => {
  cleanComposerAndTimes();
  setTimeout(cleanComposerAndTimes, 200);
});

const nmUiCleanerObserver = new MutationObserver(() => {
  cleanComposerAndTimes();
});

window.addEventListener("DOMContentLoaded", () => {
  if (document.body) {
    nmUiCleanerObserver.observe(document.body, { childList: true, subtree: true });
  }
});
// =========================================================================
// DIRECT FIX: CHATGPT HISTORY ORDER + VOICE BUTTON IN COMPOSER
// =========================================================================
(function () {
  function sortSidebarChatsNewestFirst() {
    const possibleKeys = Object.keys(localStorage).filter((k) =>
      /chat|history|session|thread/i.test(k)
    );

    possibleKeys.forEach((key) => {
      try {
        const data = JSON.parse(localStorage.getItem(key));
        if (!Array.isArray(data)) return;

        // Khali "New Chat" entries hatayein (jisme koi message nahi hai)
        const nonEmpty = data.filter((item) => {
          if (!item || typeof item !== "object") return false;
          const msgs = item.messages || item.history || [];
          const hasMessages = Array.isArray(msgs) && msgs.length > 0;
          const title = String(item.title || item.name || "").trim().toLowerCase();
          return hasMessages || (title && title !== "new chat");
        });

        // Sabse naya chat upar
        nonEmpty.sort((a, b) => {
          const tA = new Date(a.updatedAt || a.createdAt || a.timestamp || 0).getTime() || 0;
          const tB = new Date(b.updatedAt || b.createdAt || b.timestamp || 0).getTime() || 0;
          return tB - tA;
        });

        localStorage.setItem(key, JSON.stringify(nonEmpty));
      } catch (_) {}
    });

    if (typeof renderChatHistory === "function") {
      try { renderChatHistory(); } catch (_) {}
    }
    if (typeof renderChats === "function") {
      try { renderChats(); } catch (_) {}
    }
  }

  function setupVoiceButton() {
    if (document.getElementById("chatgptStyleVoiceBtn")) return;

    const textarea =
      document.getElementById("messageInput") ||
      document.querySelector("textarea");
    if (!textarea) return;

    // "+" button dhoondein taaki uske bilkul saath Voice button rakha ja sake
    const allButtons = Array.from(document.querySelectorAll("button"));
    const plusBtn = allButtons.find((b) => (b.textContent || "").trim() === "+");

    const voiceBtn = document.createElement("button");
    voiceBtn.type = "button";
    voiceBtn.id = "chatgptStyleVoiceBtn";
    voiceBtn.textContent = "Voice";
    voiceBtn.style.cssText = [
      "margin: 0 6px",
      "padding: 6px 12px",
      "border-radius: 999px",
      "border: 1px solid rgba(255,255,255,0.2)",
      "background: #232730",
      "color: #ffffff",
      "font-size: 12px",
      "font-weight: 600",
      "cursor: pointer",
      "flex-shrink: 0"
    ].join(";");

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec = null;
    let listening = false;

    if (SpeechRec) {
      rec = new SpeechRec();
      rec.lang = "en-IN";
      rec.interimResults = true;
      rec.onstart = () => {
        listening = true;
        voiceBtn.textContent = "Listening...";
        voiceBtn.style.borderColor = "#f87171";
      };
      rec.onresult = (e) => {
        let txt = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          txt += e.results[i][0].transcript;
        }
        textarea.value = txt;
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
      };
      rec.onend = rec.onerror = () => {
        listening = false;
        voiceBtn.textContent = "Voice";
        voiceBtn.style.borderColor = "rgba(255,255,255,0.2)";
      };
    }

    voiceBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!rec) {
        textarea.focus();
        return;
      }
      if (listening) rec.stop();
      else {
        try { rec.start(); } catch (_) {}
      }
    });

    if (plusBtn && plusBtn.parentElement) {
      plusBtn.insertAdjacentElement("afterend", voiceBtn);
    } else if (textarea.parentElement) {
      textarea.parentElement.insertBefore(voiceBtn, textarea);
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    sortSidebarChatsNewestFirst();
    setupVoiceButton();
    setTimeout(() => {
      sortSidebarChatsNewestFirst();
      setupVoiceButton();
    }, 300);
  });

  const obs = new MutationObserver(() => {
    setupVoiceButton();
  });
  window.addEventListener("DOMContentLoaded", () => {
    if (document.body) {
      obs.observe(document.body, { childList: true, subtree: true });
    }
  });
})();
// =========================================================================
// NEXAMIND VOICE ASSISTANT SYMBOL + CLEAN CHAT HISTORY ACTIONS
// =========================================================================
(() => {
    if (window.__NM_FINAL_CLEAN_PATCH__) return;
    window.__NM_FINAL_CLEAN_PATCH__ = true;
  
    let timer = null;
    let busy = false;
  
    function safe(fn) {
      try {
        fn();
      } catch (_) {}
    }
  
    function replaceVoiceWithAssistantSymbol() {
      // Purane voice buttons ya "Voice" text chips hatayein
      document
        .querySelectorAll("#nmVoiceBtn, #chatgptStyleVoiceBtn, #nmVoiceIconBtn, .nm-voice-btn, .nm-voice-icon, .nm-voice-icon-btn")
        .forEach((el) => el.remove());
  
      const textarea = document.getElementById("messageInput") || document.querySelector("textarea");
      if (!textarea) return;
  
      const composer =
        textarea.closest("form, [class*='input'], [class*='composer'], [class*='chat']") ||
        textarea.parentElement;
  
      if (composer) {
        composer.querySelectorAll("button").forEach((b) => {
          const label = `${b.getAttribute("aria-label") || ""} ${b.getAttribute("title") || ""} ${b.textContent || ""}`.toLowerCase();
          if (b.id !== "nmVaSymbolBtn" && b.type !== "submit" && !label.includes("send") && (label.includes("voice") || label.includes("mic") || label.includes("speech"))) {
            b.style.display = "none";
          }
        });
      }
  
      if (document.getElementById("nmVaSymbolBtn")) return;
  
      const vaBtn = document.createElement("button");
      vaBtn.type = "button";
      vaBtn.id = "nmVaSymbolBtn";
      vaBtn.className = "nm-va-btn";
      vaBtn.title = "Voice Assistant";
      vaBtn.setAttribute("aria-label", "Voice Assistant");
      // Voice assistant waveform/mic symbol
      vaBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"></path>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
          <line x1="4" y1="12" x2="2" y2="12"></line>
          <line x1="22" y1="12" x2="20" y2="12"></line>
          <line x1="12" y1="19" x2="12" y2="22"></line>
        </svg>
      `;
  
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      let rec = null;
      let listening = false;
  
      if (SpeechRec) {
        rec = new SpeechRec();
        rec.lang = "en-IN";
        rec.interimResults = true;
        rec.onstart = () => {
          listening = true;
          vaBtn.classList.add("is-active");
        };
        rec.onresult = (e) => {
          let transcript = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            transcript += e.results[i][0].transcript;
          }
          textarea.value = transcript;
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
        };
        rec.onend = rec.onerror = () => {
          listening = false;
          vaBtn.classList.remove("is-active");
        };
      }
  
      vaBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        textarea.focus();
        if (!rec) return;
        if (listening) {
          try { rec.stop(); } catch (_) {}
        } else {
          try { rec.start(); } catch (_) {}
        }
      });
  
      const sendBtn = composer?.querySelector("button[type='submit'], [class*='send']");
      if (sendBtn && sendBtn.parentElement) {
        sendBtn.insertAdjacentElement("beforebegin", vaBtn);
      } else if (textarea.parentElement) {
        textarea.parentElement.insertAdjacentElement("afterend", vaBtn);
      }
    }
  
    function getHistoryContainers() {
      const found = new Set();
      document.querySelectorAll("aside, nav, [class*='sidebar']").forEach((side) => {
        side.querySelectorAll("div, ul, section").forEach((box) => {
          const txt = (box.textContent || "").toUpperCase();
          if (txt.includes("CHATS") && box.querySelectorAll("div, li, a, button").length >= 2) {
            found.add(box);
          }
        });
      });
      return Array.from(found);
    }
  
    function enhanceHistorySection() {
      const selectors = "[data-chat-id], .chat-item, .history-item, [class*='chat-item'], [class*='history-item']";
      let items = Array.from(document.querySelectorAll(selectors));
  
      // Fallback: agar custom class/attribute nahi mila toh CHATS section ke andar ke rows pakdein
      if (items.length === 0) {
        getHistoryContainers().forEach((box) => {
          box.querySelectorAll("div, li, a").forEach((el) => {
            if (el.closest(".nm-history-row, .nm-history-menu")) return;
            const raw = (el.textContent || "").trim();
            const upper = raw.toUpperCase();
            if (!raw || upper === "CHATS" || upper === "DARK MODE" || upper === "+ NEW CHAT" || upper === "NEW CHAT") return;
            if (raw.length <= 80 && el.children.length <= 2) {
              items.push(el);
            }
          });
        });
      }
  
      items.forEach((row) => {
        if (row.dataset.nmCleanRow === "1") return;
        if (row.closest(".nm-history-row, .nm-history-menu")) return;
        row.dataset.nmCleanRow = "1";
        row.classList.add("nm-history-row");
  
        const chatId = row.getAttribute("data-chat-id") || row.dataset.chatId || row.dataset.id || "";
        let titleEl = row.querySelector("span, a, p");
        const currentTitle = (titleEl ? titleEl.textContent : row.textContent || "").trim();
  
        if (!titleEl) {
          row.textContent = "";
          titleEl = document.createElement("span");
          titleEl.textContent = currentTitle;
          row.appendChild(titleEl);
        }
        titleEl.classList.add("nm-history-title");
  
        const dotBtn = document.createElement("button");
        dotBtn.type = "button";
        dotBtn.className = "nm-history-dot";
        dotBtn.textContent = "⋮";
        dotBtn.title = "Options";
  
        const menu = document.createElement("div");
        menu.className = "nm-history-menu";
  
        const renameBtn = document.createElement("button");
        renameBtn.type = "button";
        renameBtn.className = "nm-action-chip";
        renameBtn.textContent = "Rename";
  
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "nm-action-chip";
        copyBtn.textContent = "Copy";
  
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "nm-action-chip danger";
        delBtn.textContent = "Delete";
  
        dotBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const openNow = !menu.classList.contains("open");
          document.querySelectorAll(".nm-history-menu.open").forEach((m) => m.classList.remove("open"));
          if (openNow) menu.classList.add("open");
        });
  
        renameBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const nextName = window.prompt("Rename chat:", (titleEl.textContent || "").trim());
          if (nextName && nextName.trim()) {
            const clean = nextName.trim();
            titleEl.textContent = clean;
            if (chatId) {
              Object.keys(localStorage).forEach((k) => {
                try {
                  const raw = localStorage.getItem(k);
                  const arr = raw ? JSON.parse(raw) : null;
                  if (Array.isArray(arr)) {
                    let changed = false;
                    arr.forEach((c) => {
                      if (c && String(c.id || c.chatId) === String(chatId)) {
                        c.title = clean;
                        c.name = clean;
                        changed = true;
                      }
                    });
                    if (changed) localStorage.setItem(k, JSON.stringify(arr));
                  }
                } catch (_) {}
              });
            }
          }
          menu.classList.remove("open");
        });
  
        copyBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const txt = (titleEl.textContent || "").trim();
          if (txt && navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
          copyBtn.textContent = "Copied";
          setTimeout(() => {
            copyBtn.textContent = "Copy";
            menu.classList.remove("open");
          }, 600);
        });
  
        delBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (chatId && typeof window.deleteChat === "function") {
            try { window.deleteChat(chatId); } catch (_) {}
          }
          if (chatId) {
            Object.keys(localStorage).forEach((k) => {
              try {
                const raw = localStorage.getItem(k);
                const arr = raw ? JSON.parse(raw) : null;
                if (Array.isArray(arr)) {
                  const next = arr.filter((c) => c && String(c.id || c.chatId) !== String(chatId));
                  if (next.length !== arr.length) localStorage.setItem(k, JSON.stringify(next));
                }
              } catch (_) {}
            });
          }
          row.remove();
        });
  
        menu.appendChild(renameBtn);
        menu.appendChild(copyBtn);
        menu.appendChild(delBtn);
  
        row.appendChild(dotBtn);
        row.appendChild(menu);
      });
    }
  
    function syncUi() {
      if (busy) return;
      busy = true;
      safe(replaceVoiceWithAssistantSymbol);
      safe(enhanceHistorySection);
      busy = false;
    }
  
    function scheduleSync() {
      clearTimeout(timer);
      timer = setTimeout(syncUi, 140);
    }
  
    document.addEventListener("DOMContentLoaded", () => {
      syncUi();
      safe(() => {
        if (document.body) {
          const observer = new MutationObserver(scheduleSync);
          observer.observe(document.body, { childList: true, subtree: true });
        }
      });
    });
  })();
  