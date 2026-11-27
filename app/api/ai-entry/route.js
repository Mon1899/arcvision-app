export async function POST(req) {
  try {
    const { text, categories, currency, todayDate } = await req.json();
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return Response.json({ error: 'ANTHROPIC_API_KEY is not configured on the server.' }, { status: 500 });
    }

    const catNames = (categories || []).join(', ');
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: `You help a construction supervision engineer log entries into a budget ledger from a plain-language note. Today's date is ${todayDate}. The project's categories are: ${catNames}. The project currency is ${currency}.

Note: "${text}"

Decide whether this describes an EXPENSE (money spent on the renovation), a PAYMENT (money the client gave the engineer), or a REFUND (money returned to the client). Respond with ONLY raw JSON, no markdown fences, no preamble, in exactly this shape:
{"type":"expense" or "payment" or "refund","date":"YYYY-MM-DD","amount": number or null,"description":"short string","category_guess": one of [${catNames}] or null (only used for expense),"paid_by":"engineer" or "client-direct" (only used for expense; default "engineer" if unclear)}
If the date isn't mentioned, use today's date. If the amount is genuinely unclear, use null.`
        }]
      })
    });

    const data = await response.json();
    const textBlock = (data.content || []).find(b => b.type === 'text');
    if (!textBlock) throw new Error('No text in response');
    const clean = textBlock.text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    return Response.json(parsed);
  } catch (err) {
    return Response.json({ error: 'ai_entry_failed' }, { status: 200 });
  }
}
