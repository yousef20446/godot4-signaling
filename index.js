const { WebSocketServer } = require('ws');

const port = process.env.PORT || 3000;
const wss = new WebSocketServer({ port: port });

console.log(`🚀 Signaling server running on port ${port}`);

let rooms = new Map();

wss.on('connection', (ws) => {
    let currentRoom = null;
    let peerId = Math.floor(Math.random() * 100000).toString();

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            
            if (data.type === 'register') {
                currentRoom = data.room;
                if (!rooms.has(currentRoom)) {
                    rooms.set(currentRoom, { host: ws, clients: [] });
                    ws.send(JSON.stringify({ type: 'registered', id: peerId }));
                    console.log(`🏠 Room created: ${currentRoom}`);
                }
            }
            
            if (data.type === 'join') {
                currentRoom = data.room;
                if (rooms.has(currentRoom)) {
                    let room = rooms.get(currentRoom);
                    room.clients.push(ws);
                    ws.send(JSON.stringify({ type: 'joined', id: peerId }));
                    room.host.send(JSON.stringify({ type: 'peer_connected', id: peerId }));
                    console.log(`👤 Player ${peerId} joined room: ${currentRoom}`);
                }
            }

            if (data.type === 'signal') {
                let room = rooms.get(currentRoom);
                if (room) {
                    if (ws === room.host) {
                        room.clients.forEach(client => client.send(JSON.stringify(data)));
                    } else {
                        room.host.send(JSON.stringify(data));
                    }
                }
            }
        } catch (e) {
            console.error("Error parsing message", e);
        }
    });

    ws.on('close', () => {
        if (rooms.has(currentRoom)) {
            let room = rooms.get(currentRoom);
            if (ws === room.host) {
                console.log(`❌ Host left. Closing room: ${currentRoom}`);
                rooms.delete(currentRoom);
            }
        }
    });
});
