# Student Q&A App

A mobile-friendly web application for students to ask questions and get answers. Features Arabic and English support with an optional AI backend.

## Features

- 📱 Mobile-friendly responsive design
- 🌍 Arabic (RTL) and English support
- 🤖 Optional AI-powered answers via OpenAI API
- 💾 Local knowledge base fallback
- 🔒 Secure backend - API key never exposed to frontend
- ⚡ Fast and clean interface

## Project Structure

```
TTBIK/
├── index.html          # Frontend web app
├── server.js           # Node.js backend server
├── package.json        # Node dependencies
├── .env.example        # Environment variables template
├── .gitignore          # Git ignore file
└── README.md           # This file
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

This will install:
- `express` - Web framework
- `cors` - Cross-origin resource sharing
- `dotenv` - Environment variable management
- `nodemon` - Auto-reload during development (optional)

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` and add your OpenAI API key (optional):

```
OPENAI_API_KEY=sk-your_actual_api_key_here
PORT=3000
```

**Getting an OpenAI API Key:**
1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Create a new API key
4. Copy it to your `.env` file

**Note:** If you don't provide an API key, the app will use a local knowledge base.

### 3. Start the Server

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The server will run on `http://localhost:3000`

You should see:
```
🚀 Server is running on http://localhost:3000
📝 API Key from environment: ✓ Set (or ✗ Not set)

Endpoints:
  GET  /api/health - Check if server is running
  POST /api/answer - Get an answer to a question
```

### 4. Open the Web App

Open `index.html` in your browser:
- Double-click the file, OR
- Right-click → Open with Browser, OR
- Navigate to the file location in your browser

The app will automatically detect if the server is running and display the connection status.

## API Endpoints

### Health Check
```
GET http://localhost:3000/api/health
```

Returns:
```json
{
  "status": "Server is running"
}
```

### Get Answer
```
POST http://localhost:3000/api/answer
Content-Type: application/json

{
  "question": "What is photosynthesis?",
  "language": "en"
}
```

Returns:
```json
{
  "answer": "Photosynthesis is...",
  "source": "openai" or "local"
}
```

## Usage

1. **Type a Question** - Enter your question in Arabic or English
2. **Get Answer** - Click the "Get Answer" button or press Enter
3. **Switch Language** - Use the language toggle buttons (العربية / English)
4. **Clear** - Click "Clear" to reset the form

## How It Works

1. **Frontend** (index.html)
   - Accepts user questions
   - Sends requests to backend
   - Displays answers beautifully
   - No API keys stored locally

2. **Backend** (server.js)
   - Receives questions from frontend
   - Checks for OpenAI API key in environment
   - If API key exists: Uses OpenAI GPT-3.5 Turbo model
   - If no key: Uses local knowledge base
   - Returns answer with source information

## Security Benefits

✅ **API Key Never in Frontend**
- Keeps credentials safe from being exposed in code

✅ **Environment Variables Only**
- Uses `.env` file (not committed to git)
- Credentials stay on server

✅ **Fallback Support**
- Works without API key using local knowledge base
- No service interruption

## Customization

### Add More Q&A Pairs

Edit `server.js` and add to the `knowledgeBase` object:

```javascript
const knowledgeBase = {
    ar: [
        {
            question: 'your question',
            answer: 'your answer'
        }
    ],
    en: [
        // English pairs here
    ]
};
```

### Change Server Port

In `.env`:
```
PORT=5000
```

### Use Different AI Model

In `server.js`, change the `model` in the API request:
```javascript
model: 'gpt-4'  // or 'gpt-3.5-turbo'
```

## Troubleshooting

**"Server Offline" Message?**
- Make sure Node.js is installed
- Run `npm start` in the TTBIK folder
- Check that port 3000 is not in use

**CORS Errors?**
- The server has CORS enabled
- Make sure you're using `http://localhost:3000`
- Not `127.0.0.1` or other URLs

**API Key Not Working?**
- Make sure `.env` file exists (not `.env.example`)
- Restart the server after changing `.env`
- Check that the API key is valid

**Getting "Cannot find module" Error?**
- Run `npm install` first
- Make sure Node.js is installed

## Browser Support

- Chrome/Edge: ✅ Fully supported
- Firefox: ✅ Fully supported
- Safari: ✅ Fully supported
- Mobile browsers: ✅ Fully responsive

## License

MIT

## Support

For issues or questions, check:
1. Server console for error messages
2. Browser console (F12) for errors
3. Make sure `.env` file is configured
4. Verify Node.js and npm are installed
