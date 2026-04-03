const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.')); // Serve static files from current directory

// Store knowledge base locally
const knowledgeBase = {
    ar: [
        {
            question: 'ما هي عملية البناء الضوئي',
            answer: 'البناء الضوئي هي عملية كيميائية تقوم بها النباتات لتحويل الضوء الشمسي إلى طاقة كيميائية يمكنها استخدامها لتنمية بسهولة. تحدث هذه العملية في أوراق النبات وتنتج الأكسجين والجلوكوز.'
        },
        {
            question: 'ما الفرق بين الفعل والاسم',
            answer: 'الفعل هو كلمة تعبر عن حدث أو حركة أو حالة، مثل: ذهب، يكتب، نام. بينما الاسم هو كلمة تعبر عن ذات الشيء أو كائن معين، مثل: محمد، كتاب، بيت.'
        },
        {
            question: 'ما هي أكبر الكواكب في النظام الشمسي',
            answer: 'المشتري هو أكبر كوكب في النظام الشمسي. وهو كوكب غازي ضخم يبعد حوالي 778 مليون كيلومتر عن الشمس، وله سرعة دوران سريعة جدا وعدد كبير من الأقمار.'
        }
    ],
    en: [
        {
            question: 'what is photosynthesis',
            answer: 'Photosynthesis is a chemical process used by plants to convert sunlight into chemical energy that can be used for growth. This process occurs in the leaves of plants and produces oxygen and glucose.'
        },
        {
            question: 'what is the largest planet in the solar system',
            answer: 'Jupiter is the largest planet in our solar system. It is a giant gas planet located approximately 778 million kilometers from the sun, with fast rotation and many moons.'
        },
        {
            question: 'what is the capital of france',
            answer: 'Paris is the capital of France. It is located in the north-central part of the country on the Seine River and is known for its art, fashion, food, and culture.'
        }
    ]
};

// Health check endpoint
app.get('/api/health', (req, res) => {
    const health = {
        status: 'Server is running',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        apiKeyConfigured: !!process.env.OPENAI_API_KEY,
        serpApiConfigured: !!process.env.SERP_API_KEY,
        nodeVersion: process.version,
        platform: process.platform
    };

    console.log(`[${new Date().toISOString()}] Health check requested`);
    res.json(health);
});

// Function to search live data from the internet
async function searchLive(question) {
    const serpApiKey = process.env.SERP_API_KEY;

    if (!serpApiKey) {
        console.warn(`[${new Date().toISOString()}] SERP_API_KEY not configured, skipping live search`);
        return null;
    }

    try {
        console.log(`[${new Date().toISOString()}] Attempting live search for: ${question.substring(0, 50)}...`);

        const searchUrl = `https://serpapi.com/search.json?q=${encodeURIComponent(question)}&api_key=${serpApiKey}`;

        const response = await fetch(searchUrl, {
            method: 'GET',
            headers: {
                'User-Agent': 'Student-QA-App/1.0'
            }
        });

        if (!response.ok) {
            console.error(`[${new Date().toISOString()}] SERP API error: ${response.status} ${response.statusText}`);
            return null;
        }

        const data = await response.json();

        console.log(`[${new Date().toISOString()}] SERP API response received:`, {
            hasOrganicResults: !!data.organic_results,
            resultCount: data.organic_results?.length || 0
        });

        if (data.organic_results && data.organic_results.length > 0) {
            const snippet = data.organic_results[0].snippet;
            const title = data.organic_results[0].title;
            const link = data.organic_results[0].link;

            console.log(`[${new Date().toISOString()}] Live search successful:`, {
                title: title.substring(0, 60),
                snippetLength: snippet.length,
                source: link
            });

            return {
                snippet: snippet,
                title: title,
                source: link,
                position: 1
            };
        }

        console.log(`[${new Date().toISOString()}] No organic results found in SERP response`);
        return null;

    } catch (error) {
        console.error(`[${new Date().toISOString()}] Live search error:`, {
            error: error.message,
            question: question.substring(0, 50)
        });
        return null;
    }
}

