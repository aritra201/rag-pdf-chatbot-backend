import { sequelize } from './db_conn';
import { dbConfig } from './config';
import '../model/init-models';

export const connectDb = async () => {
  try {
    await sequelize.authenticate();
    console.log('🔗 Database connection has been established successfully.');
    if (dbConfig.sync) {
      try {
        await sequelize.sync({ alter: dbConfig.alter });
        console.log(
          `📊 Database tables synchronized successfully${dbConfig.alter ? ' (alter mode)' : ''}.`
        );
      } catch (syncError: unknown) {
        const parent = syncError as { parent?: { code?: string } };
        if (parent?.parent?.code === '42501') {
          console.error(
            '❌ DB sync failed: database user lacks CREATE/ALTER permission on schema public.\n' +
              '   Prod RDS (fcm_prod_user) cannot sync via Sequelize — use manual ALTER TABLE or ask DBA to grant schema rights.\n' +
              '   For local dev sync, point .env at dev/QA DB and set DB_SYNC=yes + DB_ALTER=true.'
          );
        }
        throw syncError;
      }
    }
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    throw error;
  }
};

export { sequelize };