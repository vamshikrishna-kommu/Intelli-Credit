const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  const prompt = `
    You are an elite financial M&A and credit risk analyst.
    Analyze the following document text and extract the core financial metrics required for a credit appraisal.
    Return ONLY a valid JSON object matching this exact schema:
    {
      "companyName": "Name of the Company (string)",
      "financials": {
        "revenue": "Total Gross Revenue/Turnover (strict integer in INR. E.g., if it says 120 Cr, output 1200000000)",
        "netProfit": "Net Profit/PAT (strict integer in INR)",
        "debtObligations": "Total Debt/Borrowings (strict integer in INR)",
        "cashFlow": "Operating Cash Flow (strict integer in INR)",
        "bankCredits": "Bank Credits/Deposits recognized (strict integer in INR)"
      }
    }
    Do not include markdown blocks like \`\`\`json. Just the raw JSON string.
    If a metric is missing, estimate it logically based on sector averages or return 0.

    Document Text:
    Acme Corp reported 150 Cr in revenue, 20 Cr in net profit, 50 Cr in debt, 25 Cr in cash flow, and 120 Cr in bank credits.
  `;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });
    console.log("Raw Response:", response.text);
    const cleanJsonStr = response.text.replace(/```json/g, '').replace(/```/g, '').trim();
    console.log("Cleaned:", cleanJsonStr);
    console.log("Parsed:", JSON.parse(cleanJsonStr));
  } catch (err) {
    console.error("Error:", err);
  }
}

test();
