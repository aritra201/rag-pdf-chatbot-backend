import { Sequelize, type Options } from 'sequelize';
import { dbConfig, node_env } from './config';

const sequelizeConfig: Options = {
  host: dbConfig.host,
  dialect: (dbConfig.dialect as Options['dialect']) || 'postgres',
  port: dbConfig.port ? Number(dbConfig.port) : undefined,
  logging: dbConfig.logging ? console.log : false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
};

if (node_env === 'production') {
  sequelizeConfig.dialectOptions = {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  };
}

export const sequelize = new Sequelize(
  dbConfig.database ?? '',
  dbConfig.username ?? 'postgres',
  dbConfig.password ?? '',
  sequelizeConfig
);