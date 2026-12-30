# Multiverse Raiders — Servidor Online

Servidor de salas por código (WebSocket). Grátis para testar no Render.

## Como colocar no ar (grátis, ~5 minutos)
1. Crie uma conta gratuita em https://render.com (pode entrar com GitHub ou e-mail).
2. Suba esta pasta para um repositório no GitHub (ou use "Public Git repository" no Render).
3. No Render: **New → Web Service**, conecte o repositório.
4. Configuração:
   - Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
5. Clique em **Create Web Service**. Em 1-2 minutos ele gera um endereço tipo
   `https://multiverse-raiders-server.onrender.com`.
6. No jogo, o endereço de conexão é o mesmo trocando `https://` por `wss://`:
   `wss://multiverse-raiders-server.onrender.com`

## Limites do plano grátis do Render
- O servidor "dorme" após 15 minutos sem ninguém conectado; a primeira conexão
  depois disso demora cerca de 1 minuto para acordar.
- 750 horas grátis por mês (sobra para testar com amigos).
- Sem cartão de crédito para o plano Free.

## Testar localmente
```
npm install
npm start
```
Depois conecte em `ws://localhost:8080`.
