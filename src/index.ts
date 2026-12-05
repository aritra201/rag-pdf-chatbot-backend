import express from 'express';
import cors from 'cors';
import routes from './routes/index';
import errorHandler from './middlewares/errorHandler';
import { port } from './config/config';
import { connectDb } from './config/db';
import { startWorkers } from './workers';

const app = express();

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: '100mb' }));

app.get('/', (req, res) => {
  res.send('Welcome To PDF RAG System Backend Service API.........');
});

app.use('/api/v1', routes);
app.use(errorHandler);

app.listen(port, () => {
  connectDb();
  startWorkers();
  console.log(`Server running at http://localhost:${port}`);
});