const api = "http://localhost:3000/pessoas";

// ==================== MENSAGENS ====================

/**
 * Exibe uma mensagem de SUCESSO no elemento <p id="mensagem">.
 * Some automaticamente após 3 segundos.
 */
function mostrarSucesso(msg) {
  const el = document.getElementById("mensagem");
  el.textContent = msg;
  el.style.color = "green";
  setTimeout(() => el.textContent = "", 3000);
}

/**
 * Exibe uma mensagem de ERRO no elemento <p id="mensagem">.
 * Some automaticamente após 3 segundos.
 */
function mostrarErro(msg) {
  const el = document.getElementById("mensagem");
  el.textContent = msg;
  el.style.color = "red";
  setTimeout(() => el.textContent = "", 3000);
}

/**
 * Limpa a mensagem do elemento <p id="mensagem">.
 */
function esconderMensagem() {
  const el = document.getElementById("mensagem");
  el.textContent = "";
}

// ==================== CARREGAR / BUSCA ====================

/**
 * Carrega todas as pessoas (sem filtro) ao iniciar a página.
 * DESAFIO 3: ordenação já vem do back-end (mais recente primeiro).
 */
async function carregar() {
  await buscar("");
}

/**
 * DESAFIO 2 — Busca por Nome
 * Lê o campo de busca e envia ?nome=... para o back-end.
 * Se o campo estiver vazio, retorna todos.
 */
async function buscar(termoBusca) {
  // Se chamado sem argumento, lê o campo de busca do HTML
  if (termoBusca === undefined) {
    termoBusca = document.getElementById("busca").value.trim();
  }

  const url = termoBusca ? `${api}?nome=${encodeURIComponent(termoBusca)}` : api;

  const res = await fetch(url);
  const pessoas = await res.json();

  const lista = document.getElementById("lista");
  const contador = document.getElementById("contador");

  lista.innerHTML = "";

  if (!Array.isArray(pessoas) || pessoas.length === 0) {
    lista.innerHTML = `<li class="vazio">Nenhuma pessoa encontrada.</li>`;
    contador.textContent = "(0)";
    return;
  }

  contador.textContent = `(${pessoas.length})`;

  pessoas.forEach(p => {
    // Formata a data de cadastro (DESAFIO 3 — exibe do mais recente para o mais antigo)
    const data = new Date(p.dataCadastro).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    lista.innerHTML += `
      <li>
        <div class="info">
          <strong>${p.nome}</strong>
          <span>${p.email}</span>
          <span>${p.telefone ? "📞 " + p.telefone : "Sem telefone"}</span>
          <span class="data">🗓 ${data}</span>
        </div>
        <div class="acoes">
          <button class="btn-editar" onclick="editar('${p._id}', '${p.nome}', '${p.email}', '${p.telefone || ''}')">✏️ Editar</button>
          <button class="btn-excluir" onclick="deletar('${p._id}')">🗑️ Excluir</button>
        </div>
      </li>
    `;
  });
}

// ==================== SALVAR ====================

/**
 * DESAFIO 4 — Validação no front-end (reforça o back-end)
 * Também trata as mensagens de erro retornadas pelo back-end.
 */
async function salvar() {
  const id       = document.getElementById("id").value;
  const nome     = document.getElementById("nome").value.trim();
  const email    = document.getElementById("email").value.trim();
  const telefone = document.getElementById("telefone").value.trim();

  // --- Validação front-end ---

  // Nome e e-mail são obrigatórios
  if (!nome || !email) {
    mostrarErro("⚠️ Nome e e-mail são obrigatórios!");
    return;
  }

  // Validação de e-mail (regex)
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    mostrarErro("⚠️ E-mail inválido!");
    return;
  }

  // Validação de telefone (opcional)
  // Remove máscara (espaços, hífen, parênteses, +) antes de validar
  const telefoneNumeros = telefone.replace(/[\s()\-+]/g, "");
  if (telefone && (!/^\d+$/.test(telefoneNumeros) || telefoneNumeros.length < 8 || telefoneNumeros.length > 15)) {
    mostrarErro("⚠️ Telefone inválido! Use entre 8 e 15 dígitos. Ex: (11) 99999-9999 ou 11999999999");
    return;
  }

  // --- Envio para o back-end ---
  esconderMensagem();

  let res;  // ← variável declarada AQUI e recebe o retorno do fetch abaixo

  if (id) {
    // Atualizar (PUT)
    res = await fetch(`${api}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome, email, telefone })
    });
  } else {
    // Criar (POST)
    res = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome, email, telefone })
    });
  }

  // --- Trata erros retornados pelo back-end (Desafio 4) ---
  if (!res.ok) {
    const corpo = await res.json();
    const msgs = corpo.erros ? corpo.erros.join(" | ") : (corpo.erro || "Erro ao salvar.");
    mostrarErro("⚠️ " + msgs);
    return;  // ← para aqui; NÃO limpa nem recarrega
  }

  // Tudo certo!
  mostrarSucesso(id ? "✅ Cadastro atualizado com sucesso!" : "✅ Cadastro realizado com sucesso!");
  limpar();
  carregar();
}

// ==================== EDITAR ====================

function editar(id, nome, email, telefone) {
  document.getElementById("id").value        = id;
  document.getElementById("nome").value      = nome;
  document.getElementById("email").value     = email;
  document.getElementById("telefone").value  = telefone;

  document.getElementById("btn-salvar").textContent    = "💾 Atualizar";
  document.getElementById("btn-cancelar").style.display = "inline-block";

  // Rola para o formulário
  document.querySelector(".form-box").scrollIntoView({ behavior: "smooth" });
}

// ==================== DELETAR ====================

async function deletar(id) {
  if (!confirm("Tem certeza que deseja excluir este registro?")) return;
  await fetch(`${api}/${id}`, { method: "DELETE" });
  carregar();
}

// ==================== BUSCA (botões) ====================

function limparBusca() {
  document.getElementById("busca").value = "";
  carregar();
}

// ==================== LIMPAR FORMULÁRIO ====================

function limpar() {
  document.getElementById("id").value       = "";
  document.getElementById("nome").value     = "";
  document.getElementById("email").value    = "";
  document.getElementById("telefone").value = "";

  document.getElementById("btn-salvar").textContent    = "💾 Salvar";
  document.getElementById("btn-cancelar").style.display = "none";

  esconderMensagem();
}

// ==================== INÍCIO ====================
carregar();