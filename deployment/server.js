import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'tschz.json');

app.use(cors());
app.use(express.json());

// Serve static files from the React app
app.use(express.static(path.join(__dirname, 'dist')));

// GET /api/prompts - 读取提示词
app.get('/api/prompts', async (req, res) => {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    const prompts = JSON.parse(data || '[]');
    res.json(prompts);
  } catch (error) {
    console.error('Error reading file:', error);
    // 如果文件不存在，返回空数组
    if (error.code === 'ENOENT') {
      res.json([]);
    } else {
      res.status(500).json({ error: 'Failed to read prompts' });
    }
  }
});

// POST /api/prompts - 添加新提示词
app.post('/api/prompts', async (req, res) => {
  try {
    const newPrompt = req.body;

    const promptToSave = {
      category: newPrompt.category || "未分类",
      use_case: newPrompt.title || newPrompt.use_case || "未命名案例",
      task_type: newPrompt.task_type || "通用",
      input_format: newPrompt.input_format || "文本",
      output_format: newPrompt.output_format || "文本",
      prompt: newPrompt.content || newPrompt.prompt || "",
      notes: newPrompt.notes || "用户手动添加"
    };

    // Read existing
    let currentData = [];
    try {
      const fileContent = await fs.readFile(DATA_FILE, 'utf-8');
      currentData = JSON.parse(fileContent || '[]');
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    currentData.push(promptToSave);

    // Write back
    await fs.writeFile(DATA_FILE, JSON.stringify(currentData, null, 2), 'utf-8');

    res.status(201).json(promptToSave);
  } catch (error) {
    console.error('Error saving prompt:', error);
    res.status(500).json({ error: 'Failed to save prompt' });
  }
});

// POST /api/prompts/import - 批量导入提示词
app.post('/api/prompts/import', async (req, res) => {
  try {
    const raw = req.body;
    const imported = Array.isArray(raw) ? raw : [raw];

    let currentData = [];
    try {
      const fileContent = await fs.readFile(DATA_FILE, 'utf-8');
      currentData = JSON.parse(fileContent || '[]');
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    const normalized = imported.map(item => ({
      category: item.category || "未分类",
      use_case: item.use_case || item.title || "未命名案例",
      task_type: item.task_type || "通用",
      input_format: item.input_format || "文本",
      output_format: item.output_format || "文本",
      prompt: item.prompt || item.content || "",
      notes: item.notes || "批量导入"
    }));

    const allData = [...currentData, ...normalized];

    await fs.writeFile(DATA_FILE, JSON.stringify(allData, null, 2), 'utf-8');

    res.status(201).json({ importedCount: normalized.length });
  } catch (error) {
    console.error('Error importing prompts:', error);
    res.status(500).json({ error: 'Failed to import prompts' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
