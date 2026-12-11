
const express = require("express");

const app = express();

app.use(express.json({ limit: "100kb" }));

const PORT = process.env.PORT || 3000;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

app.get("/health", (req, res) => {
    res.json({
        status: "online",
        name: "BM INTELLIGENCE API",
        version: "1.0.0"
    });
});

app.post("/api/chat", async (req, res) => {
    try {
        if (!GROQ_API_KEY) {
            return res.status(503).json({
                error: "AI engine is not configured."
            });
        }

        const { ai, messages } = req.body;

        if (!ai || !Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: "AI configuration and messages are required."
            });
        }

        const name = String(ai.name || "My AI").slice(0, 80);
        const purpose = String(ai.purpose || "General assistance").slice(0, 1000);
        const personality = String(ai.personality || "Friendly").slice(0, 100);
        const instructions = String(ai.instructions || "").slice(0, 3000);

        const conversation = messages
            .filter(m =>
                m &&
                ["user", "assistant"].includes(m.role) &&
                typeof m.content === "string"
            )
            .slice(-20)
            .map(m => ({
                role: m.role,
                content: m.content.slice(0, 4000)
            }));

        if (conversation.length === 0) {
            return res.status(400).json({
                error: "No valid messages were provided."
            });
        }

        const systemPrompt = `
You are ${name}, a personalised AI created using BM INTELLIGENCE.

Your purpose:
${purpose}

Your personality:
${personality}

Additional creator instructions:
${instructions}

Be helpful, natural, conversational and clear.
Stay focused on your purpose and personality.
Do not claim to have capabilities or information you do not have.
`;

        const response = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${GROQ_API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: GROQ_MODEL,
                    messages: [
                        {
                            role: "system",
                            content: systemPrompt
                        },
                        ...conversation
                    ],
                    temperature: 0.7,
                    max_tokens: 800
                }),
                signal: AbortSignal.timeout(60000)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("Groq API error:", data);
            return res.status(502).json({
                error: "The AI engine could not complete the request."
            });
        }

        const reply = data.choices?.[0]?.message?.content;

        if (!reply) {
            return res.status(502).json({
                error: "The AI engine returned an empty response."
            });
        }

        res.json({
            success: true,
            ai_name: name,
            reply: reply
        });

    } catch (error) {
        console.error("Chat error:", error);

        res.status(500).json({
            error: "An unexpected server error occurred."
        });
    }
});

app.listen(PORT, () => {
    console.log(`BM INTELLIGENCE API running on port ${PORT}`);
});
  
