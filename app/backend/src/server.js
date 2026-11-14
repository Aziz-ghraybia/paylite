const app = require('./app');
const config = require('./lib/config');
const logger = require('./lib/logger');

app.listen(config.port, () => logger.info('PayLite API listening', { port: config.port }));
