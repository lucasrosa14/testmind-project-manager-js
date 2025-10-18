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
app.use(express.json());

// Servir arquivos estáticos do frontend (pasta 'public')
app.use(express.static(path.join(__dirname, 'public')));

// Suas rotas API (mantidas)
app.get('/api/projects', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM projects');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar projetos' });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const projectResult = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
    if (projectResult.rows.length === 0) return res.status(404).json({ erro: 'Projeto não encontrado' });

    const teamResult = await pool.query('SELECT name, role FROM team_members WHERE project_id = $1', [id]);
    const bugsResult = await pool.query('SELECT bug_id AS id, title, severity, test_batch, module_affected, date_found FROM bugs WHERE project_id = $1', [id]);

    const project = projectResult.rows[0];
    project.team = teamResult.rows;
    project.bugList = bugsResult.rows;

    res.json(project);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar detalhes do projeto' });
  }
});

// Rotas para usuarios (mantidas)
app.get('/api/usuarios', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM usuarios');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar dados' });
  }
});

app.post('/api/usuarios', async (req, res) => {
  const { nome, idade } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO usuarios (nome, idade) VALUES ($1, $2) RETURNING *',
      [nome, idade]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(400).json({ erro: 'Erro ao inserir dados' });
  }
});

// Fallback para SPA: serve index.html para qualquer rota não atendida (sem acionar path-to-regexp error)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});