import type { Sequelize, Model, ModelStatic } from 'sequelize';
import type { DataTypes as DataTypesType } from 'sequelize';

export default function (sequelize: Sequelize, DataTypes: typeof DataTypesType): ModelStatic<Model> {
  return sequelize.define(
    'registration_otps',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      otp_hash: {
        type: DataTypes.STRING(128),
        allowNull: false,
      },
      purpose: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'registration',
      },
      expires_at: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      attempts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      consumed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'registration_otps',
      schema: 'public',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      indexes: [
        {
          name: 'registration_otps_pkey',
          unique: true,
          fields: [{ name: 'id' }],
        },
        {
          name: 'registration_otps_user_id_idx',
          fields: [{ name: 'user_id' }],
        },
        {
          name: 'registration_otps_email_idx',
          fields: [{ name: 'email' }],
        },
      ],
    }
  );
}