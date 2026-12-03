const { Sequelize } = require('sequelize');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const commonOptions = {
  dialect: 'mysql',
  logging: false,
  define: {
    timestamps: true,
    underscored: true,
    freezeTableName: true
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
};

const connectionUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;

const sequelize = connectionUrl
  ? new Sequelize(connectionUrl, commonOptions)
  : new Sequelize(
      process.env.DB_NAME || process.env.MYSQLDATABASE || 'gizita_db',
      process.env.DB_USER || process.env.MYSQLUSER || 'root',
      process.env.DB_PASS ?? process.env.MYSQLPASSWORD ?? '',
      {
        ...commonOptions,
        host: process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1',
        port: parseInt(process.env.DB_PORT || process.env.MYSQLPORT || '3306', 10)
      }
    );

module.exports = sequelize;
