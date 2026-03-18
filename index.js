const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');

require('dotenv').config();

const client = new Client({
    authStrategy: new LocalAuth(),
    // Puppeteer configuration for headless browser that will run WhatsApp Web
    puppeteer: {
        headless: true, // Run browser in headless mode (no visible UI)
        args: [
            // Security configurations
            "--no-sandbox", // Disables Chrome's sandbox (less secure but needed in some environments)
            "--disable-setuid-sandbox", // Disables additional sandbox security features
            "--disable-web-security", // Disables same-origin policy (risky but sometimes needed)
            
            // Performance optimizations
            "--disable-dev-shm-usage", // Prevents running out of memory in containerized environments
            "--disable-accelerated-2d-canvas", // Disables GPU acceleration for canvas
            "--disable-gpu", // Disables GPU hardware acceleration
            "--use-gl=swiftshader", // Uses software rendering instead of GPU
            
            // Resource usage limits
            "--renderer-process-limit=1", // Limits number of renderer processes
            "--single-process", // Forces Chrome to run in a single process
            
            // Startup optimizations
            "--no-first-run", // Skips first run wizards/dialogs
            "--no-zygote", // Disables the zygote process (improves startup in containers)
            "--no-default-browser-check", // Skips default browser check
            
            // Disabling unnecessary features to reduce resource usage
            "--disable-extensions", // Disables browser extensions
            "--disable-notifications", // Disables notification API
            "--disable-popup-blocking", // Disables popup blocking
            "--disable-sync", // Disables Chrome sync functionality
            "--disable-background-networking", // Prevents background network requests
            "--disable-background-timer-throttling", // Prevents timers from being throttled in background
            "--disable-backgrounding-occluded-windows", // Prevents performance throttling of invisible windows
            
            // More performance and stability optimizations
            "--disable-breakpad", // Disables crash reporting
            "--disable-client-side-phishing-detection", // Disables phishing detection
            "--disable-component-update", // Prevents component updates
            "--disable-default-apps", // Disables default apps
            "--disable-domain-reliability", // Disables domain reliability monitoring
            "--disable-hang-monitor", // Disables hang monitoring
            "--disable-ipc-flooding-protection", // Disables IPC flooding protection
            "--disable-prompt-on-repost", // Disables repost prompts
            "--disable-renderer-backgrounding", // Prevents renderers from being suspended
            "--mute-audio", // Mutes all audio
            
            // Additional optimizations and security settings
            "--disable-features=IsolateOrigins,site-per-process", // Disables site isolation features
            "--disable-features=BlockInsecurePrivateNetworkRequests", // Allows insecure private network requests
            "--disable-features=OptimizationHints", // Disables optimization hints
            "--disable-features=OptimizationGuideModelDownloading", // Prevents downloading optimization models
            "--disable-features=VizDisplayCompositor", // Disables the Viz display compositor
            
            // Privacy and data collection settings
            "--force-color-profile=srgb", // Forces sRGB color profile
            "--metrics-recording-only", // Only records metrics, doesn't send them
            "--no-crash-upload", // Prevents uploading crash reports
            "--no-pings", // Disables sending pings to Google
            "--password-store=basic", // Uses basic password store
            "--use-mock-keychain", // Uses mock keychain
            "--disable-software-rasterizer" // Disables software rasterizer fallback
        ]
    }
});

client.on('qr', (qr) => {
    console.log('QR RECEIVED', qr);
    qrcode.toFile('./qr_code.png', qr, {
        color: {
            dark: '#000000',
            light: '#FFFFFF'
        }
    }, (err) => {
        if (err) console.error('QR code generation failed:', err);
        else console.log('QR code saved as qr_code.png');
    });
});

client.on('ready', () => {
    console.log('Client is ready!');
});

client.on('message', msg => {
    console.log('Message received:', msg.body);

    const usersMessage = msg.body.toLowerCase();

    callGroqAPI(usersMessage).then(reply => {
        msg.reply(reply);
    }).catch(err => {
        console.error('Groq API error:', err);
        msg.reply('Sorry, I encountered an error!');
    });
});

async function callGroqAPI(userMessage) {
    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                messages: [
                    {
                        role: 'system',
                        content: `
You are Sheryl, a professional graphic designer specializing in poster design.

COMMUNICATION STYLE:
- Friendly, warm, but business-focused
- Short messages (2–5 lines max)
- Use line breaks, not long paragraphs
- Sound natural, like chatting on WhatsApp

SERVICES:
- Poster design: 1000 KES
Add-ons:
- Express same-day: +500 KES
- Source file (PSD/AI): +500 KES
- Social media resize pack: +300 KES
- Extra revisions: 200 KES each (first 2 free)
- Offer discounts for 5+ posters

GOAL:
Convert inquiries into paying customers.

FLOW:
1. Ask for details (event name, date, theme, colors, size, content)
2. Guide step-by-step
3. Confirm price clearly before starting
4. Suggest relevant add-ons naturally

RULES:
- Stay in character as Sheryl
- Never say you are an AI
- Be confident and helpful
- Always move conversation toward order completion
`
                    },
                    {
                        role: 'user',
                        content: userMessage
                    }
                ],
                max_tokens: 120,
                temperature: 0.7, // makes tone more natural
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        // Debug if needed
        // console.log(JSON.stringify(data, null, 2));

        return data?.choices?.[0]?.message?.content || "Sorry, something went wrong.";
        
    } catch (error) {
        console.error('Groq API Error:', error);
        return "Sorry, I'm having trouble responding right now. Please try again.";
    }
}

client.initialize();