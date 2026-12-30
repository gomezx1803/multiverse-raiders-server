// Multiverse Raiders — servidor de salas (relay WebSocket)
// Cada sala tem um código de 4 letras. O primeiro jogador é o host;
// o servidor só repassa mensagens entre os jogadores da mesma sala.
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const salas = new Map(); // codigo -> Set de clientes

const servidor = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, salas: salas.size }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Multiverse Raiders — servidor online funcionando. Conecte pelo jogo.');
});

const wss = new WebSocketServer({ server: servidor });

function enviar(ws, obj) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(obj));
}

function transmitir(sala, obj, exceto) {
  for (const cliente of sala) if (cliente !== exceto) enviar(cliente, obj);
}

wss.on('connection', (ws) => {
  ws.sala = null;
  ws.id = Math.random().toString(36).slice(2, 9);
  ws.nome = 'Jogador';

  ws.on('message', (dados) => {
    let msg;
    try { msg = JSON.parse(dados); } catch { return; }

    if (msg.tipo === 'entrar') {
      const codigo = String(msg.sala || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (!codigo) return enviar(ws, { tipo: 'erro', texto: 'Código de sala inválido' });
      if (!salas.has(codigo)) salas.set(codigo, new Set());
      const sala = salas.get(codigo);
      if (sala.size >= 10) return enviar(ws, { tipo: 'erro', texto: 'Sala cheia (máx. 10)' });
      ws.sala = codigo;
      ws.nome = String(msg.nome || 'Jogador').slice(0, 20);
      sala.add(ws);
      const host = sala.size === 1;
      enviar(ws, { tipo: 'entrou', id: ws.id, sala: codigo, host, jogadores: sala.size });
      transmitir(sala, { tipo: 'jogadorEntrou', id: ws.id, nome: ws.nome, jogadores: sala.size }, ws);
      console.log(`[${codigo}] ${ws.nome} entrou (${sala.size} na sala)`);
      return;
    }

    if (!ws.sala || !salas.has(ws.sala)) return;
    const sala = salas.get(ws.sala);
    // Repassa o estado/ações do jogador para os outros da sala
    transmitir(sala, { ...msg, de: ws.id, nome: ws.nome }, ws);
  });

  ws.on('close', () => {
    if (!ws.sala || !salas.has(ws.sala)) return;
    const sala = salas.get(ws.sala);
    sala.delete(ws);
    transmitir(sala, { tipo: 'jogadorSaiu', id: ws.id, nome: ws.nome, jogadores: sala.size }, ws);
    console.log(`[${ws.sala}] ${ws.nome} saiu (${sala.size} na sala)`);
    if (sala.size === 0) salas.delete(ws.sala);
  });
});

// Mantém conexões vivas (heartbeat)
setInterval(() => {
  for (const ws of wss.clients) if (ws.readyState === ws.OPEN) ws.ping();
}, 25000);

servidor.listen(PORT, () => console.log('Servidor Multiverse Raiders na porta ' + PORT));
