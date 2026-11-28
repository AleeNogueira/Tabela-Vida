"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const AppServer_1 = require("./server/AppServer");
dotenv_1.default.config();
const PORT = Number(process.env.PORT) || 3000;
const server = new AppServer_1.AppServer(PORT);
server.start();
