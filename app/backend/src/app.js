const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { HttpError, errorHandler } = require('./lib/errors');

const app = express();
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

const api = express.Router();
api.get('/health', (req, res) => res.json({ status: 'ok' }));
api.use('/auth', require('./modules/auth'));
api.use('/wallet', require('./modules/wallet'));
api.use('/', require('./modules/transactions'));
api.use('/transfers', require('./modules/transfers'));
api.use('/profile', require('./modules/profile'));
api.use('/links', require('./modules/links'));
api.use('/admin', require('./modules/admin'));

app.use('/api/v1', api);
app.use((req, res, next) => next(new HttpError(404, 'Not found')));
app.use(errorHandler);
module.exports = app;
