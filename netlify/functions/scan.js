const INVOICE_SCHEMA_TEXT = `Return ONLY valid JSON with this exact shape:
{
  "vendor": "company/brand name shown on the invoice",
  "supplier": "distributor/supplier name, or same as vendor if not separate",
  "invoice_number": "invoice number if visible, otherwise empty string",
  "date": "invoice date in YYYY-MM-DD if possible, otherwise visible date text",
  "items": "short comma-separated list of main products/items",
  "subtotal": "subtotal number only, no currency sign, empty if not visible",
  "tax": "tax number only, no currency sign, empty if not visible",
  "total_price": "grand total number only, no currency sign, empty if not visible",
  "amount_paid": "amount paid number only, no currency sign, empty if not visible",
  "case_count": "number of cases if LCBO/alcohol delivery, otherwise empty string",
  "is_lcbo": true or false,
  "confidence": number from 0 to 100,
  "needs_review": true if any important field is unclear/missing/guessed, otherwise false,
  "notes": "brief note about unclear fields or assumptions, empty if none"
}`;
exports.handler = async (event) => {
  const headers = {"Content-Type":"application/json","Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Content-Type","Access-Control-Allow-Methods":"POST, OPTIONS"};
  if (event.httpMethod === "OPTIONS") return {statusCode:200,headers,body:""};
  if (event.httpMethod !== "POST") return {statusCode:405,headers,body:JSON.stringify({error:"Method not allowed"})};
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    const model = process.env.CLAUDE_MODEL || "claude-sonnet-4-6";
    if (!apiKey) return {statusCode:500,headers,body:JSON.stringify({error:"Missing ANTHROPIC_API_KEY in Netlify environment variables."})};
    const body = JSON.parse(event.body || "{}");
    const {base64, media_type, filename, dealer, store} = body;
    if (!base64 || !media_type) return {statusCode:400,headers,body:JSON.stringify({error:"Missing image data."})};
    const request = {
      model, max_tokens: 1400,
      system: `You are an expert invoice data extraction engine for Circle K dealer operations in Canada.
Accuracy rules:
- Do not invent values.
- If a field is unclear, leave it empty and set needs_review true.
- Preserve supplier/vendor names exactly when readable.
- Totals must be numeric strings only; no dollar signs.
- LCBO/alcohol deliveries often care about case count more than total price.
- Return only valid JSON. No markdown. No commentary.
${INVOICE_SCHEMA_TEXT}`,
      messages: [{role:"user", content:[
        {type:"image", source:{type:"base64", media_type, data:base64}},
        {type:"text", text:`Extract invoice data from this image.
Filename: ${filename || ""}
Dealer: ${dealer || ""}
Store: ${store || ""}
Double-check vendor, supplier, invoice number, date, total amount, paid amount, and LCBO case count if applicable.
${INVOICE_SCHEMA_TEXT}`}
      ]}]
    };
    const response = await fetch("https://api.anthropic.com/v1/messages", {method:"POST", headers:{"Content-Type":"application/json","x-api-key":apiKey,"anthropic-version":"2023-06-01"}, body:JSON.stringify(request)});
    const data = await response.json();
    if (!response.ok) { const msg = data?.error?.message || data?.error || "Claude API error"; return {statusCode:response.status,headers,body:JSON.stringify({error:msg})}; }
    const text = (data.content || []).map(part => part.text || "").join("").trim();
    const cleaned = text.replace(/```json|```/g, "").trim();
    let parsed;
    try { parsed = JSON.parse(cleaned); } catch(e) { return {statusCode:502,headers,body:JSON.stringify({error:"AI returned invalid JSON. Try a clearer photo.", raw:cleaned.slice(0,500)})}; }
    parsed.vendor = parsed.vendor || ""; parsed.supplier = parsed.supplier || ""; parsed.invoice_number = parsed.invoice_number || ""; parsed.date = parsed.date || ""; parsed.items = parsed.items || ""; parsed.subtotal = parsed.subtotal || ""; parsed.tax = parsed.tax || ""; parsed.total_price = parsed.total_price || ""; parsed.amount_paid = parsed.amount_paid || ""; parsed.case_count = parsed.case_count || ""; parsed.is_lcbo = parsed.is_lcbo === true || parsed.is_lcbo === "true"; parsed.confidence = Math.max(0, Math.min(100, Number(parsed.confidence || 0))); parsed.needs_review = parsed.needs_review === true || parsed.needs_review === "true" || parsed.confidence < 85 || !parsed.vendor || (!parsed.total_price && !parsed.case_count); parsed.notes = parsed.notes || "";
    return {statusCode:200,headers,body:JSON.stringify(parsed)};
  } catch(error) { return {statusCode:500,headers,body:JSON.stringify({error:error.message || "Server error"})}; }
};
