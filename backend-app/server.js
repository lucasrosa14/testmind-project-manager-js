const express = require('express');
const { Pool } = require('pg'); // Importa o Pool do pg para conexões
const cors = require('cors');
const app = express();
const port = 3000;

// Configuração da conexão com PostgreSQL
// Substitua com suas credenciais reais (use variáveis de ambiente em produção)
const pool = new Pool({
  user: 'testmind',      // Ex: 'postgres'
  host: 'localhost',
  database: 'testmind', // Nome do banco que você criou
  password: 't3stm1nd',
  port: 5432,               // Porta padrão do Postgres
});

// Teste a conexão ao iniciar
pool.connect((err, client, release) => {
  if (err) {
    return console.error('Erro ao conectar ao Postgres:', err.stack);
  }
  console.log('Conectado ao PostgreSQL com sucesso!');
  release();
});

// Middlewares
app.use(cors());            // Permite requisições do frontend
app.use(express.json());    // Para parsear JSON no body das requisições

// Exemplo de rota GET: Buscar dados de uma tabela (assuma uma tabela 'usuarios' com colunas id, nome, idade)
app.get('/api/usuarios', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM usuarios');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar dados' });
  }
});

// Exemplo de rota POST: Inserir dados na tabela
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

// Inicie o servidor
app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});