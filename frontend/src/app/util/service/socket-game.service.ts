import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../config/environment';

@Injectable({ providedIn: 'root' })
export class SocketGameService {
  private readonly socket: Socket;

  constructor() {
    this.socket = io(environment.socketBaseUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
    });
  }

  get client(): Socket {
    return this.socket;
  }

  disconnect(): void {
    this.socket.disconnect();
  }
}
