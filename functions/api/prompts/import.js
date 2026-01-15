export async function onRequest(context) {
  const { request, env } = context;
  if (request.method.toUpperCase() !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), { status: 405, headers: { 'Content-Type': 'application/json' } });
  }
  const raw = await request.json();
  const imported = Array.isArray(raw) ? raw : [raw];
  const current = await env.PROMPTS_KV.get('prompts', 'json');
  const currentData = Array.isArray(current) ? current : [];
  const normalized = imported.map(item => ({
    category: item.category || '未分类',
    use_case: item.use_case || item.title || '未命名案例',
    task_type: item.task_type || '通用',
    input_format: item.input_format || '文本',
    output_format: item.output_format || '文本',
    prompt: item.prompt || item.content || '',
    notes: item.notes || '批量导入'
  }));
  const allData = [...currentData, ...normalized];
  await env.PROMPTS_KV.put('prompts', JSON.stringify(allData));
  return new Response(JSON.stringify({ importedCount: normalized.length }), { status: 201, headers: { 'Content-Type': 'application/json' } });
}
