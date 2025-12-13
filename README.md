<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Soulingo - AI Language Companion

Soulingo is an advanced AI-powered language learning application designed to help you improve your speaking, vocabulary, and conversation skills. It leverages Google's Gemini models and NotebookLM for a personalized learning experience.

## Features

*   **🎙️ Speaking Practice:** Improve your accent and pronunciation with real-time feedback.
*   **📚 AI Lessons:** Personalized lessons tailored to your proficiency level.
*   **💬 AI Chat Teacher:** Practice conversation with an intelligent AI tutor.
*   **📝 Quick Vocab:** Learn new words efficiently.
*   **🧠 NotebookLM Integration:** Connects your personal notes and documents for grounded AI interactions.

## Tech Stack

*   **Frontend:** React, Vite, TypeScript
*   **AI:** Google Gemini API (`@google/genai`)
*   **MCP:** NotebookLM MCP Server (Python)

## Getting Started

### Prerequisites

*   Node.js (v18 or higher)
*   Python (for NotebookLM MCP)
*   Google Gemini API Key

### Installation

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd soulingo
    ```

2.  **Install Frontend Dependencies:**
    ```bash
    npm install
    ```

3.  **Set up Environment Variables:**
    *   Create a `.env.local` file in the root directory.
    *   Add your Gemini API key:
        ```env
        GEMINI_API_KEY=your_api_key_here
        ```

### Running the Application

Start the development server:

```bash
npm run dev
```

The application will be available at `http://localhost:3000`.

## NotebookLM MCP Setup

This project uses the Model Context Protocol (MCP) to integrate with Google NotebookLM.

### 1. Install the MCP Server

You need Python installed. Install the package using pip:

```bash
pip install notebooklm-mcp
```

### 2. Configuration

A `notebooklm-config.json` file is included in the project. You need to update it with your specific Notebook ID.

1.  Open `notebooklm-config.json`.
2.  Replace `"PLACEHOLDER_ID"` with your actual NotebookLM Notebook ID or URL.
3.  (Optional) The profile directory is set to `./notebooklm_profile` to save your login session locally.

### 3. Running the MCP Server

To start the NotebookLM MCP server:

```bash
notebooklm-mcp server -c notebooklm-config.json
```

To chat interactively via the terminal:

```bash
notebooklm-mcp chat -c notebooklm-config.json
```

*Note: The first time you run this, a browser window will open for you to log in to your Google account.*
