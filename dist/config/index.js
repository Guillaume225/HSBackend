"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = exports.env = void 0;
var env_js_1 = require("./env.js");
Object.defineProperty(exports, "env", { enumerable: true, get: function () { return __importDefault(env_js_1).default; } });
var database_js_1 = require("./database.js");
Object.defineProperty(exports, "prisma", { enumerable: true, get: function () { return __importDefault(database_js_1).default; } });
//# sourceMappingURL=index.js.map