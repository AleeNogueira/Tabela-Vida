import dotenv from 'dotenv';
import { AppServer } from './server/AppServer';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const server = new AppServer(PORT);

server.start();