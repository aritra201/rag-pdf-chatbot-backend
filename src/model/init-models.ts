import { sequelize } from '../config/db_conn';
import { DataTypes } from 'sequelize';
import type { Model, ModelStatic, Sequelize } from 'sequelize';
import userSchema from './schema/user';
import refreshTokenSchema from './schema/refresh_tokens';
import registrationOtpSchema from './schema/registration_otps';
import userDocumentsSchema from './schema/user_documents';

export const users: ModelStatic<Model> = userSchema(sequelize, DataTypes);
export const refresh_tokens: ModelStatic<Model> = refreshTokenSchema(sequelize, DataTypes);
export const registration_otps: ModelStatic<Model> = registrationOtpSchema(sequelize, DataTypes);
export const user_documents: ModelStatic<Model> = userDocumentsSchema(sequelize, DataTypes);

registration_otps.belongsTo(users, { foreignKey: 'user_id', as: 'user' });
users.hasMany(registration_otps, { foreignKey: 'user_id', as: 'registration_otps' });
refresh_tokens.belongsTo(users, { foreignKey: 'user_id', as: 'user' });
users.hasMany(refresh_tokens, { foreignKey: 'user_id', as: 'refresh_tokens' });
user_documents.belongsTo(users, { foreignKey: 'user_id', as: 'user' });
users.hasMany(user_documents, { foreignKey: 'user_id', as: 'user_documents' });

export { sequelize };
export type { Sequelize };