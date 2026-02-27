require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const app = express();

// ==================== MIDDLEWARES ====================
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

// ==================== CONEXÃO ====================
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB conectado"))
  .catch((err) => console.error("Erro ao conectar no MongoDB:", err));

// ==================== MODEL ====================
const Pessoa = require("./models/pessoa");

// ==================== HELPERS ====================

/**
 * Verifica se o id informado é um ObjectId válido do MongoDB.
 * Retorna 400 caso inválido, evitando stack traces desnecessários.
 */
function validarId(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ erro: "ID inválido" });
    return false;
  }
  return true;
}

// ==================== CRUD ====================

/**
 * CREATE
 * POST /pessoas
 * Body: { nome, email, telefone }
 *
 * DESAFIO 4 — Validação no back-end:
 *   - Nome é obrigatório
 *   - Email é obrigatório
 *
 * Retorna 201 (Created) com o documento salvo.
 * Retorna 422 (Unprocessable Entity) se nome ou email estiverem vazios.
 */
app.post("/pessoas", async (req, res) => {
  const { nome, email, telefone } = req.body;

  // ---- Validação manual (Desafio 4) ----
  const erros = [];
  if (!nome || nome.trim() === "") erros.push("O campo 'nome' é obrigatório.");
  if (!email || email.trim() === "") erros.push("O campo 'email' é obrigatório.");

  if (erros.length > 0) {
    return res.status(422).json({ erros });
  }
  // ---- fim da validação ----

  try {
    const pessoa = new Pessoa({ nome: nome.trim(), email: email.trim(), telefone });
    const salva = await pessoa.save();
    res.status(201).json(salva);
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

/**
 * READ (com busca por nome e ordenação por data)
 * GET /pessoas?nome=João
 *
 * DESAFIO 2 — Busca por Nome:
 *   Query param opcional: ?nome=...
 *   Busca parcial e case-insensitive usando RegExp.
 *
 * DESAFIO 3 — Ordenar por Data:
 *   Sempre retorna do mais recente para o mais antigo (dataCadastro: -1).
 *
 * Retorna 200 com a lista de pessoas.
 */
app.get("/pessoas", async (req, res) => {
  try {
    const filtro = {};

    // Desafio 2 — filtro de busca por nome (parcial, sem diferenciar maiúsculas)
    if (req.query.nome && req.query.nome.trim() !== "") {
      filtro.nome = { $regex: req.query.nome.trim(), $options: "i" };
    }

    // Desafio 3 — ordena do mais recente para o mais antigo
    const pessoas = await Pessoa.find(filtro).sort({ dataCadastro: -1 });
    res.status(200).json(pessoas);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

/**
 * READ ONE
 * GET /pessoas/:id
 * Retorna 200 com a pessoa encontrada, ou 404 se não existir.
 */
app.get("/pessoas/:id", async (req, res) => {
  if (!validarId(req, res)) return;
  try {
    const pessoa = await Pessoa.findById(req.params.id);
    if (!pessoa) return res.status(404).json({ erro: "Pessoa não encontrada" });
    res.status(200).json(pessoa);
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

/**
 * UPDATE
 * PUT /pessoas/:id
 * Body: campos a atualizar (ex: { nome, email, telefone })
 *
 * DESAFIO 4 — Validação no back-end (também no PUT):
 *   Se nome ou email forem enviados vazios, retorna 422.
 *
 * Retorna 200 com o documento atualizado, ou 404 se não existir.
 */
app.put("/pessoas/:id", async (req, res) => {
  if (!validarId(req, res)) return;

  const { nome, email, telefone } = req.body;

  // ---- Validação manual (Desafio 4) ----
  const erros = [];
  if (nome !== undefined && nome.trim() === "") erros.push("O campo 'nome' não pode ser vazio.");
  if (email !== undefined && email.trim() === "") erros.push("O campo 'email' não pode ser vazio.");

  if (erros.length > 0) {
    return res.status(422).json({ erros });
  }
  // ---- fim da validação ----

  // Monta o objeto de atualização apenas com os campos enviados
  const atualizacao = {};
  if (nome !== undefined) atualizacao.nome = nome.trim();
  if (email !== undefined) atualizacao.email = email.trim();
  if (telefone !== undefined) atualizacao.telefone = telefone;

  try {
    const atualizada = await Pessoa.findByIdAndUpdate(req.params.id, atualizacao, {
      new: true,
      runValidators: true,
    });
    if (!atualizada)
      return res.status(404).json({ erro: "Pessoa não encontrada" });
    res.status(200).json(atualizada);
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

/**
 * DELETE
 * DELETE /pessoas/:id
 * Retorna 200 com mensagem de confirmação, ou 404 se não existir.
 */
app.delete("/pessoas/:id", async (req, res) => {
  if (!validarId(req, res)) return;
  try {
    const removida = await Pessoa.findByIdAndDelete(req.params.id);
    if (!removida)
      return res.status(404).json({ erro: "Pessoa não encontrada" });
    res.status(200).json({ mensagem: "Pessoa removida com sucesso" });
  } catch (err) {
    res.status(500).json({ erro: err.message });
  }
});

// ==================== SERVIDOR ====================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
