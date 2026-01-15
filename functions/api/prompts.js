export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
  };

  // 处理预检请求
  if (method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // GET: 读取列表
  if (method === "GET") {
    const data = await env.PROMPTS_KV.get("prompts", "json");
    return new Response(JSON.stringify(data || []), { headers: corsHeaders });
  }

  // POST: 新增单条
  if (method === "POST") {
    try {
      const body = await request.json();
      const newPrompt = {
        category: body.category || '未分类',
        use_case: body.title || body.use_case || '未命名案例',
        task_type: body.task_type || '通用',
        input_format: body.input_format || '文本',
        output_format: body.output_format || '文本',
        prompt: body.content || body.prompt || '',
        notes: body.notes || '用户手动添加'
      };

      const current = await env.PROMPTS_KV.get('prompts', 'json') || [];
      const updated = [...current, newPrompt];
      await env.PROMPTS_KV.put('prompts', JSON.stringify(updated));

      return new Response(JSON.stringify(newPrompt), { status: 201, headers: corsHeaders });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
    }
  }

  return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
}