// Main endpoint to get answer
app.post('/api/answer', async (req, res) => {
    const startTime = Date.now();
    const { question, language = 'en' } = req.body;

    console.log(`[${new Date().toISOString()}] New request - Language: ${language}, Question length: ${question?.length || 0}`);

    try {
        if (!question || typeof question !== 'string') {
            console.warn(`[${new Date().toISOString()}] Invalid question received: ${JSON.stringify(req.body)}`);
            return res.status(400).json({
                error: 'Question is required and must be a string',
                code: 'INVALID_QUESTION'
            });
        }

        const apiKey = process.env.OPENAI_API_KEY;

        // Step 1: Try live search first for current information
        console.log(`[${new Date().toISOString()}] Attempting live search for current information`);
        const liveSearchResult = await searchLive(question);
        
        if (liveSearchResult) {
            const responseTime = Date.now() - startTime;
            console.log(`[${new Date().toISOString()}] Live search success - Response time: ${responseTime}ms`);
            return res.json({ 
                answer: liveSearchResult.snippet,
                source: 'live',
                title: liveSearchResult.title,
                sourceUrl: liveSearchResult.source,
                responseTime 
            });
        }

        // Step 2: If live search fails and API key is provided, try OpenAI
        if (apiKey) {
            try {
                console.log(`[${new Date().toISOString()}] Live search returned no results, attempting OpenAI API call`);
                const answer = await getAnswerFromOpenAI(question, language, apiKey);
                const responseTime = Date.now() - startTime;
                console.log(`[${new Date().toISOString()}] OpenAI success - Response time: ${responseTime}ms`);
                return res.json({ answer, source: 'openai', responseTime });
            } catch (openaiError) {
                console.error(`[${new Date().toISOString()}] OpenAI API failed:`, {
                    error: openaiError.message,
                    stack: openaiError.stack,
                    question: question.substring(0, 100) + (question.length > 100 ? '...' : ''),
                    language
                });

                // Fallback to local knowledge base
                console.log(`[${new Date().toISOString()}] Falling back to local knowledge base`);
                const answer = "I'm sorry, I couldn't find an answer right now. Please try again later.";
                const responseTime = Date.now() - startTime;
                return res.json({
                    answer,
                    source: 'local',
                    responseTime,
                    note: 'AI service temporarily unavailable'
                });
            }
        }

        // Step 3: Use local knowledge base only as fallback
        console.log(`[${new Date().toISOString()}] No live results and no API key, using local fallback`);
        const answer = "I'm sorry, I don't have enough information to answer that question. Please check back later.";
        const responseTime = Date.now() - startTime;
        return res.json({ answer, source: 'local', responseTime });

    } catch (error) {
        const responseTime = Date.now() - startTime;
        console.error(`[${new Date().toISOString()}] Unexpected server error:`, {
            error: error.message,
            stack: error.stack,
            question: req.body?.question?.substring(0, 100) + (req.body?.question?.length > 100 ? '...' : ''),
            language: req.body?.language,
            responseTime
        });

        res.status(500).json({
            error: 'Internal server error occurred',
            code: 'INTERNAL_ERROR',
            responseTime
        });
    }
});

