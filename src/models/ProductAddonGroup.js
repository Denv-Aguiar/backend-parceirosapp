// ======================================================
// ProductAddonGroup.js — TABELA PIVOT (CORRIGIDA)
// ======================================================

module.exports = (sequelize, DataTypes) => {
  const ProductAddonGroup = sequelize.define(
    "ProductAddonGroup",
    {
      product_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      addon_group_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "product_addon_groups",
      timestamps: false, // pivot tables usually don't need timestamps
    }
  );

  // RELACIONAMENTOS
  ProductAddonGroup.associate = (models) => {
    ProductAddonGroup.belongsTo(models.Product, {
      foreignKey: "product_id",
      as: "product",
      onDelete: "CASCADE",
    });

    ProductAddonGroup.belongsTo(models.AddonGroup, {
      foreignKey: "addon_group_id",
      as: "group",
      onDelete: "CASCADE",
    });
  };

  return ProductAddonGroup;
};
