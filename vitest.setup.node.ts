/**
 * Runs before each test file in Node-environment projects.
 */
import dotenv from 'dotenv';
import winston from 'winston';

dotenv.config();

// Silence winston logs
winston.configure({
  transports: [new winston.transports.Console({ silent: true })],
});
