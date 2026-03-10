require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');
const ai = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'AIzaSy...Your-API-Key-Here' 
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) 
  : null;

async function testGemini() {
    if (!ai) return console.log("AI is null, key not found!");
    try {
        const textContent = `The company reported Rs. 150.5 Cr in Revenue and 25 Cr net profit. Total debt is 40.2 Cr. Operating cash flow is 30 Cr. Bank credits amount to 140 Cr. Expenses are 100 Cr.`;
        const prompt = `
      You are a senior credit analyst. Extract the primary financial metrics from the document below.
      IMPORTANT: Return ONLY valid JSON, strictly matching the keys below. Replace missing values with 0. 
      DO NOT include currency symbols or text, ONLY numeric values in Lakhs or Crores as they appear.

      {
        "financials": {
          "revenue": 0, "netProfit": 0, "totalDebt": 0, "operatingCashFlow": 0, "bankCredits": 0, "expenses": 0
        }
      }

      Document Text: 
      ${textContent ? textContent.substring(0, 30000) : "empty"}
    `;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
        console.log("RAW AI RESPONSE:", response.text);
        
        const match = (response.text || "").match(/\{[\s\S]*\}/);
        if (!match) throw new Error("No JSON in AI response");
        
        let parsed = JSON.parse(match[0]);
        if (!parsed.financials) parsed = { financials: parsed };
        
        const safeNum = (val) => {
          const num = Number(String(val).replace(/[^0-9.-]+/g,""));
          return isNaN(num) ? 0 : num;
        };

        if (parsed.financials) {
          for (const k in parsed.financials) {
            parsed.financials[k] = safeNum(parsed.financials[k]);
          }
        }
        console.log("PARSED SAFE FINANCIALS:", parsed);
    } catch(e) {
        console.error(e);
    }
}
testGemini();
