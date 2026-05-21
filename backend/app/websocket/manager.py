import json
from fastapi import WebSocket
from typing import Dict, Set


class ConnectionManager:
    """
    Manages WebSocket connections organized by room code.
    Maps room_code → set of WebSocket connections.
    """

    def __init__(self):
        self.rooms: Dict[str, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, room_code: str):
        """Accept a WebSocket connection and add it to a room."""
        await websocket.accept()
        if room_code not in self.rooms:
            self.rooms[room_code] = set()
        self.rooms[room_code].add(websocket)

    def disconnect(self, websocket: WebSocket, room_code: str):
        """Remove a WebSocket connection from a room."""
        if room_code in self.rooms:
            self.rooms[room_code].discard(websocket)
            if not self.rooms[room_code]:
                del self.rooms[room_code]

    async def broadcast_to_room(self, room_code: str, message: dict):
        """Broadcast a message to all connections in a room."""
        if room_code not in self.rooms:
            return

        disconnected = set()
        for connection in self.rooms[room_code]:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.add(connection)

        for conn in disconnected:
            self.rooms[room_code].discard(conn)

    async def send_personal(self, websocket: WebSocket, message: dict):
        """Send a message to a specific connection."""
        try:
            await websocket.send_json(message)
        except Exception:
            pass


manager = ConnectionManager()
