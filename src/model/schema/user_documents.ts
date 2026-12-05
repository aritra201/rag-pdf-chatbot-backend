import type { Sequelize, Model, ModelStatic } from 'sequelize';
import type { DataTypes as DataTypesType } from 'sequelize';

export default function userDocumentsSchema(
  sequelize: Sequelize,
  DataTypes: typeof DataTypesType
): ModelStatic<Model> {
  return sequelize.define(
    'user_documents',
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
      file_url: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      original_filename: {
        type: DataTypes.STRING(512),
        allowNull: true,
      },
      mime_type: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
      processing_status: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'queued',
      },
      queue_job_id: {
        type: DataTypes.STRING(128),
        allowNull: true,
      },
    },
    {
      tableName: 'user_documents',
      schema: 'public',
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      indexes: [
        {
          name: 'user_documents_pkey',
          unique: true,
          fields: [{ name: 'id' }],
        },
        {
          name: 'user_documents_user_id_idx',
          fields: [{ name: 'user_id' }],
        },
      ],
    }
  );
}