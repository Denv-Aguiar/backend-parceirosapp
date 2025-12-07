// =============================================
// AddonItem.js — MODEL CORRIGIDO
// =============================================

module.exports = (sequelize, DataTypes) => {
  const AddonItem = sequelize.define(
    "AddonItem",
    {
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      price: {
        type: DataTypes.FLOAT,
        allowNull: false,
        defaultValue: 0,
      },
      image: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      image: {
        type: DataTypes.STRING,
        allowNull: true,
      },

    },
    {
      tableName: "addon_items",
      timestamps: true,
    }
  );

  // =============================================
  // RELACIONAMENTOS
  // =============================================
  AddonItem.associate = (models) => {
    // Item pertence a um grupo
    AddonItem.belongsTo(models.AddonGroup, {
      foreignKey: "group_id",
      as: "group",
      onDelete: "CASCADE",
    });
  };

  return AddonItem;
};
