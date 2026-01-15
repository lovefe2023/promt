export async function onRequest(context) {
  const { request, env } = context;
  const method = request.method.toUpperCase();

  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json;charset=UTF-8",
  };

  // 1. 处理 OPTIONS 预检请求 (解决批量导入时的 405 错误)
  if (method === "OPTIONS") {
    return new Response(null, { 
      status: 204, 
      headers: corsHeaders 
    });
  }

  // 2. 只允许 POST 请求进行导入
  if (method === "POST") {
    try {
      const raw = await request.json();
      // 确保数据是数组格式，如果只有单条也转成数组处理
      const imported = Array.isArray(raw) ? raw : [raw];
      
      // 读取现有数据
      const currentData = await env.PROMPTS_KV.get("prompts", "json") || [];

      // 数据标准化与清洗
      const normalized = imported.map(item => ({
        category: item.category || '未分类',
        use_case: item.use_case || item.title || '未命名案例',
        task_type: item.task_type || '通用',
        input_format: item.input_format || '文本',
        output_format: item.output_format || '文本',
        prompt: item.prompt || item.content || '',
        notes: item.notes || '批量导入',
        id: Date.now() + Math.random() // 生成唯一ID防止冲突
      }));

      // 合并新老数据 (新导入的排在最前面)
      const allData = [...normalized, ...currentData];
      
      // 保存回 KV 数据库
      await env.PROMPTS_KV.put("prompts", JSON.stringify(allData));

      return new Response(JSON.stringify({ 
        success: true, 
        importedCount: normalized.length 
      }), { 
        status: 201, 
        headers: corsHeaders 
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: "导入失败: " + err.message }), { 
        status: 500, 
        headers: corsHeaders 
      });
    }
  }

  return new Response(JSON.stringify({ error: "Method Not Allowed" }), { 
    status: 405, 
    headers: corsHeaders 
  });
}