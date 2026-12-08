const {WebSocketServer, WebSocket} = require('ws');
const uuid = require('uuid');

function peerProxy(httpServer){
    const wss = new WebSocketServer({noServer: true});

    // Upgrade HTTP requests on /ws to WebSocket connections
    httpServer.on('upgrade', (request, socket, head) => {
        wss.handleUpgrade(request, socket, head, function done(ws){
            wss.emit('connection', ws, request);
        });
    });

    let connections = [];

    wss.on('connection', (ws) => {
        const connection = {id: uuid.v4(), alive: true, ws};
        connections.push(connection);

        // Relay any client-sent messages to all other connected peers
        ws.on('message', function message(data){
            connections.forEach((c) => {
                if (c.id !== connection.id && c.ws.readyState === WebSocket.OPEN){
                    c.ws.send(data.toString());
                }
            });
        });

        ws.on('close', () => {
            const pos = connections.findIndex((o) => o.id === connection.id);
            if (pos >= 0) {
                connections.splice(pos, 1);
            }
        });

        ws.on('pong', () => {
            connection.alive = true;
        });
    });

    // Keep connections alive and prune dead clients every 10 seconds
    setInterval(() => {
        connections.forEach((c) => {
            if (!c.alive){
                c.ws.terminate();
            } else {
                c.alive = false;
                c.ws.ping();
            }
        });
    }, 10000);

    //Push structured JSON events from the backend to all connected clients
    function broadcast(event){
        const payload = JSON.stringify(event);
        connections.forEach((c) => {
            if (c.ws.readyState === WebSocket.OPEN){
                c.ws.send(payload);
            }
        });
    }

    return{broadcast};
}

module.exports = {peerProxy};