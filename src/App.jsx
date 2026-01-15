import { useState, useEffect } from 'react';

function App() {
  const [prompts, setPrompts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState(null);
  const [formData, setFormData] = useState({ title: '', content: '', category: '' });
  const [loading, setLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');

  // 获取提示词列表
  useEffect(() => {
    fetchPrompts();
  }, []);

  const fetchPrompts = async () => {
    try {
      const response = await fetch('/api/prompts');
      const data = await response.json();
      setPrompts(data);
    } catch (error) {
      console.error('Failed to fetch prompts:', error);
    }
  };

  // 固定分类列表
  const BROAD_CATEGORIES = ['全部', '图像生成', '编程', '角色扮演', '写作', '其他'];

  // 映射函数：将具体分类映射到固定大类
  const getBroadCategory = (specificCategory) => {
    if (!specificCategory) return '其他';
    const cat = specificCategory.toLowerCase();
    
    if (cat.includes('图像生成') || cat.includes('图生图') || cat.includes('文生图')) return '图像生成';
    if (cat.includes('编程') || cat.includes('代码') || cat.includes('开发') || cat.includes('html') || cat.includes('css') || cat.includes('js')) return '编程';
    if (cat.includes('角色') || cat.includes('扮演') || cat.includes('模拟')) return '角色扮演';
    if (cat.includes('写作') || cat.includes('文章') || cat.includes('文案') || cat.includes('故事')) return '写作';
    
    return '其他';
  };

  // 根据分类和搜索关键词筛选提示词
  const filteredPrompts = prompts.filter(p => {
    // 1. 分类筛选
    const categoryMatch = selectedCategory === '全部' || getBroadCategory(p.category) === selectedCategory;
    
    // 2. 搜索筛选
    const searchLower = searchQuery.toLowerCase();
    const searchMatch = !searchQuery || 
      (p.prompt && p.prompt.toLowerCase().includes(searchLower)) ||
      (p.use_case && p.use_case.toLowerCase().includes(searchLower)) ||
      (p.category && p.category.toLowerCase().includes(searchLower));

    return categoryMatch && searchMatch;
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/prompts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        await fetchPrompts(); // 刷新列表
        setIsModalOpen(false);
        setFormData({ title: '', content: '' }); // 重置表单
      } else {
        alert('保存失败，请重试');
      }
    } catch (error) {
      console.error('Error saving prompt:', error);
      alert('发生错误');
    } finally {
      setLoading(false);
    }
  };

  const handleImportFileChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    setImportError('');
    setImportLoading(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        let text = event.target.result || '';

        if (typeof text === 'string') {
          text = text.trim();
          if (text.charCodeAt(0) === 0xfeff) {
            text = text.slice(1).trim();
          }
        }

        const parsed = JSON.parse(text || '[]');
        const json = Array.isArray(parsed) ? parsed : [parsed];

        const response = await fetch('/api/prompts/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(json),
        });

        if (!response.ok) {
          throw new Error('导入失败');
        }

        await fetchPrompts();
        setIsImportModalOpen(false);
        e.target.value = '';
      } catch (err) {
        console.error('Error importing prompts:', err);
        setImportError('导入失败，请检查 JSON 格式是否正确');
      } finally {
        setImportLoading(false);
      }
    };

    reader.onerror = () => {
      setImportLoading(false);
      setImportError('读取文件失败，请重试');
    };

    reader.readAsText(file, 'utf-8');
  };

  const totalCount = prompts.length;
  const visibleCount = filteredPrompts.length;

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      {/* 顶部导航 */}
      <div className="max-w-7xl mx-auto flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Prompt Manager</h1>
          <p className="text-sm text-gray-500 mt-1">
            当前显示 {visibleCount} 条提示词
            {totalCount > 0 && visibleCount !== totalCount && (
              <>（总共 {totalCount} 条）</>
            )}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-2 px-4 rounded-lg shadow-sm transition duration-200 border border-gray-200"
          >
            批量导入
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg shadow-md transition duration-200"
          >
            新增提示词
          </button>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="relative">
          <input
            type="text"
            placeholder="搜索提示词内容、标题..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />
          <svg className="w-5 h-5 text-gray-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* 分类筛选栏 */}
      <div className="max-w-7xl mx-auto mb-8 overflow-x-auto pb-2">
        <div className="flex gap-2">
          {BROAD_CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 提示词列表 (Grid 布局) */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPrompts.map((item, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100 flex flex-col">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-gray-800 line-clamp-1" title={item.use_case}>
                {item.use_case || '无标题'}
              </h2>
            </div>
            
            {/* 标签区域 */}
            <div className="flex flex-wrap gap-2 mb-4">
              {item.category && (
                <span className="bg-indigo-50 text-indigo-700 text-xs px-2 py-1 rounded-full">
                  {item.category}
                </span>
              )}
              {item.task_type && (
                <span className="bg-emerald-50 text-emerald-700 text-xs px-2 py-1 rounded-full">
                  {item.task_type}
                </span>
              )}
            </div>

            <div className="flex-grow">
              <p className="text-gray-600 text-sm line-clamp-4 mb-4 whitespace-pre-wrap">
                {item.prompt}
              </p>
            </div>

            <div className="pt-4 border-t border-gray-50 mt-auto flex justify-between items-center">
              <span className="text-xs text-gray-400">
                输入格式: {item.input_format || 'N/A'}
              </span>
              <button
                onClick={() => setSelectedPrompt(item)}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                查看详情
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 详情模态框 */}
      {selectedPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-6 animate-fade-in-up max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-bold text-gray-900 pr-8">
                {selectedPrompt.use_case}
              </h3>
              <button
                onClick={() => setSelectedPrompt(null)}
                className="text-gray-400 hover:text-gray-600 flex-shrink-0"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-6">
              {/* 元数据 */}
              <div className="flex flex-wrap gap-2">
                {selectedPrompt.category && (
                  <span className="bg-indigo-50 text-indigo-700 text-sm px-3 py-1 rounded-full font-medium">
                    {selectedPrompt.category}
                  </span>
                )}
                {selectedPrompt.task_type && (
                  <span className="bg-emerald-50 text-emerald-700 text-sm px-3 py-1 rounded-full font-medium">
                    {selectedPrompt.task_type}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 bg-gray-50 p-4 rounded-lg">
                <div>
                  <span className="font-semibold block text-gray-900 mb-1">输入格式:</span>
                  {selectedPrompt.input_format || 'N/A'}
                </div>
                <div>
                  <span className="font-semibold block text-gray-900 mb-1">输出格式:</span>
                  {selectedPrompt.output_format || 'N/A'}
                </div>
              </div>

              <div>
                <h4 className="text-lg font-bold text-gray-900 mb-2">提示词内容</h4>
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 relative group">
                  <pre className="whitespace-pre-wrap text-gray-700 font-mono text-sm">
                    {selectedPrompt.prompt}
                  </pre>
                  <button
                    onClick={() => navigator.clipboard.writeText(selectedPrompt.prompt)}
                    className="absolute top-2 right-2 p-2 bg-white rounded-md shadow-sm opacity-0 group-hover:opacity-100 transition-opacity text-gray-500 hover:text-blue-600"
                    title="复制"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                  </button>
                </div>
              </div>

              {selectedPrompt.notes && (
                <div>
                  <h4 className="text-lg font-bold text-gray-900 mb-2">备注</h4>
                  <p className="text-gray-600 bg-yellow-50 p-4 rounded-lg border border-yellow-100">
                    {selectedPrompt.notes}
                  </p>
                </div>
              )}
            </div>
            
            <div className="mt-8 flex justify-end">
              <button
                onClick={() => setSelectedPrompt(null)}
                className="px-6 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg transition"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 新增提示词模态框 */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">添加新提示词</h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  标题 (Use Case)
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="例如：美国餐车历史信息图"
                  required
                />
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  分类 (Category)
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="" disabled>请选择分类</option>
                  {BROAD_CATEGORIES.filter(c => c !== '全部').map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="block text-gray-700 text-sm font-bold mb-2">
                  内容 (Prompt)
                </label>
                <textarea
                  name="content"
                  value={formData.content}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-32"
                  placeholder="请输入具体的提示词内容..."
                  required
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
                >
                  {loading ? '保存中...' : '保存'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isImportModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 animate-fade-in-up">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900">批量导入提示词</h3>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                请选择一个 JSON 文件，格式需与当前使用的提示词文件一致（数组，每一项是一个提示词对象）。
              </p>

              <input
                type="file"
                accept="application/json"
                onChange={handleImportFileChange}
                className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />

              {importError && (
                <p className="text-sm text-red-600">{importError}</p>
              )}

              <div className="flex justify-end mt-4">
                <button
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition"
                  disabled={importLoading}
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
