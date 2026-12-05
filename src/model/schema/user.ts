import type { Sequelize, Model, ModelStatic } from 'sequelize';
import type { DataTypes as DataTypesType } from 'sequelize';

export default function (sequelize: Sequelize, DataTypes: typeof DataTypesType): ModelStatic<Model> {
  return sequelize.define(
    'users',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      first_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      last_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      phone: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      email: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      password_hash: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      role_id: {
        defaultValue: 1,
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      auth_provider: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'local',
      },
      attributes: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
    },
    {
      tableName: 'users',
      schema: 'public',
      timestamps: true,
      indexes: [
        {
          name: 'users_pkey',
          unique: true,
          fields: [{ name: 'id' }],
        },
      ],
    }
  );
}