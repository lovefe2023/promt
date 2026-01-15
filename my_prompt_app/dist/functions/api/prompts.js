export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);

  // 1. 定义统一的响应头 (解决跨域 CORS 和 JSON 格式问题)
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json;charset=UTF-8",
  };

  // 2. 核心修复：处理浏览器发送的 OPTIONS 预检请求
  // 如果不处理这个，POST 请求在跨域时会直接报 405 错误
  if (method === "OPTIONS") {
    return new Response(null, { 
      status: 204, 
      headers: corsHeaders 
    });
  }

  // 3. 处理 GET 请求：从 KV 读取提示词列表
  if (method === "GET") {
    try {
      // 从名为 PROMPTS_KV 的绑定中读取键为 'prompts' 的数据
      const data = await env.PROMPTS_KV.get("prompts", "json");
      // 如果数据库是空的，返回空数组 [] 而不是 null，防止前端解析失败
      return new Response(JSON.stringify(data || []), { 
        status: 200, 
        headers: corsHeaders 
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: "读取数据库失败: " + err.message }), { 
        status: 500, 
        headers: corsHeaders 
      });
    }
  }

  // 4. 处理 POST 请求：将新提示词存入 KV
  if (method === "POST") {
    try {
      const body = await request.json();
      
      // 数据标准化处理
      const newEntry = {
        category: body.category || '未分类',
        use_case: body.use_case || body.title || '未命名案例',
        task_type: body.task_type || '通用',
        input_format: body.input_format || '文本',
        output_format: body.output_format || '文本',
        prompt: body.prompt || body.content || '',
        notes: body.notes || '',
        id: Date.now() // 增加唯一ID
      };

      // 先读取现有数据
      const currentData = await env.PROMPTS_KV.get("prompts", "json") || [];
      // 将新条目插入数组顶部
      const updatedData = [newEntry, ...currentData];
      
      // 写回 KV 数据库
      await env.PROMPTS_KV.put("prompts", JSON.stringify(updatedData));

      return new Response(JSON.stringify({ success: true, data: newEntry }), { 
        status: 201, 
        headers: corsHeaders 
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: "保存失败: " + err.message }), { 
        status: 500, 
        headers: corsHeaders 
      });
    }
  }

  // 5. 其他请求方式返回 405
  return new Response(JSON.stringify({ error: "Method Not Allowed" }), { 
    status: 405, 
    headers: corsHeaders 
  });
}