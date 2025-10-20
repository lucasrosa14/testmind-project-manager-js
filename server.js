const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const path = require('path'); // Para manipular caminhos de arquivos
const app = express();
const port = 3000;

const pool = new Pool({
  user: 'testmind',
  host: 'localhost',
  database: 'testmind',
  password: 't3stm1nd',
  port: 5432,
});

pool.connect((err, client, release) => {
  if (err) return console.error('Erro ao conectar ao Postgres:', err.stack);
  console.log('Conectado ao PostgreSQL com sucesso!');
  release();
});

app.use(cors());
app.use(express.json()); // <-- importante para ler JSON do POST

// --- Registre rotas API ANTES de servir o SPA ---
const apiRouter = express.Router();

// helper para pegar primeiro nome disponível
function pick(obj, ...names) {
  for (const n of names) {
    if (obj[n] !== undefined && obj[n] !== null) return obj[n];
  }
  return undefined;
}

apiRouter.post('/projects', async (req, res) => {
  try {
    const body = req.body || {};
    const name = pick(body, 'name', 'nome');
    const client = pick(body, 'client', 'cliente');
    const start_date = pick(body, 'start_date', 'startDate', 'start') || null;
    const end_date = pick(body, 'end_date', 'endDate', 'end', 'finish_date') || null;
    const plan = pick(body, 'plan', 'plano') || null;
    const system_type = pick(body, 'system_type', 'systemType', 'type') || null;

    if (!name) return res.status(400).json({ error: 'Campo "name" é obrigatório.' });

    const query = `
      INSERT INTO projects (name, client, start_date, end_date, plan, system_type)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;
    const values = [name, client, start_date, end_date, plan, system_type];

    const result = await pool.query(query, values);
    const created = result.rows[0];

    console.log('Project created:', created);
    return res.status(201).json(created);
  } catch (err) {
    console.error('Erro ao inserir projeto:', err);
    // se erro de coluna (schema diferente) retorna detalhe para debugging
    return res.status(500).json({ error: 'Erro ao criar projeto', detail: err.message });
  }
});

// <-- Adicione estas rotas GET para retornar JSON -->
apiRouter.get('/projects', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM projects ORDER BY start_date DESC NULLS LAST, id DESC');
    return res.json(result.rows);
  } catch (err) {
    console.error('Erro ao buscar projetos:', err);
    return res.status(500).json({ error: 'Erro ao buscar projetos', detail: err.message });
  }
});

apiRouter.get('/projects/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await pool.query('SELECT * FROM projects WHERE id = $1 LIMIT 1', [id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Projeto não encontrado' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao buscar detalhe do projeto:', err);
    return res.status(500).json({ error: 'Erro ao buscar detalhe', detail: err.message });
  }
});

app.use('/api', apiRouter);

// --- então sirva arquivos estáticos da SPA ---
app.use(express.static(path.join(__dirname, 'public')));

// --- e por último o fallback SPA (não captura /api) ---
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});