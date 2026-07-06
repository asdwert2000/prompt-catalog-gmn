const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Настройка лимитов объема данных
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Статические файлы
app.use(express.static(path.join(__dirname, 'public')));

const DATA_FILE = path.join(__dirname, 'prompts.json');

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
}

// Мидлвейр проверки пароля
const checkAdminAuth = (req, res, next) => {
    const clientPassword = req.headers['x-admin-password'];
    if (clientPassword !== '123') {
        return res.status(401).json({ success: false, error: 'Доступ запрещен. Неверный пароль.' });
    }
    next();
};

// Получить все промпты
app.get('/api/prompts', (req, res) => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        res.json(JSON.parse(data));
    } catch (err) {
        res.status(500).json({ success: false, error: 'Ошибка чтения базы данных' });
    }
});

// Добавить промпт
app.post('/api/prompts', checkAdminAuth, (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        
        const newPrompt = {
            id: Date.now(),
            title: req.body.title || 'Без названия',
            model: req.body.model || 'Не указана',
            type: req.body.type || 'text',
            promptText: req.body.promptText || '',
            outputUrl: req.body.outputUrl || ''
        };
        
        data.push(newPrompt);
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        res.status(201).json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// НОВОЕ: Изменить существующий промпт (Защищено паролем)
app.put('/api/prompts/:id', checkAdminAuth, (req, res) => {
    try {
        const targetId = parseInt(req.params.id);
        let data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        
        const index = data.findIndex(prompt => prompt.id === targetId);
        if (index === -1) {
            return res.status(404).json({ success: false, error: 'Промпт не найден' });
        }
        
        // Обновляем поля, если они присланы, иначе оставляем старые
        data[index] = {
            ...data[index],
            title: req.body.title || data[index].title,
            model: req.body.model || data[index].model,
            type: req.body.type || data[index].type,
            promptText: req.body.promptText || data[index].promptText,
            outputUrl: req.body.outputUrl !== undefined ? req.body.outputUrl : data[index].outputUrl
        };
        
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Удалить промпт
app.delete('/api/prompts/:id', checkAdminAuth, (req, res) => {
    try {
        const targetId = parseInt(req.params.id);
        let data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        
        const filteredData = data.filter(prompt => prompt.id !== targetId);
        
        fs.writeFileSync(DATA_FILE, JSON.stringify(filteredData, null, 2));
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`==================================================`);
    console.log(` СЕРВЕР ЗАПУЩЕН И ОБНОВЛЕН: http://localhost:${PORT}`);
    console.log(`==================================================`);
});