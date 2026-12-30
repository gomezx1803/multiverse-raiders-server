// Multiverse Raiders — servidor de salas (relay WebSocket) + jogo no navegador
// A página inicial serve o jogo; o WebSocket cuida das salas por código.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const salas = new Map();

const servidor = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, salas: salas.size }));
    return;
  }
  // Serve o jogo (index.html) para jogar direto pelo navegador
  const arquivo = path.join(__dirname, 'index.html');
  fs.readFile(arquivo, (erro, conteudo) => {
    if (erro) {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Multiverse Raiders — servidor online funcionando. Conecte pelo jogo.');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(conteudo);
  });
});

const wss = new WebSocketServer({ server: servidor });

function enviar(ws, obj) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}
function transmitir(sala, obj, exceto) {
  for (const cliente of sala.clientes) if (cliente !== exceto) enviar(cliente, obj);
}

function avisarOnlineTotal() {
  const total = wss.clients.size;
  for (const cliente of wss.clients) enviar(cliente, { tipo: 'onlineTotal', total });
}

wss.on('connection', (ws) => {
  ws.sala = null;
  avisarOnlineTotal();
  ws.id = Math.random().toString(36).slice(2, 9);
  ws.nome = 'Jogador';

  ws.on('message', (dados) => {
    let msg;
    try { msg = JSON.parse(dados); } catch { return; }

    if (msg.tipo === 'listar') {
      const abertas = [...salas.entries()]
        .filter(([, sala]) => !sala.privada && sala.clientes.size > 0)
        .map(([codigo, sala]) => ({ codigo, host: sala.hostNome, jogadores: sala.clientes.size }));
      enviar(ws, { tipo: 'listaSalas', salas: abertas });
      return;
    }

    if (msg.tipo === 'entrar') {
      const codigo = String(msg.sala || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (!codigo) return enviar(ws, { tipo: 'erro', texto: 'Código de sala inválido' });
      if (!salas.has(codigo)) salas.set(codigo, { clientes: new Set(), privada: !!msg.privada, hostNome: String(msg.nome || 'Jogador').slice(0, 20) });
      const sala = salas.get(codigo);
      if (sala.clientes.size >= 10) return enviar(ws, { tipo: 'erro', texto: 'Sala cheia (máx. 10)' });
      ws.sala = codigo;
      ws.nome = String(msg.nome || 'Jogador').slice(0, 20);
      sala.clientes.add(ws);
      enviar(ws, { tipo: 'entrou', id: ws.id, sala: codigo, host: sala.clientes.size === 1, jogadores: sala.clientes.size, privada: sala.privada });
      transmitir(sala, { tipo: 'jogadorEntrou', id: ws.id, nome: ws.nome, jogadores: sala.clientes.size }, ws);
      console.log(`[${codigo}] ${ws.nome} entrou (${sala.clientes.size} na sala${sala.privada ? ', privada' : ''})`);
      return;
    }

    if (!ws.sala || !salas.has(ws.sala)) return;
    transmitir(salas.get(ws.sala), { ...msg, de: ws.id, nome: ws.nome }, ws);
  });

  ws.on('close', () => {
    avisarOnlineTotal();
    if (!ws.sala || !salas.has(ws.sala)) return;
    const sala = salas.get(ws.sala);
    sala.clientes.delete(ws);
    transmitir(sala, { tipo: 'jogadorSaiu', id: ws.id, nome: ws.nome, jogadores: sala.clientes.size }, ws);
    if (sala.clientes.size === 0) salas.delete(ws.sala);
  });
});

setInterval(() => {
  for (const ws of wss.clients) if (ws.readyState === ws.OPEN) ws.ping();
}, 25000);

servidor.listen(PORT, () => console.log('Servidor Multiverse Raiders na porta ' + PORT));
