import Fastify from "fastify";
import cookie from "@fastify/cookie";
import { env } from "@/config/env";
import {
  requestContextPlugin,
  helmetPlugin,
  corsPlugin,
  multipartPlugin,
  compressionPlugin,
  rateLimitPlugin,
  swaggerPlugin,
  errorHandlerPlugin,
} from "@/plugins";
import { healthRoute } from "@/routes/health.route";
import { uploadsRoute } from "@/routes/uploads.route";
import { authRoutes } from "@/modules/auth/auth.route";
import { brandingRoutes } from "@/modules/branding/branding.route";
import { unitsRoutes } from "@/modules/units/units.route";
import { unitCategoriesRoutes } from "@/modules/unit-categories/unit-categories.route";
import { productTypesRoutes } from "@/modules/product-types/product-types.route";
import { specificationTemplatesRoutes } from "@/modules/specification-templates/specification-templates.route";
import { themeRoutes } from "@/modules/theme/theme.route";
import { companyRoutes } from "@/modules/company/company.route";
import { generalRoutes } from "@/modules/general/general.route";
import { emailRoutes } from "@/modules/email/email.route";
import { webhooksRoutes } from "@/modules/webhooks/webhooks.route";
import { idConfigurationsRoutes } from "@/modules/id-configurations/id-configurations.route";
import { suppliersRoutes } from "@/modules/suppliers/suppliers.route";
import { warehousesRoutes } from "@/modules/warehouses/warehouses.route";
import { productsRoutes } from "@/modules/products/products.route";
import { purchaseOrdersRoutes } from "@/modules/purchase-orders/purchase-orders.route";
import { purchaseReturnsRoutes } from "@/modules/purchase-returns/purchase-returns.route";
import { goodsReceivedRoutes } from "@/modules/goods-received/goods-received.route";
import { whatsappRoutes } from "@/modules/whatsapp/whatsapp.route";
import { inventoryRoutes } from "@/modules/inventory/inventory.route";
import { stockMovementsRoutes } from "@/modules/stock-movements/stock-movements.route";
import { quotationsRoutes } from "@/modules/quotations/quotations.route";
import { customersRoutes } from "@/modules/customers/customers.route";
import { salesOrdersRoutes } from "@/modules/sales-orders/sales-orders.route";
import { bomRoutes } from "@/modules/bom/bom.route";
import { dashboardRoutes } from "@/modules/dashboard/dashboard.route";
import { usersRoutes } from "@/modules/users/users.route";
import { rolesRoutes } from "@/modules/roles/roles.route";

export async function buildApp() {
  const isDev = env.NODE_ENV === "development";

  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      redact: ["req.headers.authorization", "password", "token", "secret", "*.password", "*.token"],
      ...(isDev
        ? {
            transport: {
              target: "pino-pretty",
              options: {
                colorize: true,
                translateTime: "SYS:HH:MM:ss",
                ignore: "pid,hostname",
              },
            },
          }
        : {}),
    },
  });

  await app.register(requestContextPlugin);
  await app.register(helmetPlugin);
  await app.register(corsPlugin);
  await app.register(cookie);
  await app.register(multipartPlugin);
  await app.register(compressionPlugin);
  await app.register(rateLimitPlugin);
  await app.register(swaggerPlugin);
  await app.register(errorHandlerPlugin);

  await app.register(healthRoute);
  await app.register(uploadsRoute);
  await app.register(authRoutes);
  await app.register(brandingRoutes);
  await app.register(companyRoutes);
  await app.register(generalRoutes);
  await app.register(emailRoutes);
  await app.register(whatsappRoutes);
  await app.register(unitsRoutes);
  await app.register(unitCategoriesRoutes);
  await app.register(productTypesRoutes);
  await app.register(specificationTemplatesRoutes);
  await app.register(themeRoutes);
  await app.register(webhooksRoutes);
  await app.register(idConfigurationsRoutes);
  await app.register(suppliersRoutes);
  await app.register(warehousesRoutes);
  await app.register(productsRoutes);
  await app.register(purchaseOrdersRoutes);
  await app.register(purchaseReturnsRoutes);
  await app.register(goodsReceivedRoutes);
  await app.register(inventoryRoutes);
  await app.register(stockMovementsRoutes);
  await app.register(customersRoutes);
  await app.register(quotationsRoutes);
  await app.register(salesOrdersRoutes);
  await app.register(bomRoutes);
  await app.register(dashboardRoutes);
  await app.register(usersRoutes);
  await app.register(rolesRoutes);

  return app;
}