// Function to get answer from OpenAI
async function getAnswerFromOpenAI(question, language, apiKey) {
    const startTime = Date.now();

    // Validate API key format
    if (!apiKey.startsWith('sk-')) {
        throw new Error('Invalid API key format. OpenAI API keys should start with "sk-"');
    }

    console.log(`[${new Date().toISOString()}] Initiating OpenAI API call for language: ${language}`);

    let response;
    try {
        // Create AbortController for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

        const requestPayload = {
            model: 'gpt-5',
            input: [
                {
                    role: 'system',
                    content: [
                        {
                            type: 'input_text',
                            text: language === 'ar' 
                                ? 'أنت مساعد ذكي عالي الدقة. قدم دائماً معلومات صحيحة وحديثة. إذا لم تكن متأكداً، قل "أنا لست متأكداً". لا تخمّن ولا تقدم معلومات قديمة أو غير دقيقة.'
                                : 'You are a highly accurate assistant. Always provide correct and up-to-date factual information. If you are not sure, say "I am not sure". Do not guess or provide outdated information.'
                        }
                    ]
                },
                {
                    role: 'user',
                    content: [
                        {
                            type: 'input_text',
                            text: question
                        }
                    ]
                }
            ]
        };

        console.log(`[${new Date().toISOString()}] Sending request to OpenAI Responses API:`, {
            endpoint: 'https://api.openai.com/v1/responses',
            model: requestPayload.model,
            inputRoles: requestPayload.input.map(i => i.role),
            questionLength: question.length,
            language,
            systemPromptIncluded: requestPayload.input.some(i => i.role === 'system')
        });

        response = await fetch('https://api.openai.com/v1/responses', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(requestPayload),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

    } catch (fetchError) {
        const errorType = fetchError.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK';
        const errorMessage = errorType === 'TIMEOUT'
            ? 'OpenAI API request timed out after 30 seconds'
            : `Network error: ${fetchError.message}`;

        console.error(`[${new Date().toISOString()}] OpenAI fetch error:`, {
            type: errorType,
            message: errorMessage,
            originalError: fetchError.message
        });

        throw new Error(errorMessage);
    }

    // Handle HTTP error responses
    if (!response.ok) {
        let errorDetails = { status: response.status, statusText: response.statusText };

        try {
            const errorData = await response.json();
            errorDetails = { ...errorDetails, ...errorData };
        } catch (parseError) {
            // If we can't parse the error response, use the status text
            errorDetails.message = response.statusText || 'Unknown API error';
        }

        console.error(`[${new Date().toISOString()}] OpenAI API error response:`, errorDetails);

        // Provide user-friendly error messages based on status codes
        let userMessage = 'OpenAI API error';
        switch (response.status) {
            case 401:
                userMessage = 'Invalid API key. Please check your OpenAI API key.';
                break;
            case 403:
                userMessage = 'API key does not have permission to access this resource.';
                break;
            case 429:
                userMessage = 'API rate limit exceeded. Please try again later.';
                break;
            case 500:
            case 502:
            case 503:
            case 504:
                userMessage = 'OpenAI service is temporarily unavailable. Please try again later.';
                break;
            default:
                userMessage = errorDetails.error?.message || errorDetails.message || 'Unknown API error occurred';
        }

        throw new Error(userMessage);
    }

    // Parse successful response
    let data;
    try {
        data = await response.json();
        console.log(`[${new Date().toISOString()}] OpenAI API raw response:`, JSON.stringify(data, null, 2));
    } catch (parseError) {
        console.error(`[${new Date().toISOString()}] Failed to parse OpenAI response:`, parseError);
        throw new Error('Failed to parse API response');
    }

    // Safe extraction of answer from OpenAI Responses API format
    let answer = '';

    console.log(`[${new Date().toISOString()}] Parsing OpenAI response structure:`, {
        hasOutput: !!data.output,
        outputIsArray: Array.isArray(data.output),
        outputLength: Array.isArray(data.output) ? data.output.length : 'N/A',
        fullResponseKeys: Object.keys(data)
    });

    if (data.output && Array.isArray(data.output)) {
        for (let itemIndex = 0; itemIndex < data.output.length; itemIndex++) {
            const item = data.output[itemIndex];
            console.log(`[${new Date().toISOString()}] Processing output item [${itemIndex}]:`, {
                hasContent: !!item.content,
                contentIsArray: Array.isArray(item.content),
                contentCount: Array.isArray(item.content) ? item.content.length : 0,
                itemKeys: Object.keys(item)
            });

            if (item.content && Array.isArray(item.content)) {
                for (let contentIndex = 0; contentIndex < item.content.length; contentIndex++) {
                    const content = item.content[contentIndex];
                    console.log(`[${new Date().toISOString()}] Processing content [${contentIndex}]:`, {
                        type: content.type,
                        hasText: !!content.text,
                        textLength: content.text ? content.text.length : 0,
                        contentKeys: Object.keys(content)
                    });

                    if (content.type === 'output_text' && content.text) {
                        answer += content.text;
                        console.log(`[${new Date().toISOString()}] Extracted output_text content (${content.text.length} characters)`);
                    }
                }
            }
        }
    }

    answer = answer.trim();

    console.log(`[${new Date().toISOString()}] Final extracted answer:`, {
        length: answer.length,
        preview: answer.substring(0, 100) + (answer.length > 100 ? '...' : '')
    });

    // If no answer found, use a friendly fallback instead of throwing
    if (!answer) {
        console.warn(`[${new Date().toISOString()}] No text content found in OpenAI response, using fallback message`);
        answer = language === 'ar'
            ? 'عذراً، لم أتمكن من الحصول على إجابة واضحة. يرجى محاولة إعادة صياغة سؤالك أو طرح سؤال أكثر تحديداً.'
            : 'Sorry, I was unable to generate a clear answer. Please try rephrasing your question or ask something more specific. If I am not sure about up-to-date information, I prefer not to guess.';
    }

    // Validate that the answer doesn't seem like a placeholder or error
    if (answer.toLowerCase().includes('error') || answer.length < 5) {
        console.warn(`[${new Date().toISOString()}] Answer seems incomplete or suspicious:`, { answer: answer.substring(0, 50) });
        if (answer.length < 5) {
            answer = language === 'ar'
                ? 'الإجابة المرجعة قصيرة جداً. يرجى محاولة السؤال مرة أخرى بطريقة مختلفة.'
                : 'The response received was too brief. Please try asking your question in a different way.';
        }
    }

    const responseTime = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] OpenAI success - Final answer ready`, {
        answerLength: answer.length,
        responseTime: `${responseTime}ms`,
        language,
        preview: answer.substring(0, 80) + (answer.length > 80 ? '...' : '')
    });

    return answer;
}

// Function to find answer from local knowledge base
function findLocalAnswer(question, language) {
    try {
        const kb = knowledgeBase[language] || knowledgeBase['en'];

        if (!Array.isArray(kb) || kb.length === 0) {
            console.warn(`[${new Date().toISOString()}] Knowledge base for language '${language}' is empty or invalid`);
            return getDefaultNoAnswerMessage(language);
        }

        let bestMatch = null;
        let bestScore = 0;

        for (let item of kb) {
            if (!item.question || !item.answer) {
                console.warn(`[${new Date().toISOString()}] Invalid knowledge base item:`, item);
                continue;
            }

            const score = calculateSimilarity(question, item.question);
            if (score > bestScore) {
                bestScore = score;
                bestMatch = item;
            }
        }

        if (bestMatch && bestScore >= 30) {
            console.log(`[${new Date().toISOString()}] Local match found - Score: ${bestScore}%, Question: ${question.substring(0, 50)}...`);
            return bestMatch.answer;
        }

        console.log(`[${new Date().toISOString()}] No good local match found - Best score: ${bestScore}%, Question: ${question.substring(0, 50)}...`);
        return getDefaultNoAnswerMessage(language);

    } catch (error) {
        console.error(`[${new Date().toISOString()}] Error in findLocalAnswer:`, error);
        return getDefaultNoAnswerMessage(language);
    }
}

// Helper function for default no-answer messages
function getDefaultNoAnswerMessage(language) {
    return language === 'ar'
        ? 'عذراً، لم أتمكن من العثور على إجابة. حاول صياغة السؤال بطريقة مختلفة.'
        : 'Sorry, I could not find an answer. Try rephrasing the question.';
}

// Function to calculate similarity between two strings
function calculateSimilarity(str1, str2) {
    try {
        if (!str1 || !str2 || typeof str1 !== 'string' || typeof str2 !== 'string') {
            return 0;
        }

        str1 = str1.toLowerCase().trim();
        str2 = str2.toLowerCase().trim();

        if (str1 === str2) return 100;

        const words1 = str1.split(/\s+/).filter(word => word.length > 0);
        const words2 = str2.split(/\s+/).filter(word => word.length > 0);

        if (words1.length === 0 || words2.length === 0) {
            return 0;
        }

        let matchCount = 0;
        for (let word of words1) {
            if (words2.includes(word)) {
                matchCount++;
            }
        }

        const similarity = (matchCount / Math.max(words1.length, words2.length)) * 100;
        return Math.round(Math.min(similarity, 100));

    } catch (error) {
        console.error(`[${new Date().toISOString()}] Error in calculateSimilarity:`, error);
        return 0;
    }
}

// Error handling middleware
app.use((err, req, res, next) => {
    const errorId = Date.now().toString(36) + Math.random().toString(36).substr(2);
    const errorDetails = {
        id: errorId,
        timestamp: new Date().toISOString(),
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        error: err.message,
        stack: err.stack
    };

    console.error(`[${new Date().toISOString()}] [ERROR-${errorId}] Unhandled error:`, errorDetails);

    // Don't expose stack traces in production
    const isDevelopment = process.env.NODE_ENV !== 'production';

    res.status(err.status || 500).json({
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        id: errorId,
        ...(isDevelopment && { details: err.message })
    });
});

// Start server
const server = app.listen(PORT, (error) => {
    if (error) {
        console.error(`[${new Date().toISOString()}] Failed to start server:`, error);
        process.exit(1);
    }

    console.log(`\n🚀 Server is running on http://localhost:${PORT}`);
    console.log(`📝 API Key from environment: ${process.env.OPENAI_API_KEY ? '✓ Set' : '✗ Not set'}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⏱️  Started at: ${new Date().toISOString()}`);
    console.log(`\n📋 Endpoints:`);
    console.log(`  GET  /api/health - Check server status and health`);
    console.log(`  POST /api/answer - Get an answer to a question`);
    console.log(`\n📊 Knowledge base:`);
    console.log(`  Arabic questions: ${knowledgeBase.ar.length}`);
    console.log(`  English questions: ${knowledgeBase.en.length}`);
    console.log(`\n`);
});

// Handle server errors
server.on('error', (error) => {
    console.error(`[${new Date().toISOString()}] Server error:`, error);
    process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error(`[${new Date().toISOString()}] Uncaught exception:`, error);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error(`[${new Date().toISOString()}] Unhandled rejection at:`, promise, 'reason:', reason);
    process.exit(1);
});
